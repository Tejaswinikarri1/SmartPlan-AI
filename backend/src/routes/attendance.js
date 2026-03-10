const router = require("express").Router();
const mongoose = require("mongoose");
const { authenticate } = require("../middleware/auth");
const { Attendance, Subject } = require("../models");
router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const records = await Attendance.find({ userId: req.user.id })
      .populate("subjectId", "name")
      .sort({ date: -1 });
    res.json(records.map(r => ({
      ...r.toObject(),
      id: String(r._id),
      subject_name: r.subjectId?.name,
    })));
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  const { subject_id, date, status } = req.body;
  if (!subject_id || !status) return res.status(400).json({ error: "subject_id and status required" });
  try {
    // Convert string subject_id to MongoDB ObjectId
    let subjectObjectId;
    try {
      subjectObjectId = new mongoose.Types.ObjectId(subject_id);
    } catch {
      return res.status(400).json({ error: "Invalid subject_id format" });
    }

    const finalDate = date || new Date().toISOString().split("T")[0];
    console.log(`[ATTENDANCE] Marking ${status} for subject ${subject_id} (ObjectId: ${subjectObjectId}) on ${finalDate}`);

    const record = await Attendance.findOneAndUpdate(
      { userId: req.user.id, subjectId: subjectObjectId, date: finalDate },
      { $set: { status } },
      { upsert: true, new: true }
    );
    
    console.log(`[ATTENDANCE] Successfully created/updated record for subject ${subjectObjectId}`);
    res.status(201).json({ ...record.toObject(), id: String(record._id) });
  } catch (err) { 
    console.error(`[ATTENDANCE] Error: ${err.message}`);
    next(err); 
  }
});

// GET /api/attendance/summary — returns per-subject counts keyed by subject id
router.get("/summary", async (req, res, next) => {
  try {
    const subjects = await Subject.find({ userId: req.user.id });
    const summary = await Promise.all(subjects.map(async s => {
      const [attended, absent, total] = await Promise.all([
        Attendance.countDocuments({ userId: req.user.id, subjectId: s._id, status: "present" }),
        Attendance.countDocuments({ userId: req.user.id, subjectId: s._id, status: "absent" }),
        Attendance.countDocuments({ userId: req.user.id, subjectId: s._id }),
      ]);
      return {
        id: String(s._id),   // ← string id so frontend map lookup works
        name: s.name,
        req_attendance: s.reqAttendance,
        attended,
        absent,
        total,
      };
    }));
    res.json(summary);
  } catch (err) { next(err); }
});

module.exports = router;