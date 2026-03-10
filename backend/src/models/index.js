const mongoose = require("mongoose");
const { Schema } = mongoose;

// ── User ──────────────────────────────────────────────────────────────────────
const UserSchema = new Schema({
  name:         { type: String, required: true, trim: true },
  email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  avatarUrl:    { type: String, default: null },
  lastLogin:    { type: Date, default: null },
  settings: {
    studyGoal:          { type: Number, default: 4 },
    preferredHours:     { type: Number, default: 8 },
    preferredTime:      { type: String, default: "morning" },
    theme:              { type: String, default: "dark" },
    notifyDeadlines:    { type: Boolean, default: true },
    notifyMissed:       { type: Boolean, default: true },
    notifyAttendance:   { type: Boolean, default: true },
    notifyReminders:    { type: Boolean, default: true },
  },
}, { timestamps: true });

// ── Subject ───────────────────────────────────────────────────────────────────
const SubjectSchema = new Schema({
  userId:        { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name:          { type: String, required: true, trim: true },
  code:          { type: String, default: null },
  credits:       { type: Number, default: 3 },
  instructor:    { type: String, default: null },
  color:         { type: String, default: "#00D4AA" },
  reqAttendance: { type: Number, default: 75 },
  difficulty:    { type: String, default: "Medium" },
}, { timestamps: true });
SubjectSchema.index({ userId: 1, name: 1 }, { unique: true });

// ── Task ──────────────────────────────────────────────────────────────────────
const SubtaskSchema = new Schema({
  title:     { type: String, required: true },
  done:      { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
});

const TaskSchema = new Schema({
  userId:           { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subjectId:        { type: Schema.Types.ObjectId, ref: "Subject", default: null },
  title:            { type: String, required: true, trim: true },
  notes:            { type: String, default: null },
  deadline:         { type: String, default: null },   // "YYYY-MM-DD"
  priority:         { type: String, default: "Medium", enum: ["Low","Medium","High","Critical"] },
  type:             { type: String, default: "study" },
  status:           { type: String, default: "pending", enum: ["pending","completed","missed"] },
  durationMin:      { type: Number, default: 30 },
  difficulty:       { type: String, default: "Medium" },
  energy:           { type: String, default: "Medium" },
  rescheduled:      { type: Boolean, default: false },
  rescheduleReason: { type: String, default: null },
  completedAt:      { type: Date, default: null },
  subtasks:         [SubtaskSchema],
}, { timestamps: true });

// ── Attendance ────────────────────────────────────────────────────────────────
const AttendanceSchema = new Schema({
  userId:    { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
  date:      { type: String, required: true },   // "YYYY-MM-DD"
  status:    { type: String, required: true, enum: ["present","absent"] },
}, { timestamps: true });
AttendanceSchema.index({ userId: 1, subjectId: 1, date: 1 }, { unique: true });

// ── Pomodoro Session ──────────────────────────────────────────────────────────
const PomodoroSchema = new Schema({
  userId:     { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subjectId:  { type: Schema.Types.ObjectId, ref: "Subject", default: null },
  taskId:     { type: Schema.Types.ObjectId, ref: "Task", default: null },
  durationMin:{ type: Number, default: 25 },
  mode:       { type: String, default: "focus" },
  completed:  { type: Boolean, default: true },
  startedAt:  { type: Date, default: Date.now },
  endedAt:    { type: Date, default: Date.now },
}, { timestamps: true });

// ── Timetable Slot ────────────────────────────────────────────────────────────
const TimetableSlotSchema = new Schema({
  userId:      { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  date:        { type: String, required: true },
  timeStart:   { type: String, required: true },
  timeEnd:     { type: String, required: true },
  taskLabel:   { type: String, default: null },
  subject:     { type: String, default: null },
  slotType:    { type: String, default: "study" },
  priority:    { type: String, default: null },
  isBreak:     { type: Boolean, default: false },
  aiGenerated: { type: Boolean, default: false },
}, { timestamps: true });

// ── Notification ──────────────────────────────────────────────────────────────
const NotificationSchema = new Schema({
  userId:       { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type:         { type: String, default: "info" },
  category:     { type: String, default: "system" },
  message:      { type: String, required: true },
  read:         { type: Boolean, default: false },
  snoozedUntil: { type: Date, default: null },
}, { timestamps: true });

// ── Chat Message ──────────────────────────────────────────────────────────────
const ChatMessageSchema = new Schema({
  userId:  { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  role:    { type: String, required: true, enum: ["user","assistant","system"] },
  content: { type: String, required: true },
}, { timestamps: true });

// ── AI Log ────────────────────────────────────────────────────────────────────
const AiLogSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  action: { type: String, required: true },
}, { timestamps: true });

// ── AI Recommendation ─────────────────────────────────────────────────────────
const AiRecSchema = new Schema({
  userId:  { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  content: { type: String, required: true },
}, { timestamps: true });

// ── AI Report ─────────────────────────────────────────────────────────────────
const AiReportSchema = new Schema({
  userId:     { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  reportJson: { type: Schema.Types.Mixed, required: true },
}, { timestamps: true });

// ── Study Plan ────────────────────────────────────────────────────────────────
const StudyPlanSchema = new Schema({
  userId:   { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subject:  { type: String, required: true },
  examDate: { type: String, default: null },
  goal:     { type: String, default: "" },
  planJson: { type: Schema.Types.Mixed, default: null },
}, { timestamps: true });

// ── Exports ───────────────────────────────────────────────────────────────────
module.exports = {
  User:         mongoose.model("User",         UserSchema),
  Subject:      mongoose.model("Subject",      SubjectSchema),
  Task:         mongoose.model("Task",         TaskSchema),
  Attendance:   mongoose.model("Attendance",   AttendanceSchema),
  Pomodoro:     mongoose.model("Pomodoro",     PomodoroSchema),
  TimetableSlot:mongoose.model("TimetableSlot",TimetableSlotSchema),
  Notification: mongoose.model("Notification", NotificationSchema),
  ChatMessage:  mongoose.model("ChatMessage",  ChatMessageSchema),
  AiLog:        mongoose.model("AiLog",        AiLogSchema),
  AiRec:        mongoose.model("AiRec",        AiRecSchema),
  AiReport:     mongoose.model("AiReport",     AiReportSchema),
  StudyPlan:    mongoose.model("StudyPlan",    StudyPlanSchema),
};
