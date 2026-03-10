const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { ChatMessage } = require("../models");
const { chatWithAI } = require("../services/aiService");
router.use(authenticate);

router.get("/history", async (req, res, next) => {
  try {
    const msgs = await ChatMessage.find({ userId: req.user.id }).sort({ createdAt: 1 }).limit(100);
    res.json(msgs);
  } catch (err) { next(err); }
});

router.post("/message", async (req, res, next) => {
  const { message, history } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: "Message required" });
  try {
    await ChatMessage.create({ userId: req.user.id, role: "user", content: message });
    const reply = await chatWithAI(req.user.id, message, history || []);
    await ChatMessage.create({ userId: req.user.id, role: "assistant", content: reply });
    res.json({ reply });
  } catch (err) { next(err); }
});

router.delete("/history", async (req, res, next) => {
  try {
    await ChatMessage.deleteMany({ userId: req.user.id });
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;
