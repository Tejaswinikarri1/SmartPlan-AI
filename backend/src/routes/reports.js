const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { AiReport, Task, Pomodoro, Subject, Attendance } = require("../models");
const { generateWeeklyReport } = require("../services/aiService");
router.use(authenticate);

router.get("/latest", async (req, res, next) => {
  try {
    const report = await AiReport.findOne({ userId: req.user.id }).sort({ createdAt: -1 });
    if (!report) return res.json(null);
    res.json({ ...report.reportJson, savedAt: report.createdAt });
  } catch (err) { next(err); }
});

router.post("/save", async (req, res, next) => {
  const { report } = req.body;
  if (!report || typeof report !== "object") return res.status(400).json({ error: "report object required" });
  try {
    const saved = await AiReport.create({ userId: req.user.id, reportJson: report });
    res.status(201).json({ id: saved._id, savedAt: saved.createdAt });
  } catch (err) { next(err); }
});

router.get("/weekly", async (req, res, next) => {
  try {
    const uid = req.user.id;
    const [tasks, sessions, subjects, user] = await Promise.all([
      Task.aggregate([{ $match: { userId: uid } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
      Pomodoro.aggregate([{ $match: { userId: uid } }, { $group: { _id: null, total_min: { $sum: "$durationMin" } } }]),
      Subject.find({ userId: uid }),
      require("../models").User.findById(uid).select("name email"),
    ]);
    const taskMap = Object.fromEntries(tasks.map(r => [r._id, r.count]));
    const attData = await Promise.all(subjects.map(async s => {
      const [att, tot] = await Promise.all([
        Attendance.countDocuments({ userId: uid, subjectId: s._id, status: "present" }),
        Attendance.countDocuments({ userId: uid, subjectId: s._id }),
      ]);
      return { name: s.name, attended: att, total: tot };
    }));
    res.json({
      user:        { name: user.name, email: user.email },
      period:      "all time",
      completed:   taskMap.completed || 0,
      missed:      taskMap.missed    || 0,
      pending:     taskMap.pending   || 0,
      study_hours: ((sessions[0]?.total_min || 0) / 60).toFixed(1),
      attendance:  attData,
    });
  } catch (err) { next(err); }
});

router.post("/generate", async (req, res, next) => {
  try {
    const report = await generateWeeklyReport(req.user.id);
    await AiReport.create({ userId: req.user.id, reportJson: report });
    res.json(report);
  } catch (err) { next(err); }
});

module.exports = router;
