
const Task = require("../models/Task");
const Employee = require("../models/Employee");
const Project = require("../models/Project");
const User = require("../models/User");
const mongoose = require("mongoose");

// Create and Assign Task
const createTask = async (req, res) => {
  try {
    const {
      employee,
      project: projectId,
      assignedTo,
      title,
      description,
      priority,
      dueDate
    } = req.body || {};

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 120 ||
      typeof dueDate !== "string" ||
      !dueDate ||
      !assignedTo ||
      (description !== undefined && (typeof description !== "string" || description.length > 5000)) ||
      (priority !== undefined && !["Low", "Medium", "High"].includes(priority))
    ) {
      return res.status(400).json({
        message: "Task details are invalid; provide a title, due date, and workspace member"
      });
    }
    if (
      (employee && !mongoose.isValidObjectId(employee)) ||
      (projectId && !mongoose.isValidObjectId(projectId)) ||
      !mongoose.isValidObjectId(assignedTo)
    ) {
      return res.status(400).json({ message: "Task assignment is invalid" });
    }

    let project;
    if (projectId) {
      project = await Project.findOne({
        _id: projectId,
        workspaceId: req.user.workspaceId
      });
      if (!project) return res.status(404).json({ message: "Project not found" });
      if (!project.members.some((id) => id.toString() === assignedTo)) {
        return res.status(400).json({ message: "Assign project tasks to a member of that project" });
      }
    }

    const member = await User.findOne({
      _id: assignedTo,
      workspaceId: req.user.workspaceId,
      role: "member"
    }).select("_id email");
    if (!member) return res.status(400).json({ message: "Task assignee is not a workspace member" });

    const employeeExists = employee
      ? await Employee.findOne({
          _id: employee,
          createdBy: req.user.workspaceId
        }).select("_id")
      : await Employee.findOne({
          email: member.email,
          createdBy: req.user.workspaceId
        }).select("_id");

    if (employee && !employeeExists) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    const task = await Task.create({
      createdBy: req.user.id,
      workspaceId: req.user.workspaceId,
      employee: employeeExists?._id || null,
      project: project?._id || null,
      assignedTo: assignedTo || null,
      title,
      description,
      priority,
      dueDate
    });

    req.app.get("io")
      .to(`workspace:${req.user.workspaceId}`)
      .emit("task:changed", { taskId: task._id.toString() });

    res.status(201).json({
      message: "Task created and assigned successfully",
      task
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get All Tasks
const getTasks = async (req, res) => {
  try {
    let taskFilter;
    if (req.user.role === "manager") {
      taskFilter = {
        $or: [
          { workspaceId: req.user.workspaceId },
          { createdBy: req.user.workspaceId }
        ]
      };
    } else {
      taskFilter = {
        workspaceId: req.user.workspaceId,
        assignedTo: req.user.id
      };
    }

    const taskQuery = Task.find(taskFilter)
      .populate("assignedTo", "name")
      .populate("project", "name");
    if (req.user.role === "manager") {
      taskQuery.populate("employee", "employeeId name department");
    } else {
      taskQuery.select("-createdBy -workspaceId -employee");
    }
    const taskDocuments = await taskQuery.sort({ createdAt: -1 });
    const tasks = taskDocuments.map((task) => ({
      ...task.toObject(),
      canEdit: req.user.role === "manager" ||
        task.assignedTo?._id?.toString() === req.user.id
    }));

    res.status(200).json({
      totalTasks: tasks.length,
      tasks
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Task Status
const updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body || {};

    if (!["Pending", "In Progress", "Completed"].includes(status)) {
      return res.status(400).json({
        message: "Invalid task status"
      });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Task ID is invalid" });
    }

    let taskQuery;
    if (req.user.role === "manager") {
      taskQuery = {
        _id: req.params.id,
        $or: [
          { workspaceId: req.user.workspaceId },
          { createdBy: req.user.workspaceId }
        ]
      };
    } else {
      taskQuery = {
        _id: req.params.id,
        workspaceId: req.user.workspaceId,
        assignedTo: req.user.id
      };
    }

    const task = await Task.findOneAndUpdate(
      taskQuery,
      { status },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    req.app.get("io")
      .to(`workspace:${req.user.workspaceId}`)
      .emit("task:changed", { taskId: task._id.toString() });

    res.status(200).json({
      message: "Task status updated successfully",
      task
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createTask,
  getTasks,
  updateTaskStatus
};
