const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const managerOnly = protect.managerOnly;
const {
  getMembers,
  createMemberInvite,
  createMemberAccount
} = require("../controllers/teamController");

router.use(protect, managerOnly);
router.get("/", getMembers);
router.post("/invites", createMemberInvite);
router.post("/users", createMemberAccount);

module.exports = router;
