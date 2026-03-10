const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { AiLog, AiRec, AiReport, ChatMessage, StudyPlan, TimetableSlot } = require("../models");
const { callAI, generateTimetable, generateStudyPlan } = require("../services/aiService");
router.use(authenticate);

// POST /api/ai/generate — secure AI proxy
router.post("/generate", async (req, res, next) => {
  const { messages, system } = req.body;
  if (!messages || !Array.isArray(messages)) return res.status(400).json({ error: "messages array required" });
  try {
    const text = await callAI(messages, system || null, 1200);
    await AiLog.create({ userId: req.user.id, action: (system || messages[0]?.content || "AI call").slice(0, 120) });
    res.json({ text });
  } catch (err) { next(err); }
});

// POST /api/ai/timetable
router.post("/timetable", async (req, res, next) => {
  try {
    const { Task, Subject } = require("../models");
    const tasks    = await Task.find({ userId: req.user.id, status: "pending" }).sort({ deadline: 1 }).populate("subjectId","name");
    const settings = (await require("../models").User.findById(req.user.id).select("settings"))?.settings || {};
    const slots    = await generateTimetable(tasks.map(t => ({ ...t.toObject(), title: t.title, duration_min: t.durationMin, priority: t.priority, subject: t.subjectId?.name, type: t.type })), settings);
    const today    = new Date().toISOString().split("T")[0];
    await TimetableSlot.deleteMany({ userId: req.user.id, date: today });
    await TimetableSlot.insertMany(slots.map(s => ({ userId: req.user.id, date: today, timeStart: s.time, timeEnd: s.end || s.time, taskLabel: s.task, subject: s.subject, slotType: s.type || "study", priority: s.priority, isBreak: s.isBreak || false, aiGenerated: true })));
    await AiLog.create({ userId: req.user.id, action: "Generated timetable" });
    res.json({ slots });
  } catch (err) { next(err); }
});

// POST /api/ai/study-plan
router.post("/study-plan", async (req, res, next) => {
  const { subject, exam_date, goal } = req.body;
  if (!subject || !exam_date) return res.status(400).json({ error: "subject and exam_date required" });
  try {
    const plan = await generateStudyPlan(subject, exam_date, goal);
    const sp   = await StudyPlan.create({ userId: req.user.id, subject, examDate: exam_date, goal: goal || "", planJson: plan });
    await AiLog.create({ userId: req.user.id, action: `Study plan: ${subject} on ${exam_date}` });
    res.json({ plan, plan_id: sp._id });
  } catch (err) { next(err); }
});

router.get("/study-plans", async (req, res, next) => {
  try {
    const plans = await StudyPlan.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(plans);
  } catch (err) { next(err); }
});

// GET /api/ai/log
router.get("/log", async (req, res, next) => {
  try {
    const logs = await AiLog.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50);
    res.json(logs.map(l => ({ id: l._id, action: l.action, created_at: l.createdAt })));
  } catch (err) { next(err); }
});

// POST /api/ai/log
router.post("/log", async (req, res, next) => {
  const { action } = req.body;
  if (!action) return res.status(400).json({ error: "action required" });
  try {
    const log = await AiLog.create({ userId: req.user.id, action: String(action).slice(0, 255) });
    res.status(201).json({ id: log._id, action: log.action, created_at: log.createdAt });
  } catch (err) { next(err); }
});

// GET /api/ai/chat
router.get("/chat", async (req, res, next) => {
  try {
    const msgs = await ChatMessage.find({ userId: req.user.id }).sort({ createdAt: 1 });
    res.json(msgs.map(m => ({ id: m._id, role: m.role, content: m.content, created_at: m.createdAt })));
  } catch (err) { next(err); }
});

// POST /api/ai/chat
router.post("/chat", async (req, res, next) => {
  const { role, content } = req.body;
  if (!role || !content) return res.status(400).json({ error: "role and content required" });
  try {
    const msg = await ChatMessage.create({ userId: req.user.id, role, content });
    res.status(201).json({ id: msg._id, role: msg.role, content: msg.content, created_at: msg.createdAt });
  } catch (err) { next(err); }
});

// DELETE /api/ai/chat
router.delete("/chat", async (req, res, next) => {
  try {
    await ChatMessage.deleteMany({ userId: req.user.id });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// GET /api/ai/recommendations
router.get("/recommendations", async (req, res, next) => {
  try {
    const recs = await AiRec.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20);
    res.json(recs.map(r => ({ id: r._id, content: r.content, created_at: r.createdAt })));
  } catch (err) { next(err); }
});

// POST /api/ai/recommendations
router.post("/recommendations", async (req, res, next) => {
  const { recommendations } = req.body;
  if (!Array.isArray(recommendations)) return res.status(400).json({ error: "recommendations array required" });
  try {
    await AiRec.deleteMany({ userId: req.user.id });
    const docs = recommendations.map(r => ({ userId: req.user.id, content: typeof r === "string" ? r : JSON.stringify(r) }));
    const saved = await AiRec.insertMany(docs);
    res.status(201).json(saved.map(r => ({ id: r._id, content: r.content, created_at: r.createdAt })));
  } catch (err) { next(err); }
});

module.exports = router;
