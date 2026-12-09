
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");

// MARK ATTENDANCE
const markAttendance = async (req, res) => {
  try {
    const { employee, date, status, remarks } = req.body;

    if (!employee || !date || !status) {
      return res.status(400).json({
        message: "Employee, date and status are required"
      });
    }

    const validStatuses = ["Present", "Absent", "Half Day", "Leave"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid attendance status"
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

    const attendance = await Attendance.create({
      createdBy: req.user.workspaceId,
      employee,
      date,
      status,
      remarks
    });

    res.status(201).json({
      message: "Attendance marked successfully",
      attendance
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Attendance already marked for this employee on this date"
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// VIEW ATTENDANCE
const getAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find({
      createdBy: req.user.workspaceId
    })
      .populate("employee", "employeeId name department")
      .sort({ date: -1 });

    res.json({
      count: attendance.length,
      attendance
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  markAttendance,
  getAttendance
};
