
const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getCurrentUser,
  getTwoFactorStatus,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  verifyTwoFactorLogin
} = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");

// Register API
router.post("/register", registerUser);

// Login API
router.post("/login", loginUser);
router.get("/me", protect, getCurrentUser);
router.post("/2fa/verify", verifyTwoFactorLogin);
router.get("/2fa/status", protect, getTwoFactorStatus);
router.post("/2fa/setup", protect, setupTwoFactor);
router.post("/2fa/enable", protect, enableTwoFactor);
router.post("/2fa/disable", protect, disableTwoFactor);

module.exports = router;
