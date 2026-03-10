const nodemailer = require("nodemailer");

// Support both SMTP_* and EMAIL_* env var naming conventions
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST   || process.env.EMAIL_HOST   || "smtp.gmail.com",
  port:   Number(process.env.SMTP_PORT || process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || process.env.EMAIL_USER,
    pass: process.env.SMTP_PASS || process.env.EMAIL_PASS,
  },
});

const EMAIL_FROM = process.env.EMAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER || process.env.EMAIL_USER || "SmartPlan <noreply@smartplan.app>";

function html(title, bodyHtml) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body{font-family:'Segoe UI',Arial,sans-serif;background:#080C10;color:#E8DDD0;margin:0;padding:0}
  .wrap{max-width:560px;margin:40px auto;background:#0F1620;border-radius:16px;overflow:hidden;border:1px solid #1A2535}
  .header{background:linear-gradient(135deg,#00D4AA22,#9B7FFF22);padding:32px 36px;border-bottom:1px solid #1A2535}
  .logo{font-size:26px;font-weight:700;color:#00D4AA;letter-spacing:-1px}
  .tagline{font-size:13px;color:#A89F94;margin-top:4px}
  .body{padding:32px 36px}
  h2{color:#E8DDD0;margin-top:0;font-size:20px}
  p{color:#A89F94;line-height:1.7;font-size:14px}
  .highlight{background:#00D4AA18;border-left:3px solid #00D4AA;border-radius:0 8px 8px 0;padding:12px 18px;margin:16px 0}
  .btn{display:inline-block;background:#00D4AA;color:#080C10;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;margin-top:16px}
  .footer{padding:20px 36px;border-top:1px solid #1A2535;font-size:12px;color:#5A534C;text-align:center}
  ul{color:#A89F94;font-size:14px;line-height:1.8;padding-left:20px}
  .stat{display:inline-block;background:#0D1219;border:1px solid #1A2535;border-radius:10px;padding:10px 18px;margin:6px;text-align:center}
  .stat-val{font-size:22px;color:#00D4AA;font-weight:700;display:block}
  .stat-lbl{font-size:11px;color:#5A534C;text-transform:uppercase;letter-spacing:0.8px}
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="logo">SmartPlan</div>
    <div class="tagline">AI-powered academic productivity</div>
  </div>
  <div class="body">${bodyHtml}</div>
  <div class="footer">
    SmartPlan &mdash; Your AI Study Assistant<br>
    This is an automated message. Reply to this email for support.
  </div>
</div>
</body>
</html>`;
}

async function sendWelcomeEmail(user) {
  const body = `
<h2>Welcome to SmartPlan, ${user.name.split(" ")[0]}! 🎓</h2>
<p>Your account has been successfully created. You're all set to take control of your academic life.</p>
<div class="highlight">
  <strong style="color:#E8DDD0">You can now:</strong>
  <ul>
    <li>Organise your subjects and tasks</li>
    <li>Track attendance and avoid warnings</li>
    <li>Generate AI-powered study timetables</li>
    <li>Improve focus with Pomodoro sessions</li>
    <li>Chat with your AI study assistant anytime</li>
  </ul>
</div>
<p><strong style="color:#E8DDD0">Getting started in 3 steps:</strong></p>
<ul>
  <li>Add your subjects</li>
  <li>Create your first task</li>
  <li>Generate today's study plan</li>
</ul>
<a href="${process.env.FRONTEND_URL || "http://localhost:5173"}" class="btn">Open SmartPlan</a>
<p style="margin-top:24px">Stay focused and consistent. We're here to help every step of the way.</p>
<p><em>The SmartPlan Team</em></p>`;

  await transporter.sendMail({
    from:    EMAIL_FROM,
    to:      user.email,
    subject: `Welcome to SmartPlan, ${user.name.split(" ")[0]}!`,
    html:    html("Welcome to SmartPlan", body),
  });
}

async function sendDeadlineEmail(user, task, timeLabel) {
  const urgencyColor = task.priority === "Critical" ? "#FF5A5A" : task.priority === "High" ? "#F5A623" : "#00D4AA";
  const body = `
<h2>⏰ Deadline Reminder</h2>
<p>Hi ${user.name.split(" ")[0]}, your task is coming up soon.</p>
<div class="highlight" style="border-color:${urgencyColor}">
  <strong style="color:#E8DDD0">${task.title}</strong><br>
  <span style="font-size:13px;color:#A89F94">Subject: ${task.subject || "N/A"} &nbsp;·&nbsp; Priority: ${task.priority} &nbsp;·&nbsp; Due: ${task.deadline}</span>
</div>
<p>You still have <strong>${timeLabel}</strong>. Start a Pomodoro focus session now to get it done.</p>
<a href="${process.env.FRONTEND_URL || "http://localhost:5173"}" class="btn">Open SmartPlan</a>`;

  await transporter.sendMail({
    from:    EMAIL_FROM,
    to:      user.email,
    subject: `Reminder: "${task.title}" is due in ${timeLabel}`,
    html:    html("Deadline Reminder", body),
  });
}

async function sendWeeklyReportEmail(user, stats, aiReport) {
  const gradeColor = stats.score >= 80 ? "#4AD66D" : stats.score >= 60 ? "#F5A623" : "#FF5A5A";
  const body = `
<h2>Your Weekly Report 📊</h2>
<p>Hi ${user.name.split(" ")[0]}, here's how your week went:</p>
<div style="text-align:center;margin:20px 0">
  <div class="stat"><span class="stat-val" style="color:${gradeColor}">${aiReport.score || "--"}</span><span class="stat-lbl">Score</span></div>
  <div class="stat"><span class="stat-val">${stats.study_hours}h</span><span class="stat-lbl">Study Time</span></div>
  <div class="stat"><span class="stat-val" style="color:#4AD66D">${stats.completed}</span><span class="stat-lbl">Completed</span></div>
  <div class="stat"><span class="stat-val" style="color:#FF5A5A">${stats.missed}</span><span class="stat-lbl">Missed</span></div>
</div>
${aiReport.highlights?.length ? `<div class="highlight"><strong style="color:#E8DDD0">Highlights:</strong><ul>${aiReport.highlights.map(h => `<li>${h}</li>`).join("")}</ul></div>` : ""}
${aiReport.suggestions?.length ? `<p><strong style="color:#E8DDD0">Suggestions for next week:</strong></p><ul>${aiReport.suggestions.map(s => `<li>${s}</li>`).join("")}</ul>` : ""}
<a href="${process.env.FRONTEND_URL || "http://localhost:5173"}" class="btn">View Full Report</a>`;

  await transporter.sendMail({
    from:    EMAIL_FROM,
    to:      user.email,
    subject: "Your Weekly SmartPlan Productivity Report",
    html:    html("Weekly Report", body),
  });
}

module.exports = { sendWelcomeEmail, sendDeadlineEmail, sendWeeklyReportEmail };

// Generic email for frontend-triggered sends
async function sendGenericEmail({ to, toName, subject, body }) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER || "SmartPlan <noreply@smartplan.app>",
    to,
    subject,
    text: body,
    html: html(subject, `<h2>${subject}</h2><p style="white-space:pre-line;color:#A89F94;font-size:14px;line-height:1.7">${body}</p>`),
  });
}

module.exports.sendGenericEmail = sendGenericEmail;
