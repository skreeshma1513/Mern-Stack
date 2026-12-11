const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Message = require("../models/Message");
const User = require("../models/User");
const logger = require("../config/logger");
const {
  getWorkspaceId,
  normalizeRole,
  WORKSPACE_ADMIN_CONTACT_ID
} = require("../controllers/messageController");

const userRoom = (userId) => `user:${userId}`;
const workspaceRoom = (workspaceId) => `workspace:${workspaceId}`;

const configureMessageSocket = (io) => {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token) {
      return next(new Error("Authentication required"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.purpose === "two-factor") {
        return next(new Error("Complete two-factor verification first"));
      }

      const user = await User.findById(decoded.id).select("name role workspaceId");
      if (!user) return next(new Error("Account is no longer available"));

      const role = normalizeRole(user.role);
      const workspaceId = getWorkspaceId(user);
      if (!workspaceId || !["manager", "member"].includes(role)) {
        return next(new Error("Workspace messaging is not available for this account"));
      }

      socket.data.user = {
        id: user._id.toString(),
        name: user.name,
        role,
        workspaceId
      };
      return next();
    } catch (error) {
      logger.error("Socket authentication failed", { error: error.message, stack: error.stack });
      return next(new Error("Unable to authenticate this connection"));
    }
  });

  io.on("connection", (socket) => {
    const sender = socket.data.user;
    let typingRecipientId = null;
    logger.info("socket.connected", { userId: sender.id });
    socket.join(userRoom(sender.id));
    socket.join(workspaceRoom(sender.workspaceId));

    const onlineUsers = new Set();
    const workspaceSockets = io.sockets.adapter.rooms.get(workspaceRoom(sender.workspaceId)) || [];
    for (const socketId of workspaceSockets) {
      const connectedUser = io.sockets.sockets.get(socketId)?.data.user;
      if (!connectedUser) continue;
      onlineUsers.add(connectedUser.id);
      if (connectedUser.role === "manager") {
        onlineUsers.add(WORKSPACE_ADMIN_CONTACT_ID);
      }
    }
    socket.emit("presence:snapshot", Array.from(onlineUsers));

    io.to(workspaceRoom(sender.workspaceId)).emit("presence:update", {
      userId: sender.id,
      online: true
    });
    if (sender.role === "manager") {
      io.to(workspaceRoom(sender.workspaceId)).emit("presence:update", {
        userId: WORKSPACE_ADMIN_CONTACT_ID,
        online: true
      });
    }

    socket.on("typing:update", async (payload) => {
      const recipientId = payload?.recipientId;
      const typing = payload?.typing === true;

      try {
        let recipient;
        if (sender.role === "member" && recipientId === WORKSPACE_ADMIN_CONTACT_ID) {
          recipient = await User.findById(sender.workspaceId).select("_id role workspaceId").lean();
        } else if (mongoose.isValidObjectId(recipientId)) {
          recipient = await User.findById(recipientId).select("_id role workspaceId").lean();
        }

        if (
          recipient &&
          getWorkspaceId(recipient) === sender.workspaceId &&
          ((sender.role === "manager" && normalizeRole(recipient.role) === "member") ||
            (sender.role === "member" && normalizeRole(recipient.role) === "manager"))
        ) {
          const recipientId = recipient._id.toString();
          io.to(userRoom(recipientId)).emit("typing:update", {
            userId: normalizeRole(recipient.role) === "manager"
              ? sender.id
              : WORKSPACE_ADMIN_CONTACT_ID,
            typing
          });
          typingRecipientId = typing ? recipientId : null;
        }
      } catch (error) {
        logger.error("Typing state update failed", { error: error.message, stack: error.stack });
      }
    });

    socket.on("message:send", async (payload, acknowledge) => {
      const reply = typeof acknowledge === "function" ? acknowledge : () => {};
      const recipientId = payload?.recipientId;
      const text = typeof payload?.text === "string" ? payload.text.trim() : "";
      const memberToAdmin = sender.role === "member" &&
        recipientId === WORKSPACE_ADMIN_CONTACT_ID;
      const validRecipient = sender.role === "member"
        ? memberToAdmin
        : mongoose.isValidObjectId(recipientId);

      if (
        !validRecipient ||
        !text ||
        text.length > 2000
      ) {
        return reply({ ok: false, message: "Message details are invalid" });
      }

      try {
        const recipient = await User.findById(memberToAdmin ? sender.workspaceId : recipientId)
          .select("name role workspaceId")
          .lean();
        if (!recipient || getWorkspaceId(recipient) !== sender.workspaceId) {
          return reply({ ok: false, message: "Workspace contact not found" });
        }

        const recipientRole = normalizeRole(recipient.role);
        const allowedPair = sender.role === "manager"
          ? recipientRole === "member"
          : recipientRole === "manager";
        if (!allowedPair) {
          return reply({ ok: false, message: "Messages are limited to managers and workspace members" });
        }

        const saved = await Message.create({
          workspaceId: sender.workspaceId,
          sender: sender.id,
          recipient: recipient._id,
          text
        });
        const messageForViewer = (viewerRole) => {
          const visibleUser = (user, role) => viewerRole === "member" && role === "manager"
            ? { _id: WORKSPACE_ADMIN_CONTACT_ID, name: "Workspace Admin", role }
            : { _id: user._id.toString(), name: user.name, role };

          return {
            _id: saved._id.toString(),
            sender: visibleUser(
              { _id: sender.id, name: sender.name },
              sender.role
            ),
            recipient: visibleUser(recipient, recipientRole),
            text: saved.text,
            createdAt: saved.createdAt
          };
        };

        io.to(userRoom(sender.id)).emit("message:new", messageForViewer(sender.role));
        io.to(userRoom(recipient._id.toString())).emit("message:new", messageForViewer(recipientRole));
        return reply({ ok: true, message: messageForViewer(sender.role) });
      } catch (error) {
        logger.error("Realtime message delivery failed", { error: error.message, stack: error.stack });
        return reply({ ok: false, message: "Unable to send this message" });
      }
    });

    socket.on("disconnect", () => {
      logger.info("socket.disconnected", { userId: sender.id });
      if (typingRecipientId) {
        io.to(userRoom(typingRecipientId)).emit("typing:update", {
          userId: sender.role === "member" ? WORKSPACE_ADMIN_CONTACT_ID : sender.id,
          typing: false
        });
      }

      const room = io.sockets.adapter.rooms.get(userRoom(sender.id));
      if (!room || room.size === 0) {
        io.to(workspaceRoom(sender.workspaceId)).emit("presence:update", {
          userId: sender.id,
          online: false
        });
        if (sender.role === "manager") {
          io.to(workspaceRoom(sender.workspaceId)).emit("presence:update", {
            userId: WORKSPACE_ADMIN_CONTACT_ID,
            online: false
          });
        }
      }
    });
  });
};

module.exports = configureMessageSocket;
