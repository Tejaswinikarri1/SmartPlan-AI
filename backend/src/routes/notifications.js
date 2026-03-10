const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { Notification } = require("../models");
router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const filter = { userId: req.user.id };
    if (req.query.category && req.query.category !== "all") filter.category = req.query.category;
    if (req.query.unread === "true") filter.read = false;
    const notifs = await Notification.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(notifs.map(n => ({ ...n.toObject(), id: n._id })));
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  const { type, category, message } = req.body;
  try {
    const n = await Notification.create({ userId: req.user.id, type: type || "info", category: category || "system", message });
    res.status(201).json({ ...n.toObject(), id: n._id });
  } catch (err) { next(err); }
});

router.patch("/read-all", async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user.id }, { $set: { read: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.patch("/:id/read", async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: { read: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.patch("/:id/snooze", async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: { snoozedUntil: req.body.until, read: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;
