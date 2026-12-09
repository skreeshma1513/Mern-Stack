
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const managerOnly = protect.managerOnly;

const {
  applyLeave,
  getLeaves,
  updateLeaveStatus
} = require("../controllers/leaveController");

router.use(protect, managerOnly);

router.post("/", applyLeave);
router.get("/", getLeaves);
router.put("/:id/status", updateLeaveStatus);

module.exports = router;
