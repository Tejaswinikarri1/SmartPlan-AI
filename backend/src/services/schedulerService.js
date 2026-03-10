const cron = require("node-cron");
const { Task, User, Notification } = require("../models");
const { sendDeadlineEmail, sendWeeklyReportEmail } = require("./emailService");
const { generateWeeklyReport } = require("./aiService");

function initScheduler() {
  // Every 30 min: deadline reminders
  cron.schedule("*/30 * * * *", async () => {
    try {
      const thresholds = [
        { label: "24 hours", hours: 24 },
        { label: "6 hours",  hours: 6  },
        { label: "1 hour",   hours: 1  },
      ];
      const today = new Date().toISOString().split("T")[0];
      for (const t of thresholds) {
        const cutoff = new Date(Date.now() + t.hours * 60 * 60 * 1000).toISOString().split("T")[0];
        const tasks = await Task.find({ status: "pending", deadline: { $lte: cutoff, $gte: today } }).populate({ path: "userId", model: User, select: "name email settings" });
        for (const task of tasks) {
          if (!task.userId?.settings?.notifyDeadlines) continue;
          const dup = await Notification.findOne({ userId: task.userId._id, message: { $regex: task.title }, createdAt: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) } });
          if (dup) continue;
          await Notification.create({ userId: task.userId._id, type: "warn", category: "tasks", message: `Task "${task.title}" is due in ${t.label}! Priority: ${task.priority}` });
          sendDeadlineEmail({ name: task.userId.name, email: task.userId.email }, task, t.label).catch(console.warn);
        }
      }
    } catch (err) { console.error("[Scheduler] Deadline error:", err.message); }
  });

  // Midnight: auto-mark overdue as missed
  cron.schedule("0 0 * * *", async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const result = await Task.updateMany({ status: "pending", deadline: { $lt: today } }, { $set: { status: "missed" } });
      console.log(`[Scheduler] Marked ${result.modifiedCount} tasks as missed.`);
    } catch (err) { console.error("[Scheduler] Auto-miss error:", err.message); }
  });

  // Sunday 8pm: weekly email report
  cron.schedule("0 20 * * 0", async () => {
    try {
      const users = await User.find({ "settings.notifyReminders": true });
      for (const user of users) {
        try {
          const [report, sessions, tasks] = await Promise.all([
            generateWeeklyReport(user._id),
            require("../models").Pomodoro.aggregate([{ $match: { userId: user._id, startedAt: { $gte: new Date(Date.now() - 7 * 86400000) } } }, { $group: { _id: null, total_min: { $sum: "$durationMin" } } }]),
            Task.aggregate([{ $match: { userId: user._id, updatedAt: { $gte: new Date(Date.now() - 7 * 86400000) } } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
          ]);
          const taskMap = Object.fromEntries(tasks.map(r => [r._id, r.count]));
          await sendWeeklyReportEmail(user, { study_hours: ((sessions[0]?.total_min || 0) / 60).toFixed(1), completed: taskMap.completed || 0, missed: taskMap.missed || 0 }, report);
        } catch (e) { console.warn(`[Scheduler] Report failed for ${user.email}:`, e.message); }
      }
    } catch (err) { console.error("[Scheduler] Weekly report error:", err.message); }
  });

  console.log("[Scheduler] All cron jobs initialised.");
}

module.exports = { initScheduler };
