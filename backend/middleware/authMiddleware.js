
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      message: "Not authorized. Please login."
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }

  if (decoded.purpose === "two-factor") {
    return res.status(401).json({
      message: "Complete two-factor verification before accessing this resource"
    });
  }

  try {
    const user = await User.findById(decoded.id).select("role workspaceId");
    if (!user) {
      return res.status(401).json({ message: "Account is no longer available" });
    }

    const role = user.role === "admin" ? "manager" : user.role;
    const workspaceId = user.workspaceId || (role === "manager" ? user._id : null);

    if (!workspaceId) {
      return res.status(403).json({ message: "Your account is not part of a workspace" });
    }

    req.user = {
      id: user._id.toString(),
      role,
      workspaceId: workspaceId.toString()
    };
    return next();
  } catch (error) {
    return next(error);
  }
};

const managerOnly = (req, res, next) => {
  if (req.user?.role !== "manager") {
    return res.status(403).json({ message: "Manager access required" });
  }

  return next();
};

module.exports = protect;
module.exports.managerOnly = managerOnly;
