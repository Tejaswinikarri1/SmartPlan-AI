require("dotenv").config();
const express      = require("express");
const cors         = require("cors");
const helmet       = require("helmet");
const compression  = require("compression");
const morgan       = require("morgan");
const { connectDB } = require("./config/db");
const { initScheduler } = require("./services/schedulerService");

const authRoutes         = require("./routes/auth");
const userRoutes         = require("./routes/users");
const subjectRoutes      = require("./routes/subjects");
const taskRoutes         = require("./routes/tasks");
const attendanceRoutes   = require("./routes/attendance");
const pomodoroRoutes     = require("./routes/pomodoro");
const timetableRoutes    = require("./routes/timetable");
const notificationRoutes = require("./routes/notifications");
const chatRoutes         = require("./routes/chat");
const aiRoutes           = require("./routes/ai");
const reportRoutes       = require("./routes/reports");
const emailRoutes        = require("./routes/email");

const app = express();

app.use(helmet());
app.use(compression());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/health", (_, res) => res.json({ status: "ok", time: new Date() }));

app.use("/api/auth",          authRoutes);
app.use("/api/users",         userRoutes);
app.use("/api/subjects",      subjectRoutes);
app.use("/api/tasks",         taskRoutes);
app.use("/api/attendance",    attendanceRoutes);
app.use("/api/pomodoro",      pomodoroRoutes);
app.use("/api/timetable",     timetableRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/chat",          chatRoutes);
app.use("/api/ai",            aiRoutes);
app.use("/api/reports",       reportRoutes);
app.use("/api/email",         emailRoutes);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`\nSmartPlan API running on http://localhost:${PORT}`);
  await connectDB();
  initScheduler();
});
