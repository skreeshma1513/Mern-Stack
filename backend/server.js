
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
dotenv.config();

const http = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const logger = require("./config/logger");
const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const taskRoutes = require("./routes/taskRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const projectRoutes = require("./routes/projectRoutes");
const teamRoutes = require("./routes/teamRoutes");
const aiRoutes = require("./routes/aiRoutes");
const messageRoutes = require("./routes/messageRoutes");
const configureMessageSocket = require("./socket/messageSocket");

const app = express();

// Middleware
app.use(cors());
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    logger.log({
      level: res.statusCode >= 400 ? "warn" : "info",
      message: "http.request",
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt
    });
  });
  next();
});
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/messages", messageRoutes);

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || true,
    methods: ["GET", "POST"]
  }
});
app.set("io", io);
configureMessageSocket(io);


// Test route
app.get("/", (req, res) => {
  res.send("PulseWork-AI Backend is Running!");
});

// MongoDB and Server
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    httpServer.listen(PORT, () => {
      logger.info("server.started", { port: PORT });
    });
  } catch (error) {
    logger.error("server.startup_failed", { error: error.message, stack: error.stack });
  }
};

startServer();
