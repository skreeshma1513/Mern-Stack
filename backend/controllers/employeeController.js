
const Employee = require("../models/Employee");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { isStrongPassword } = require("../utils/passwordPolicy");
const logger = require("../config/logger");

const getMyEmployeeProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("name email role createdAt").lean();
    if (!user) return res.status(404).json({ message: "User not found" });

    const employee = await Employee.findOne({
      createdBy: req.user.workspaceId,
      $or: [
        { userId: req.user.id },
        { email: user.email }
      ]
    }).select("-createdBy").lean();

    res.json({
      user: {
        name: user.name,
        email: user.email,
        role: user.role === "admin" ? "manager" : user.role,
        joinedAt: user.createdAt
      },
      employee
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ADD EMPLOYEE
const addEmployee = async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      phone,
      department,
      designation,
      joiningDate,
      status,
      password
    } = req.body;

    if (
      typeof employeeId !== "string" ||
      !employeeId.trim() ||
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof department !== "string" ||
      !department.trim() ||
      typeof designation !== "string" ||
      !designation.trim() ||
      !joiningDate
    ) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingEmployee = await Employee.exists({
      createdBy: req.user.workspaceId,
      employeeId: employeeId.trim()
    });
    if (existingEmployee) {
      return res.status(409).json({ message: "This employee ID already exists" });
    }

    const duplicateEmail = await Employee.exists({
      createdBy: req.user.workspaceId,
      email: normalizedEmail
    });
    if (duplicateEmail) {
      return res.status(409).json({ message: "An employee with this email already exists in your workspace" });
    }

    let account = await User.findOne({ email: normalizedEmail })
      .select("_id role workspaceId")
      .lean();
    let createdAccount = false;

    if (account) {
      const accountRole = account.role === "admin" ? "manager" : account.role;
      if (accountRole !== "member" || account.workspaceId?.toString() !== req.user.workspaceId) {
        return res.status(409).json({
          message: "This email is already used by an account outside your workspace"
        });
      }
    } else {
      if (!isStrongPassword(password)) {
        return res.status(400).json({
          message: "Set a password with at least 8 characters, including lowercase, uppercase, a number, and a symbol"
        });
      }

      account = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: await bcrypt.hash(password, 10),
        role: "member",
        workspaceId: req.user.workspaceId
      });
      createdAccount = true;
    }

    let employee;
    try {
      employee = await Employee.create({
        createdBy: req.user.workspaceId,
        userId: account._id,
        employeeId: employeeId.trim(),
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        department: department.trim(),
        designation: designation.trim(),
        joiningDate,
        status,
        profileImage: req.file?.path || req.body.profileImage || ""
      });
    } catch (error) {
      if (createdAccount) {
        try {
          await User.deleteOne({
            _id: account._id,
            workspaceId: req.user.workspaceId
          });
        } catch (rollbackError) {
          logger.error("Employee account rollback failed", {
            error: rollbackError.message,
            stack: rollbackError.stack
          });
        }
      }
      throw error;
    }

    res.status(201).json({
      message: createdAccount
        ? "Employee and individual login account created successfully"
        : "Employee profile linked to the existing workspace account",
      employee,
      account: {
        email: normalizedEmail,
        created: createdAccount
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      const duplicateFields = Object.keys(error.keyPattern || {});
      return res.status(409).json({
        message: duplicateFields.includes("email")
          ? "This email is already registered"
          : "This employee ID already exists"
      });
    }

    res.status(500).json({ message: error.message });
  }
};

// GET ALL EMPLOYEES
const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({
      createdBy: req.user.workspaceId
    }).sort({ createdAt: -1 });

    res.json({
      count: employees.length,
      employees
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET SINGLE EMPLOYEE
const getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findOne({
      _id: req.params.id,
      createdBy: req.user.workspaceId
    });

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE EMPLOYEE
const updateEmployee = async (req, res) => {
  try {
    const allowedFields = [
      "employeeId",
      "name",
      "email",
      "phone",
      "department",
      "designation",
      "joiningDate",
      "status",
      "profileImage"
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (req.file?.path) updates.profileImage = req.file.path;
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "Provide at least one employee field to update" });
    }

    const employee = await Employee.findOneAndUpdate(
      {
        _id: req.params.id,
        createdBy: req.user.workspaceId
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json({
      message: "Employee updated successfully",
      employee
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE EMPLOYEE
const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user.workspaceId
    });

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json({
      message: "Employee deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getMyEmployeeProfile,
  addEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee
};
