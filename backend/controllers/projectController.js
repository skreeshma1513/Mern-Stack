const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");

const getProjectQuery = (req) => {
  const query = { workspaceId: req.user.workspaceId };
  if (req.user.role === "member") query.members = req.user.id;
  return query;
};

const validateMembers = async (memberIds, workspaceId) => {
  if (!Array.isArray(memberIds)) return null;
  if (memberIds.some((id) => !mongoose.isValidObjectId(id))) return null;

  const uniqueIds = [...new Set(memberIds.map(String))];
  const members = await User.find({
    _id: { $in: uniqueIds },
    workspaceId,
    role: "member"
  }).select("_id");

  return members.length === uniqueIds.length ? uniqueIds : null;
};

const getProjects = async (req, res) => {
  try {
    const projects = await Project.find(getProjectQuery(req))
      .select("name description members status createdAt updatedAt")
      .populate("members", "name")
      .sort({ updatedAt: -1 });
    res.json({ projects });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createProject = async (req, res) => {
  try {
    const { name, description = "", status = "Active", members = [] } = req.body || {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Project name is required" });
    }
    if (name.length > 120 || typeof description !== "string" || description.length > 2000) {
      return res.status(400).json({ message: "Project details are too long" });
    }
    if (!["Planning", "Active", "Completed"].includes(status)) {
      return res.status(400).json({ message: "Invalid project status" });
    }

    const validatedMembers = await validateMembers(members, req.user.workspaceId);
    if (!validatedMembers) {
      return res.status(400).json({ message: "Select only members from your workspace" });
    }

    const project = await Project.create({
      workspaceId: req.user.workspaceId,
      createdBy: req.user.id,
      name: name.trim(),
      description: description.trim(),
      status,
      members: validatedMembers
    });

    res.status(201).json({ message: "Project created", project });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateProject = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Project ID is invalid" });
    }

    const updates = {};
    const { name, description, status, members } = req.body || {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim() || name.length > 120) {
        return res.status(400).json({ message: "Project name is invalid" });
      }
      updates.name = name.trim();
    }
    if (description !== undefined) {
      if (typeof description !== "string" || description.length > 2000) {
        return res.status(400).json({ message: "Project description is invalid" });
      }
      updates.description = description.trim();
    }
    if (status !== undefined) {
      if (!["Planning", "Active", "Completed"].includes(status)) {
        return res.status(400).json({ message: "Invalid project status" });
      }
      updates.status = status;
    }
    if (members !== undefined) {
      const validatedMembers = await validateMembers(members, req.user.workspaceId);
      if (!validatedMembers) {
        return res.status(400).json({ message: "Select only members from your workspace" });
      }
      updates.members = validatedMembers;
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "Provide at least one project field to update" });
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, workspaceId: req.user.workspaceId },
      updates,
      { new: true, runValidators: true }
    ).populate("members", "name");

    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json({ message: "Project updated", project });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getProjects, createProject, updateProject };
