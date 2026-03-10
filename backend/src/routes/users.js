const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { User, Task, Pomodoro, Subject } = require("../models");
router.use(authenticate);

// GET /api/users/settings
router.get("/settings", async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("settings");
    res.json(user?.settings || {});
  } catch (err) { next(err); }
});

// PATCH /api/users/settings
router.patch("/settings", async (req, res, next) => {
  const allowed = ["studyGoal","preferredHours","preferredTime","theme","notifyDeadlines","notifyMissed","notifyAttendance","notifyReminders"];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[`settings.${key}`] = req.body[key];
  }
  if (!Object.keys(updates).length) return res.status(400).json({ error: "Nothing to update" });
  try {
    const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true }).select("settings");
    res.json(user.settings);
  } catch (err) { next(err); }
});

// GET /api/users/profile
router.get("/profile", async (req, res, next) => {
  try {
    const [user, tasks, sessions, subCount] = await Promise.all([
      User.findById(req.user.id).select("-passwordHash"),
      Task.aggregate([{ $match: { userId: req.user.id } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
      Pomodoro.aggregate([{ $match: { userId: req.user.id } }, { $group: { _id: null, totalMin: { $sum: "$durationMin" }, sessions: { $sum: 1 } } }]),
      Subject.countDocuments({ userId: req.user.id }),
    ]);
    const taskMap = Object.fromEntries(tasks.map(r => [r._id, r.count]));
    const sesData = sessions[0] || { totalMin: 0, sessions: 0 };
    res.json({
      user,
      stats: {
        subjects:    subCount,
        completed:   taskMap.completed || 0,
        missed:      taskMap.missed    || 0,
        study_hours: (sesData.totalMin / 60).toFixed(1),
        sessions:    sesData.sessions,
      },
    });
  } catch (err) { next(err); }
});

module.exports = router;
