require("dotenv").config();

const cloudinary = require("cloudinary").v2;

const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
if (cloudinaryUrl) {
  const credentials = new URL(cloudinaryUrl);
  if (credentials.protocol !== "cloudinary:") {
    throw new Error("CLOUDINARY_URL must use the cloudinary:// scheme");
  }
  cloudinary.config({
    cloud_name: credentials.hostname,
    api_key: decodeURIComponent(credentials.username),
    api_secret: decodeURIComponent(credentials.password),
    secure: true
  });
} else {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

const config = cloudinary.config();
const isConfigured = Boolean(config.cloud_name && config.api_key && config.api_secret);

module.exports = { cloudinary, isConfigured };