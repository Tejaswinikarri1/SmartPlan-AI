const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const { sendGenericEmail } = require("../services/emailService");

router.use(authenticate);

// POST /api/email/send  — called by frontend for ad-hoc notifications
router.post("/send", async (req, res, next) => {
  const { to, toName, subject, body } = req.body;
  if (!to || !subject) return res.status(400).json({ error: "to and subject required" });
  try {
    await sendGenericEmail({ to, toName, subject, body });
    res.json({ sent: true });
  } catch (err) {
    // Non-fatal — email failures should not break the app
    console.warn("[Email] Send failed (non-fatal):", err.message);
    res.json({ sent: false, reason: err.message });
  }
});

module.exports = router;
