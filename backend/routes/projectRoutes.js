const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const managerOnly = protect.managerOnly;
const { getProjects, createProject, updateProject } = require("../controllers/projectController");

router.get("/", protect, getProjects);
router.post("/", protect, managerOnly, createProject);
router.put("/:id", protect, managerOnly, updateProject);

module.exports = router;
