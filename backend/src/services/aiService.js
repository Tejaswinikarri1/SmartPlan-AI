/**
 * aiService.js — MongoDB version
 * Supports Groq, Grok (xAI), OpenAI, Anthropic
 * Priority: GROQ_API_KEY → XAI_API_KEY → OPENAI_API_KEY → ANTHROPIC_API_KEY
 */

const https = require("https");

function getProvider() {
  if (process.env.GROQ_API_KEY?.startsWith("gsk_"))       return "groq";
  if (process.env.XAI_API_KEY?.startsWith("xai-"))        return "grok";
  if (process.env.OPENAI_API_KEY?.startsWith("sk-"))      return "openai";
  if (process.env.ANTHROPIC_API_KEY?.startsWith("sk-ant")) return "anthropic";
  return null;
}

function httpsPost(hostname, path, headers, body) {
  return new Promise((resolve, reject) => {
    const buf = Buffer.from(body);
    const req = https.request(
      { hostname, path, method: "POST", headers: { ...headers, "Content-Length": buf.length } },
      res => {
        let data = "";
        res.on("data", chunk => { data += chunk; });
        res.on("end", () => {
          try { resolve(JSON.parse(data)); }
          catch { reject(new Error("Invalid JSON: " + data.slice(0, 200))); }
        });
      }
    );
    req.on("error", reject);
    req.write(buf);
    req.end();
  });
}

async function callAI(messages, systemPrompt, maxTokens = 2000) {
  const provider = getProvider();
  if (!provider)
    throw new Error("No AI key found. Add GROQ_API_KEY, XAI_API_KEY, OPENAI_API_KEY or ANTHROPIC_API_KEY to backend/.env");

  const system = systemPrompt || "You are SmartPlan AI. Return only valid JSON unless told otherwise.";

  if (provider === "groq") {
  const data = await httpsPost(
    "api.groq.com",
    "/openai/v1/chat/completions",
    {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.GROQ_API_KEY
    },
    JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        ...messages
      ]
    })
  );

  if (data.error) throw new Error("Groq: " + data.error.message);
  return data.choices?.[0]?.message?.content || "";
}
  if (provider === "grok") {
    const data = await httpsPost(
      "api.x.ai", "/v1/chat/completions",
      { "Content-Type": "application/json", Authorization: "Bearer " + process.env.XAI_API_KEY },
      JSON.stringify({ model: "grok-3", max_tokens: maxTokens, messages: [{ role: "system", content: system }, ...messages] })
    );
    if (data.error) throw new Error("Grok: " + data.error.message);
    return data.choices?.[0]?.message?.content || "";
  }
  if (provider === "openai") {
    const data = await httpsPost(
      "api.openai.com", "/v1/chat/completions",
      { "Content-Type": "application/json", Authorization: "Bearer " + process.env.OPENAI_API_KEY },
      JSON.stringify({ model: "gpt-4o-mini", max_tokens: maxTokens, messages: [{ role: "system", content: system }, ...messages] })
    );
    if (data.error) throw new Error("OpenAI: " + data.error.message);
    return data.choices?.[0]?.message?.content || "";
  }
  // Anthropic
  const data = await httpsPost(
    "api.anthropic.com", "/v1/messages",
    { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: maxTokens, system, messages })
  );
  if (data.error) throw new Error("Anthropic: " + data.error.message);
  return (data.content || []).map(x => x.text || "").join("");
}

function parseJSON(raw) {
  console.log("[parseJSON] Raw response length:", raw.length);
  
  // Step 1: Try parsing raw as-is
  try {
    return JSON.parse(raw);
  } catch (e1) {
    console.log("[parseJSON] Direct parse failed:", e1.message.slice(0, 100));
  }

  // Step 2: Remove markdown code fences
  const clean = raw.replace(/```json|```/g, "").trim();
  
  // Step 3: Try parsing cleaned
  try {
    return JSON.parse(clean);
  } catch (e2) {
    console.log("[parseJSON] Cleaned parse failed:", e2.message.slice(0, 100));
  }

  // Step 4: Find outermost JSON object by brace matching
  let start = -1, depth = 0;
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === "{") { 
      if (depth === 0) start = i; 
      depth++; 
    } else if (clean[i] === "}") {
      depth--;
      if (depth === 0 && start !== -1) {
        try { 
          const obj = JSON.parse(clean.slice(start, i + 1));
          console.log("[parseJSON] Brace-matched parse succeeded");
          return obj;
        } catch (e3) {
          console.log("[parseJSON] Brace-matched parse at position", start, "failed");
        }
      }
    }
  }

  // Step 5: Try finding all JSON objects and arrays
  const arrMatch = clean.match(/\[[\s\S]*\]/);
  if (arrMatch) {
    try { 
      console.log("[parseJSON] Array matched and parsed");
      return JSON.parse(arrMatch[0]); 
    } catch (e4) {}
  }

  const objMatch = clean.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try { 
      console.log("[parseJSON] Object matched and parsed");
      return JSON.parse(objMatch[0]); 
    } catch (e5) {}
  }

  console.error("[parseJSON] All parsing attempts failed. Raw:", clean.slice(0, 300));
  throw new Error("Unable to parse JSON from AI response");
}

