
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const mongoose = require("mongoose");
const Invite = require("../models/Invite");
const { isStrongPassword } = require("../utils/passwordPolicy");
const {
  generateSecret,
  verifyTotp,
  getVerifiedTotpCounter,
  encryptSecret,
  decryptSecret
} = require("../utils/totp");

// Generate JWT token
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role: role === "admin" ? "manager" : role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

const getUserDetails = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role === "admin" ? "manager" : user.role
});

const hashInviteCode = (code) =>
  crypto.createHash("sha256").update(code).digest("hex");

// REGISTER
const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      inviteCode
    } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      name.length > 100 ||
      email.length > 254 ||
      !["manager", "member"].includes(role)
    ) {
      return res.status(400).json({
        message: "Name, email, password, and a valid role are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message: "Password must be at least 8 characters and include lowercase, uppercase, a number, and a symbol (maximum 72 UTF-8 bytes)"
      });
    }

    let workspaceId;
    let pendingInviteId = null;
    let newWorkspaceId = null;
    if (role === "manager" && !inviteCode) {
      newWorkspaceId = new mongoose.Types.ObjectId();
      workspaceId = newWorkspaceId;
    } else {
      if (typeof inviteCode !== "string" || inviteCode.length < 32 || inviteCode.length > 200) {
        return res.status(403).json({
          message: role === "member"
            ? "Open the invitation link shared by your Manager"
            : "The Manager invitation link is invalid"
        });
      }
      const now = new Date();
      const pendingInvite = await Invite.findOne({
        tokenHash: hashInviteCode(inviteCode),
        role,
        expiresAt: { $gt: now },
        usedAt: null
      }).select("workspaceId");

      if (!pendingInvite) {
        return res.status(403).json({ message: "Invitation is invalid, expired, or for a different role" });
      }

      const workspace = await User.findById(pendingInvite.workspaceId).select("role");
      if (!workspace || !["manager", "admin"].includes(workspace.role)) {
        return res.status(403).json({ message: "Workspace invitation is no longer valid" });
      }

      workspaceId = pendingInvite.workspaceId;
      pendingInviteId = pendingInvite._id;
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    if (pendingInviteId) {
      const consumedInvite = await Invite.findOneAndUpdate(
        {
          _id: pendingInviteId,
          role,
          expiresAt: { $gt: new Date() },
          usedAt: null
        },
        { $set: { usedAt: new Date() } },
        { new: true }
      );
      if (!consumedInvite) {
        return res.status(403).json({ message: "Invitation has already been used or expired" });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userData = {
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role,
      workspaceId
    };
    if (newWorkspaceId) userData._id = newWorkspaceId;

    const user = await User.create(userData);

    res.status(201).json({
      message: "Registration successful",
      token: generateToken(user._id, user.role),
      user: getUserDetails(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    res.status(500).json({
      message: error.message
    });
  }
};

// LOGIN
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return res.status(400).json({
        message: "Please enter email and password"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (user.twoFactorEnabled) {
      return res.json({
        message: "Two-factor verification required",
        requiresTwoFactor: true,
        challengeToken: jwt.sign(
          { id: user._id, purpose: "two-factor" },
          process.env.JWT_SECRET,
          { expiresIn: "5m" }
        )
      });
    }

    res.json({
      message: "Login successful",
      token: generateToken(user._id, user.role),
      user: getUserDetails(user)
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("name email role workspaceId");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({
      ...getUserDetails(user),
      workspaceId: req.user.workspaceId
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getTwoFactorStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ enabled: user.twoFactorEnabled });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const setupTwoFactor = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.twoFactorEnabled) {
      return res.status(409).json({ message: "Two-factor authentication is already enabled" });
    }

    const secret = generateSecret();
    user.twoFactorSecret = encryptSecret(secret);
    await user.save();

    const label = encodeURIComponent(`PulseWork:${user.email}`);
    const issuer = encodeURIComponent("PulseWork");
    res.json({
      secret,
      otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`
    });
  } catch (error) {
    const status = error.message.includes("TOTP_ENCRYPTION_KEY") ? 503 : 500;
    res.status(status).json({ message: error.message });
  }
};

const enableTwoFactor = async (req, res) => {
  try {
    const { code } = req.body || {};
    const user = await User.findById(req.user.id).select("+twoFactorSecret");
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.twoFactorEnabled) {
      return res.status(409).json({ message: "Two-factor authentication is already enabled" });
    }
    if (!user.twoFactorSecret) {
      return res.status(400).json({ message: "Start authenticator setup first" });
    }

    const secret = decryptSecret(user.twoFactorSecret);
    const counter = getVerifiedTotpCounter(secret, code);
    if (counter === null) {
      return res.status(400).json({ message: "Invalid or expired authenticator code" });
    }

    user.twoFactorEnabled = true;
    user.twoFactorLastCounter = counter;
    await user.save();
    res.json({ message: "Two-factor authentication enabled", enabled: true });
  } catch (error) {
    const status = error.message.includes("TOTP_ENCRYPTION_KEY") ? 503 : 500;
    res.status(status).json({ message: error.message });
  }
};

const disableTwoFactor = async (req, res) => {
  try {
    const { code } = req.body || {};
    const user = await User.findById(req.user.id).select("+twoFactorSecret");
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({ message: "Two-factor authentication is not enabled" });
    }

    if (!verifyTotp(decryptSecret(user.twoFactorSecret), code)) {
      return res.status(400).json({ message: "Invalid or expired authenticator code" });
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    await user.save();
    res.json({ message: "Two-factor authentication disabled", enabled: false });
  } catch (error) {
    const status = error.message.includes("TOTP_ENCRYPTION_KEY") ? 503 : 500;
    res.status(status).json({ message: error.message });
  }
};

const verifyTwoFactorLogin = async (req, res) => {
  try {
    const { challengeToken, code } = req.body || {};
    if (!challengeToken || !code) {
      return res.status(400).json({ message: "Authenticator code is required" });
    }

    let challenge;
    try {
      challenge = jwt.verify(challengeToken, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({ message: "Verification session expired. Please sign in again." });
    }

    if (challenge.purpose !== "two-factor") {
      return res.status(401).json({ message: "Invalid verification session" });
    }

    const user = await User.findById(challenge.id).select("+twoFactorSecret");
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(401).json({ message: "Two-factor verification is unavailable" });
    }

    const now = new Date();
    if (user.twoFactorLockedUntil && user.twoFactorLockedUntil > now) {
      return res.status(429).json({ message: "Too many invalid codes. Try again later." });
    }
    if (user.twoFactorLockedUntil && user.twoFactorLockedUntil <= now) {
      user.twoFactorLockedUntil = null;
      user.twoFactorFailedAttempts = 0;
    }

    const counter = getVerifiedTotpCounter(decryptSecret(user.twoFactorSecret), code);
    if (
      counter === null ||
      counter <= (user.twoFactorLastCounter ?? -1)
    ) {
      user.twoFactorFailedAttempts = (user.twoFactorFailedAttempts || 0) + 1;
      if (user.twoFactorFailedAttempts >= 5) {
        user.twoFactorFailedAttempts = 0;
        user.twoFactorLockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();
        return res.status(429).json({ message: "Too many invalid codes. Try again in 15 minutes." });
      }
      await user.save();
      return res.status(401).json({ message: "Invalid or expired authenticator code" });
    }

    user.twoFactorFailedAttempts = 0;
    user.twoFactorLockedUntil = null;
    user.twoFactorLastCounter = counter;
    await user.save();

    res.json({
      message: "Login successful",
      token: generateToken(user._id, user.role),
      user: getUserDetails(user)
    });
  } catch (error) {
    const status = error.message.includes("TOTP_ENCRYPTION_KEY") ? 503 : 500;
    res.status(status).json({ message: error.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  getTwoFactorStatus,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  verifyTwoFactorLogin
};
