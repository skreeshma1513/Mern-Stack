
const Leave = require("../models/Leave");
const Employee = require("../models/Employee");

// Apply for Leave
const applyLeave = async (req, res) => {
  try {
    const {
      employee,
      leaveType,
      fromDate,
      toDate,
      reason
    } = req.body;

    if (!employee || !leaveType || !fromDate || !toDate || !reason) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (new Date(toDate) < new Date(fromDate)) {
      return res.status(400).json({
        message: "To date cannot be before from date"
      });
    }

    const employeeExists = await Employee.findOne({
      _id: employee,
      createdBy: req.user.workspaceId
    });

    if (!employeeExists) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    const leave = await Leave.create({
      createdBy: req.user.workspaceId,
      employee,
      leaveType,
      fromDate,
      toDate,
      reason
    });

    res.status(201).json({
      message: "Leave request submitted successfully",
      leave
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get All Leave Requests
const getLeaves = async (req, res) => {
  try {
    const leaves = await Leave.find({
      createdBy: req.user.workspaceId
    })
      .populate("employee", "employeeId name department")
      .sort({ createdAt: -1 });

    res.status(200).json({
      totalLeaves: leaves.length,
      leaves
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Leave Status
const updateLeaveStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["Pending", "Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid leave status"
      });
    }

    const leave = await Leave.findOneAndUpdate(
      {
        _id: req.params.id,
        createdBy: req.user.workspaceId
      },
      { status },
      { new: true, runValidators: true }
    );

    if (!leave) {
      return res.status(404).json({
        message: "Leave request not found"
      });
    }

    res.status(200).json({
      message: "Leave status updated successfully",
      leave
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  applyLeave,
  getLeaves,
  updateLeaveStatus
};