async function getUserContext(userId) {
  const { Task, Subject, Pomodoro, Attendance, User } = require("../models");
  const [tasks, subjects, sessions, user] = await Promise.all([
    Task.find({ userId }),
    Subject.find({ userId }),
    Pomodoro.aggregate([{ $match: { userId } }, { $group: { _id: null, m: { $sum: "$durationMin" } } }]),
    User.findById(userId).select("settings"),
  ]);

  const attData = await Promise.all(subjects.map(async s => {
    const [att, tot] = await Promise.all([
      Attendance.countDocuments({ userId, subjectId: s._id, status: "present" }),
      Attendance.countDocuments({ userId, subjectId: s._id }),
    ]);
    return { name: s.name, attended: att, total: tot };
  }));

  const avgAttendance = attData.length
    ? Math.round(attData.reduce((sum, r) => sum + (r.total > 0 ? (r.attended / r.total) * 100 : 0), 0) / attData.length)
    : 0;

  const today = new Date().toISOString().split("T")[0];
  return {
    totalTasks:    tasks.length,
    completed:     tasks.filter(x => x.status === "completed").length,
    pending:       tasks.filter(x => x.status === "pending").length,
    missed:        tasks.filter(x => x.status === "missed").length,
    overdue:       tasks.filter(x => x.status === "pending" && x.deadline && x.deadline < today).map(x => x.title),
    critical:      tasks.filter(x => x.priority === "Critical" && x.status === "pending").map(x => x.title),
    subjects:      subjects.map(s => s.name),
    studyHours:    ((sessions[0]?.m || 0) / 60).toFixed(1),
    avgAttendance: avgAttendance + "%",
    settings:      user?.settings || {},
    todayDate:     today,
    provider:      getProvider() || "none",
  };
}

async function chatWithAI(userId, message, history = []) {
  const ctx = await getUserContext(userId);
  const system = `You are SmartPlan AI, a warm academic productivity assistant.\nStudent data: ${JSON.stringify(ctx)}.\nRespond in 3-5 helpful sentences and end with one clear next step.`;
  return callAI(
    [...history.slice(-10).map(m => ({ role: m.role, content: m.content })), { role: "user", content: message }],
    system, 600
  );
}

async function generateTimetable(pendingTasks, settings) {
  const startH = settings.preferredTime === "afternoon" ? 13
               : settings.preferredTime === "evening"   ? 17 : 8;
  const seen = new Set();
  const uniqueTasks = pendingTasks.filter(t => {
    if (seen.has(t.title)) return false;
    seen.add(t.title);
    return true;
  }).slice(0, 10);

  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  uniqueTasks.sort((a, b) => (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4));

  const toTime = mins =>
    String(Math.floor(mins / 60) % 24).padStart(2, "0") + ":" +
    String(mins % 60).padStart(2, "0");

  let cursor = startH * 60;
  let studyBlockMins = 0;
  const slots = [];

  for (const task of uniqueTasks) {
    const dur = Math.max(15, Math.min(120, Number(task.duration_min || task.durationMin) || 30));
    if (studyBlockMins >= 50) {
      slots.push({ time: toTime(cursor), end: toTime(cursor + 10), task: "Short Break", subject: null, type: "break", priority: null, duration: 10, isBreak: true });
      cursor += 10;
      studyBlockMins = 0;
    }
    slots.push({ time: toTime(cursor), end: toTime(cursor + dur), task: task.title, subject: task.subject || null, type: task.type || "study", priority: task.priority, duration: dur, isBreak: false });
    cursor += dur;
    studyBlockMins += dur;
  }
  return slots;
}

