const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { Pomodoro } = require("../models");
router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const sessions = await Pomodoro.find({ userId: req.user.id })
      .populate("subjectId", "name")
      .sort({ startedAt: -1 })
      .limit(100);
    res.json(sessions.map(s => ({ ...s.toObject(), subject_name: s.subjectId?.name, started_at: s.startedAt, ended_at: s.endedAt, duration_min: s.durationMin })));
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  const { subject_id, task_id, duration_min, mode, completed } = req.body;
  try {
    const session = await Pomodoro.create({
      userId: req.user.id,
      subjectId: subject_id || null,
      taskId: task_id || null,
      durationMin: duration_min || 25,
      mode: mode || "focus",
      completed: completed !== false,
      startedAt: new Date(),
      endedAt: new Date(),
    });
    const out = session.toObject();
    out.id = out._id;
    out.duration_min = out.durationMin;
    res.status(201).json(out);
  } catch (err) { next(err); }
});

router.get("/stats", async (req, res, next) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [all, week] = await Promise.all([
      Pomodoro.aggregate([{ $match: { userId: req.user.id, completed: true } }, { $group: { _id: null, total: { $sum: 1 }, minutes: { $sum: "$durationMin" } } }]),
      Pomodoro.aggregate([{ $match: { userId: req.user.id, completed: true, startedAt: { $gte: weekAgo } } }, { $group: { _id: null, total: { $sum: 1 }, minutes: { $sum: "$durationMin" } } }]),
    ]);
    res.json({
      total_sessions:  all[0]?.total   || 0,
      total_minutes:   all[0]?.minutes || 0,
      week_sessions:   week[0]?.total   || 0,
      week_minutes:    week[0]?.minutes || 0,
    });
  } catch (err) { next(err); }
});

module.exports = router;
