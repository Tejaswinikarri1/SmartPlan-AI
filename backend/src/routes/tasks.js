const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { Task, Subject } = require("../models");
router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const filter = { userId: req.user.id };
    if (req.query.status)     filter.status    = req.query.status;
    if (req.query.priority)   filter.priority  = req.query.priority;
    if (req.query.subject_id) filter.subjectId = req.query.subject_id;
    const tasks = await Task.find(filter)
      .populate("subjectId", "name color")
      .sort({ deadline: 1, createdAt: -1 });
    // Flatten subject name for frontend compatibility
    const out = tasks.map(t => {
      const obj = t.toObject();
      obj.subject_name  = obj.subjectId?.name  || null;
      obj.subject_color = obj.subjectId?.color || null;
      obj.subject_id    = obj.subjectId?._id   || null;
      obj.id            = obj._id;
      obj.duration_min  = obj.durationMin;
      delete obj.subjectId;
      return obj;
    });
    res.json(out);
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  const { title, notes, deadline, priority, type, duration_min, difficulty, energy, subject_id, subtasks } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: "Title is required" });
  try {
    const task = await Task.create({
      userId: req.user.id,
      subjectId: subject_id || null,
      title: title.trim(), notes: notes || null, deadline: deadline || null,
      priority: priority || "Medium", type: type || "study",
      durationMin: duration_min || 30, difficulty: difficulty || "Medium", energy: energy || "Medium",
      subtasks: (subtasks || []).map((s, i) => ({ title: s.title || s, sortOrder: i })),
    });
    const out = task.toObject();
    out.id = out._id;
    out.duration_min = out.durationMin;
    res.status(201).json(out);
  } catch (err) { next(err); }
});

router.patch("/:id", async (req, res, next) => {
  const fields = ["title","notes","deadline","priority","type","status","durationMin","difficulty","energy","rescheduled","rescheduleReason"];
  const updates = {};
  for (const f of fields) {
    const alias = f === "durationMin" ? "duration_min" : f === "rescheduleReason" ? "reschedule_reason" : f;
    if (req.body[alias] !== undefined) updates[f] = req.body[alias];
    if (req.body[f]     !== undefined) updates[f] = req.body[f];
  }
  if (updates.status === "completed") updates.completedAt = new Date();
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: updates },
      { new: true }
    );
    if (!task) return res.status(404).json({ error: "Task not found" });
    const out = task.toObject();
    out.id = out._id;
    out.duration_min = out.durationMin;
    res.json(out);
  } catch (err) { next(err); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;
