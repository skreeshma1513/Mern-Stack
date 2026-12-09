
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false
    },
    twoFactorSecret: {
      type: String,
      select: false
    },
    twoFactorFailedAttempts: {
      type: Number,
      default: 0
    },
    twoFactorLockedUntil: {
      type: Date,
      default: null
    },
    twoFactorLastCounter: {
      type: Number,
      default: -1
    },
    role: {
      type: String,
      enum: ["admin", "manager", "member"],
      default: "member"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
