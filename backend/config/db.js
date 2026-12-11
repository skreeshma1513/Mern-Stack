const mongoose = require("mongoose");
const logger = require("./logger");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    logger.info("db.connected", { database: mongoose.connection.name });
    console.log("MongoDB Atlas connected");
  } catch (error) {
    logger.error("db.connection_failed", { error: error.message, stack: error.stack });
    process.exit(1);
  }
};

module.exports = connectDB;