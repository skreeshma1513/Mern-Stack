const mongoose = require("mongoose");
const Message = require("../models/Message");
const User = require("../models/User");
const logger = require("../config/logger");

const WORKSPACE_ADMIN_CONTACT_ID = "workspace-admin";
const normalizeRole = (role) => role === "admin" ? "manager" : role;

const getWorkspaceId = (user) => {
  const role = normalizeRole(user.role);
  return user.workspaceId?.toString() || (role === "manager" ? user._id.toString() : null);
};

const getConversationPartner = async (peerId, workspaceId, role) => {
  if (role === "member") {
    if (peerId !== WORKSPACE_ADMIN_CONTACT_ID) return null;
    const manager = await User.findOne({
      _id: workspaceId,
      role: { $in: ["manager", "admin"] }
    }).select("name email role workspaceId").lean();
    return manager && getWorkspaceId(manager) === workspaceId ? manager : null;
  }

  if (!mongoose.isValidObjectId(peerId)) return null;
  const peer = await User.findById(peerId).select("name email role workspaceId").lean();
  if (!peer || getWorkspaceId(peer) !== workspaceId) return null;

  const peerRole = normalizeRole(peer.role);
  const isAllowedPair = role === "manager"
    ? peerRole === "member"
    : role === "member" && peerRole === "manager";

  return isAllowedPair ? peer : null;
};

const getContacts = async (req, res) => {
  try {
    const role = normalizeRole(req.user.role);
    if (role === "member") {
      const managerExists = await User.exists({
        _id: req.user.workspaceId,
        role: { $in: ["manager", "admin"] }
      });
      return res.json({
        contacts: managerExists
          ? [{ _id: WORKSPACE_ADMIN_CONTACT_ID, name: "Workspace Admin", role: "manager" }]
          : []
      });
    }

    const contacts = await User.find({
      workspaceId: req.user.workspaceId,
      role: "member"
    })
      .select("name email role")
      .sort({ name: 1 })
      .lean();

    return res.json({
      contacts: contacts.map((contact) => ({
        ...contact,
        role: normalizeRole(contact.role)
      }))
    });
  } catch (error) {
    logger.error("Message contacts lookup failed", { error: error.message, stack: error.stack });
    return res.status(500).json({ message: "Unable to load message contacts" });
  }
};

const getConversation = async (req, res) => {
  try {
    const peer = await getConversationPartner(
      req.params.userId,
      req.user.workspaceId,
      normalizeRole(req.user.role)
    );
    if (!peer) return res.status(404).json({ message: "Workspace contact not found" });

    const messages = await Message.find({
      workspaceId: req.user.workspaceId,
      $or: [
        { sender: req.user.id, recipient: peer._id },
        { sender: peer._id, recipient: req.user.id }
      ]
    })
      .select("sender recipient text createdAt")
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("sender", "name role")
      .populate("recipient", "name role")
      .lean();

    const visibleMessages = messages.reverse().map((message) => {
      if (normalizeRole(req.user.role) !== "member") return message;
      const hideManager = (person) => normalizeRole(person?.role) === "manager"
        ? { _id: WORKSPACE_ADMIN_CONTACT_ID, name: "Workspace Admin", role: "manager" }
        : person;
      return {
        ...message,
        sender: hideManager(message.sender),
        recipient: hideManager(message.recipient)
      };
    });

    return res.json({ messages: visibleMessages });
  } catch (error) {
    logger.error("Message history lookup failed", { error: error.message, stack: error.stack });
    return res.status(500).json({ message: "Unable to load this conversation" });
  }
};

module.exports = {
  getContacts,
  getConversation,
  getConversationPartner,
  getWorkspaceId,
  normalizeRole,
  WORKSPACE_ADMIN_CONTACT_ID
};