async function generateStudyPlan(subject, examDate, goal = "") {
  const days = Math.max(1, Math.round((new Date(examDate) - new Date()) / 86400000));
  const raw = await callAI(
    [{ role: "user", content: `Create ${Math.min(days, 14)} day study plan.\nSubject: ${subject}\nExam: ${examDate}\nGoal: ${goal || "Score high"}\nReturn JSON array: [{day,date,focus,tasks:[string],hours,tips}]` }],
    "Return ONLY a JSON array. No markdown.", 1500
  );
  return parseJSON(raw);
}

async function generateWeeklyReport(userId) {
  const { Task, Subject, Pomodoro, Attendance, User } = require("../models");
  const [tasks, subjects, sessions, user] = await Promise.all([
    Task.find({ userId }),
    Subject.find({ userId }),
    Pomodoro.aggregate([{ $match: { userId } }, { $group: { _id: null, m: { $sum: "$durationMin" } } }]),
    User.findById(userId).select("settings"),
  ]);

  // Get detailed task breakdown
  const byPriority = {
    Critical: tasks.filter(t => t.priority === "Critical"),
    High: tasks.filter(t => t.priority === "High"),
    Medium: tasks.filter(t => t.priority === "Medium"),
    Low: tasks.filter(t => t.priority === "Low"),
  };

  // Get attendance details per subject
  const attData = await Promise.all(subjects.map(async s => {
    const [att, tot] = await Promise.all([
      Attendance.countDocuments({ userId, subjectId: s._id, status: "present" }),
      Attendance.countDocuments({ userId, subjectId: s._id }),
    ]);
    const pct = tot > 0 ? Math.round((att / tot) * 100) : 0;
    return { name: s.name, attended: att, total: tot, percentage: pct, req: s.reqAttendance };
  }));

  // Calculate completion rate
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(x => x.status === "completed").length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Get overdue tasks
  const today = new Date().toISOString().split("T")[0];
  const overdueTasks = tasks.filter(x => x.status === "pending" && x.deadline && x.deadline < today);

  // Build rich context
  const richContext = {
    student: user?.settings?.studyGoal || "Improve academic performance",
    stats: {
      totalTasks,
      completed: completedTasks,
      pending: tasks.filter(x => x.status === "pending").length,
      missed: tasks.filter(x => x.status === "missed").length,
      completionRate: completionRate + "%",
      overdue: overdueTasks.length,
      studyHours: ((sessions[0]?.m || 0) / 60).toFixed(1),
    },
    tasksByPriority: {
      critical: { total: byPriority.Critical.length, completed: byPriority.Critical.filter(x => x.status === "completed").length },
      high: { total: byPriority.High.length, completed: byPriority.High.filter(x => x.status === "completed").length },
      medium: { total: byPriority.Medium.length, completed: byPriority.Medium.filter(x => x.status === "completed").length },
      low: { total: byPriority.Low.length, completed: byPriority.Low.filter(x => x.status === "completed").length },
    },
    attendance: attData.map(a => ({
      subject: a.name,
      present: a.attended,
      total: a.total,
      percentage: a.percentage,
      required: a.req,
      status: a.percentage >= a.req ? "Safe" : "At Risk",
    })),
    overdueTasks: overdueTasks.map(t => t.title).slice(0, 5),
  };

  console.log("[generateWeeklyReport] Context ready:", JSON.stringify(richContext).slice(0, 300));

  try {
    const raw = await callAI(
      [{
        role: "user",
        content: `Generate a detailed weekly productivity report. Provide AT LEAST 3-4 specific suggestions for each section.\n\nStudent Data:\n${JSON.stringify(richContext, null, 2)}\n\nReturn ONLY valid JSON (all fields required):\n{\n  "score": <number 0-100>,\n  "grade": <"A+" | "A" | "B" | "C" | "D">,\n  "summary": <1-2 sentence summary>,\n  "strengths": [<at least 4 specific, actionable strengths>],\n  "improvements": [<at least 4 specific areas to improve>],\n  "nextWeekPlan": [<at least 4 specific actionable steps for next week>],\n  "motivationalQuote": <encouraging quote>\n}`
      }],
      "You are an academic productivity AI. Return ONLY valid JSON with no markdown formatting. Provide detailed, specific suggestions based on the student's actual performance data.",
      2000
    );

    console.log("[generateWeeklyReport] AI response length:", raw.length, "First 200 chars:", raw.slice(0, 200));
    
    const parsed = parseJSON(raw);
    
    console.log("[generateWeeklyReport] Successfully parsed report");
    return parsed;
  } catch (error) {
    console.error("[generateWeeklyReport] Error:", error.message);
    throw error;
  }
}

module.exports = { callAI, chatWithAI, generateTimetable, generateStudyPlan, generateWeeklyReport, getUserContext, getProvider };
