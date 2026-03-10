const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { TimetableSlot } = require("../models");
router.use(authenticate);

router.get("/", async (req, res, next) => {
  const date = req.query.date || new Date().toISOString().split("T")[0];
  try {
    const slots = await TimetableSlot.find({ userId: req.user.id, date }).sort("timeStart");
    res.json(slots.map(s => ({ ...s.toObject(), time_start: s.timeStart, time_end: s.timeEnd, task_label: s.taskLabel, slot_type: s.slotType, is_break: s.isBreak })));
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  const { slots, date } = req.body;
  const d = date || new Date().toISOString().split("T")[0];
  if (!Array.isArray(slots)) return res.status(400).json({ error: "slots array required" });
  try {
    await TimetableSlot.deleteMany({ userId: req.user.id, date: d });
    const docs = slots.map(s => ({
      userId: req.user.id, date: d,
      timeStart: s.time || "08:00", timeEnd: s.end || "08:30",
      taskLabel: s.task || null, subject: s.subject || null,
      slotType: s.type || "study", priority: s.priority || null,
      isBreak: s.isBreak || false, aiGenerated: true,
    }));
    const saved = await TimetableSlot.insertMany(docs);
    res.status(201).json(saved);
  } catch (err) { next(err); }
});

router.delete("/", async (req, res, next) => {
  const date = req.query.date || new Date().toISOString().split("T")[0];
  try {
    await TimetableSlot.deleteMany({ userId: req.user.id, date });
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;
