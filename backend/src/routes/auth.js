const router  = require("express").Router();
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const { User } = require("../models");
const { sendWelcomeEmail } = require("../services/emailService");

// POST /api/auth/register
router.post("/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
    body("password")
      .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
      .matches(/[A-Z]/).withMessage("Must contain an uppercase letter")
      .matches(/[0-9]/).withMessage("Must contain a number")
      .matches(/[^A-Za-z0-9]/).withMessage("Must contain a symbol"),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { name, email, password } = req.body;
    try {
      if (await User.findOne({ email })) return res.status(409).json({ error: "Email already registered" });
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({ name, email, passwordHash });
      sendWelcomeEmail(user).catch(console.warn);
      const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
      res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (err) { next(err); }
  }
);

// POST /api/auth/login
router.post("/login",
  [body("email").isEmail().normalizeEmail(), body("password").notEmpty()],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email });
      if (!user || !(await bcrypt.compare(password, user.passwordHash)))
        return res.status(401).json({ error: "Incorrect email or password" });
      await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });
      const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
      res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (err) { next(err); }
  }
);

// GET /api/auth/me
const { authenticate } = require("../middleware/auth");
router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("-passwordHash");
    res.json(user || {});
  } catch (err) { next(err); }
});

module.exports = router;
