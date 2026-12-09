
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const managerOnly = protect.managerOnly;

const {
  markAttendance,
  getAttendance
} = require("../controllers/attendanceController");

// Mark attendance
router.use(protect, managerOnly);

router.post("/", markAttendance);

// View attendance
router.get("/", getAttendance);

module.exports = router;
