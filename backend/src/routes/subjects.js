const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { Subject, Attendance } = require("../models");
router.use(authenticate);

// Helper: expose _id as both _id and id for frontend compatibility
function fmt(s) {
  const o = s.toObject ? s.toObject() : s;
  return { ...o, id: String(o._id) };
}

router.get("/", async (req, res, next) => {
  try {
    const subjects = await Subject.find({ userId: req.user.id }).sort("name");
    res.json(subjects.map(fmt));
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  const { name, code, credits, instructor, color, req_attendance, difficulty } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: "Subject name is required" });
  try {
    const subject = await Subject.create({
      userId: req.user.id,
      name: name.trim(), code: code || null, credits: credits || 3,
      instructor: instructor || null, color: color || "#00D4AA",
      reqAttendance: req_attendance || 75, difficulty: difficulty || "Medium",
    });
    res.status(201).json(fmt(subject));
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "Subject already exists" });
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  const { name, code, credits, instructor, color, req_attendance, difficulty } = req.body;
  try {
    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { ...(name && { name }), ...(code !== undefined && { code }), ...(credits && { credits }), ...(instructor !== undefined && { instructor }), ...(color && { color }), ...(req_attendance && { reqAttendance: req_attendance }), ...(difficulty && { difficulty }) } },
      { new: true }
    );
    if (!subject) return res.status(404).json({ error: "Subject not found" });
    res.json(fmt(subject));
  } catch (err) { next(err); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await Subject.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

router.get("/:id/attendance", async (req, res, next) => {
  try {
    const [attended, absent, total] = await Promise.all([
      Attendance.countDocuments({ userId: req.user.id, subjectId: req.params.id, status: "present" }),
      Attendance.countDocuments({ userId: req.user.id, subjectId: req.params.id, status: "absent" }),
      Attendance.countDocuments({ userId: req.user.id, subjectId: req.params.id }),
    ]);
    res.json({ attended, absent, total });
  } catch (err) { next(err); }
});

module.exports = router;