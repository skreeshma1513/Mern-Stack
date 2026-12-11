const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const Invite = require("../models/Invite");
const User = require("../models/User");
const { isStrongPassword } = require("../utils/passwordPolicy");
const logger = require("../config/logger");

const getMembers = async (req, res) => {
  try {
    const members = await User.find({
      workspaceId: req.user.workspaceId,
      role: { $in: ["member", "manager", "admin"] },
      _id: { $ne: req.user.id }
    })
      .select("name email role createdAt")
      .sort({ createdAt: -1 });

    res.json({
      members: members.map((member) => ({
        ...member.toObject(),
        role: member.role === "admin" ? "manager" : member.role
      }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createMemberInvite = async (req, res) => {
  try {
    const { role = "member" } = req.body || {};
    if (!["member", "manager"].includes(role)) {
      return res.status(400).json({ message: "Only Member or Manager invitations are supported" });
    }

    const code = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await Invite.create({
      tokenHash: crypto.createHash("sha256").update(code).digest("hex"),
      workspaceId: req.user.workspaceId,
      role,
      createdBy: req.user.id,
      expiresAt
    });

    res.status(201).json({
      message: `${role === "manager" ? "Manager" : "Member"} invitation created`,
      inviteCode: code,
      role,
      expiresAt
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createMemberAccount = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 100 ||
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !isStrongPassword(password)
    ) {
      return res.status(400).json({
        message: "Provide a name, valid email, and password with lowercase, uppercase, a number, and a symbol"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const member = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 10),
      role: "member",
      workspaceId: req.user.workspaceId
    });

    return res.status(201).json({
      message: "Member account created successfully",
      user: {
        _id: member._id,
        name: member.name,
        email: member.email,
        role: member.role,
        createdAt: member.createdAt
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    logger.error("Member account creation failed", { error: error.message, stack: error.stack });
    return res.status(500).json({ message: "Unable to create the member account" });
  }
};

module.exports = { getMembers, createMemberInvite, createMemberAccount };
