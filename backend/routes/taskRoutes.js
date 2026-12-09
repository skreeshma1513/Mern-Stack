
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const managerOnly = protect.managerOnly;

const {
  createTask,
  getTasks,
  updateTaskStatus
} = require("../controllers/taskController");

router.post("/", protect, managerOnly, createTask);
router.get("/", protect, getTasks);
router.put("/:id/status", protect, updateTaskStatus);

module.exports = router;
