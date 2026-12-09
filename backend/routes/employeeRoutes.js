
const express = require("express");
const router = express.Router();
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const { cloudinary, isConfigured } = require("../config/cloudinary");

const protect = require("../middleware/authMiddleware");
const managerOnly = protect.managerOnly;

const {
  getMyEmployeeProfile,
  addEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee
} = require("../controllers/employeeController");

router.get("/me", protect, getMyEmployeeProfile);

const storage = isConfigured
  ? new CloudinaryStorage({
      cloudinary,
      params: {
        folder: "pulsework-ai/employees",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        resource_type: "image"
      }
    })
  : multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }
});

const requireCloudinaryForUploadedFile = (req, res, next) => {
  if (req.file && !isConfigured) {
    return res.status(503).json({
      message: "Cloudinary is not configured. Add CLOUDINARY_URL or Cloudinary credentials to backend/.env."
    });
  }
  return next();
};

router.use(protect, managerOnly);

router.post("/upload", upload.single("profileImage"), requireCloudinaryForUploadedFile, (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Profile image is required" });
  }

  res.status(201).json({
    message: "Image uploaded successfully",
    url: req.file.path,
    profileImage: req.file.path
  });
});

// Add employee
router.post("/", upload.single("profileImage"), requireCloudinaryForUploadedFile, addEmployee);

// Get all employees
router.get("/", getEmployees);

// Get single employee
router.get("/:id", getEmployeeById);

// Update employee
router.put("/:id", upload.single("profileImage"), requireCloudinaryForUploadedFile, updateEmployee);

// Delete employee
router.delete("/:id", deleteEmployee);

module.exports = router;
