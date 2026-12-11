
const Employee = require("../models/Employee");
const Task = require("../models/Task");
const Leave = require("../models/Leave");
const Project = require("../models/Project");
const logger = require("../config/logger");

const getDashboardStats = async (req, res) => {
  try {
    if (req.user.role === "member") {
      const projects = await Project.find({
        workspaceId: req.user.workspaceId,
        members: req.user.id
      }).select("_id");
      const taskFilter = {
        workspaceId: req.user.workspaceId,
        assignedTo: req.user.id
      };

      const [totalTasks, pendingTasks, completedTasks] = await Promise.all([
        Task.countDocuments(taskFilter),
        Task.countDocuments({ ...taskFilter, status: "Pending" }),
        Task.countDocuments({ ...taskFilter, status: "Completed" })
      ]);

      return res.status(200).json({
        role: "member",
        totalProjects: projects.length,
        totalTasks,
        pendingTasks,
        completedTasks
      });
    }

    const workspaceId = req.user.workspaceId;
    const taskFilter = {
      $or: [{ workspaceId }, { createdBy: workspaceId }]
    };

    const [
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      totalTasks,
      pendingTasks,
      completedTasks,
      totalLeaves,
      pendingLeaves
    ] = await Promise.all([
      Employee.countDocuments({ createdBy: workspaceId }),

      Employee.countDocuments({
        createdBy: workspaceId,
        status: "Active"
      }),

      Employee.countDocuments({
        createdBy: workspaceId,
        status: "Inactive"
      }),

      Task.countDocuments(taskFilter),

      Task.countDocuments({
        ...taskFilter,
        status: "Pending"
      }),

      Task.countDocuments({
        ...taskFilter,
        status: "Completed"
      }),

      Leave.countDocuments({ createdBy: workspaceId }),

      Leave.countDocuments({
        createdBy: workspaceId,
        status: "Pending"
      })
    ]);

    res.status(200).json({
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      totalTasks,
      pendingTasks,
      completedTasks,
      totalLeaves,
      pendingLeaves
    });

  } catch (error) {
    logger.error("Dashboard stats failed", { error: error.message, stack: error.stack });

    res.status(500).json({
      message: "Unable to fetch dashboard statistics"
    });
  }
};

module.exports = { getDashboardStats };
