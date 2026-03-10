import {
  useState,
  useEffect,
  useContext,
  useCallback,
  useRef,
  createContext,
} from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";

// --- Google Fonts ------------------------------------------------------------
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap";
document.head.appendChild(fontLink);

// --- Theme -------------------------------------------------------------------
const T = {
  bg: "#080C10",
  surface: "#0D1219",
  surfaceHover: "#111820",
  card: "#0F1620",
  cardHover: "#141D28",
  border: "#1A2535",
  borderHover: "#243347",
  teal: "#00D4AA",
  tealDim: "#009A7A",
  tealBg: "rgba(0,212,170,0.08)",
  tealBgHover: "rgba(0,212,170,0.14)",
  bone: "#E8DDD0",
  boneDim: "#A89F94",
  boneVeryDim: "#5A534C",
  red: "#FF5A5A",
  redDim: "#C44",
  redBg: "rgba(255,90,90,0.08)",
  amber: "#F5A623",
  amberBg: "rgba(245,166,35,0.08)",
  blue: "#4A9EFF",
  purple: "#9B7FFF",
  green: "#4AD66D",
  fontHead: "'Fraunces', serif",
  fontBody: "'Plus Jakarta Sans', sans-serif",
  fontMono: "'IBM Plex Mono', monospace",
};

// --- App Context -------------------------------------------------------------
const AppCtx = createContext(null);

// --- Helpers -----------------------------------------------------------------
let uidCounter = 0;
function uid() {
  // Combine timestamp with a counter to ensure uniqueness even when called multiple times in the same millisecond
  return Date.now().toString(36) + (uidCounter++).toString(36) + Math.random().toString(36).slice(2, 8);
}
function today() {
  return new Date().toISOString().split("T")[0];
}
function fmt(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
function playBeep(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const sequences = {
      focus: [
        { freq: 880, start: 0, dur: 0.18 },
        { freq: 1100, start: 0.22, dur: 0.18 },
        { freq: 1320, start: 0.44, dur: 0.32 },
      ],
      break: [
        { freq: 660, start: 0, dur: 0.22 },
        { freq: 880, start: 0.26, dur: 0.22 },
      ],
    };
    const notes = sequences[type] || sequences.focus;
    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, ctx.currentTime + start);
      gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + start + dur,
      );
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    });
  } catch (e) {
    /* audio not supported */
  }
}
function fmtDate(d) {
  return new Date(d + "T00:00:00").toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}
function greetTime() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function storageKey(email) {
  return "sp_" + email;
}
function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem("sp_users") || "[]");
  } catch {
    return [];
  }
}
function saveUsers(u) {
  localStorage.setItem("sp_users", JSON.stringify(u));
}
function loadUserData(email) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(email)) || "null");
  } catch {
    return null;
  }
}
function saveUserData(email, data) {
  localStorage.setItem(storageKey(email), JSON.stringify(data));
}
function priorityOrder(p) {
  return { Critical: 0, High: 1, Medium: 2, Low: 3 }[p] ?? 4;
}
function priorityColor(p) {
  return (
    { Critical: T.red, High: T.amber, Medium: T.teal, Low: T.boneDim }[p] ??
    T.boneDim
  );
}
function typeColor(t) {
  const m = {
    study: T.teal,
    assignment: T.blue,
    "exam prep": T.red,
    project: T.purple,
    revision: T.amber,
    lab: T.green,
  };
  return m[t] ?? T.teal;
}

const defaultSettings = {
  studyGoal: "Improve GPA and stay consistent",
  preferredHours: 4,
  preferredTime: "morning",
  notifyDeadlines: true,
  notifyMissed: true,
  notifyAttendance: true,
  notifyReminders: true,
  theme: "deep",
};

// Sidebar collapse state persisted separately
function getSidebarCollapsed() {
  try {
    return localStorage.getItem("sp_sidebar_collapsed") === "1";
  } catch {
    return false;
  }
}
function setSidebarCollapsed(v) {
  try {
    localStorage.setItem("sp_sidebar_collapsed", v ? "1" : "0");
  } catch {}
}

function emptyData() {
  return {
    subjects: [],
    tasks: [],
    attendance: {},
    sessions: [],
    notifications: [],
    timetable: [],
    report: {
      score: 0,
      grade: "N/A",
      motivationalQuote:
        "Start your academic journey today. Generate your first AI report to unlock personalized insights and actionable recommendations for success.",
      summary:
        "Welcome to SmartPlan! Your weekly report will appear here once you generate one. Track your productivity, study hours, task completion, and attendance to see your growth over time.",
      strengths: [
        "Add tasks and subjects to see your performance metrics",
        "Track attendance and study sessions consistently",
        "Use the Pomodoro timer to maintain focus and productivity",
      ],
      improvements: [
        "Start by adding your subjects and courses",
        "Complete some tasks to build your productivity score",
        "Mark attendance to track your class participation",
        "Run focus sessions to accumulate study hours",
      ],
      nextWeekPlan: [
        "Add all your courses to get started",
        "Create tasks for the week and set deadlines",
        "Aim for at least 2-3 focus sessions daily",
        "Click 'Generate AI Report' to get personalized recommendations based on your data",
        "Review your attendance and adjust study schedule accordingly",
      ],
    },
    aiRecs: [],
    aiLog: [],
    chatHistory: [],
    settings: { ...defaultSettings },
  };
}

// --- API Call -----------------------------------------------------------------
// ALL AI calls route through the backend — no API keys exposed in browser.
async function callClaude(messages, system) {
  const token = localStorage.getItem("sp_token") || "";
  const res = await fetch("/api/ai/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + token,
    },
    body: JSON.stringify({ messages, system }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "AI request failed (" + res.status + ")");
  }
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.text || "";
}

// --- Backend Data API Layer ---------------------------------------------------
// All CRUD calls go through these helpers — PostgreSQL is the source of truth.

function authHeaders() {
  return {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + (localStorage.getItem("sp_token") || ""),
  };
}

async function api(method, path, body) {
  const res = await fetch("/api" + path, {
    method,
    headers: authHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json().catch(() => ({}));
}

// Load ALL app data from backend on login — replaces localStorage reads
async function loadAllData() {
  try {
    const [subjects, tasks, sessions, notifs, timetable, attendance] = await Promise.all([
      api("GET", "/subjects"),
      api("GET", "/tasks"),
      api("GET", "/pomodoro"),
      api("GET", "/notifications"),
      api("GET", "/timetable?date=" + new Date().toISOString().split("T")[0]),
      api("GET", "/attendance/summary"),
    ]);

    // Normalise subjects first — always stringify MongoDB _id
    const normSubjects = (subjects || []).map(s => ({
      id: String(s._id || s.id || ""),
      name: s.name,
      credits: s.credits || 3,
      req: s.reqAttendance || s.req_attendance || 75,
      difficulty: s.difficulty || "Medium",
      color: s.color || "#00D4AA",
    }));

    // Build attendance map keyed by subject id (string)
    // Backend /attendance/summary returns { id, attended, total } per subject
    const attendanceMap = {};
    normSubjects.forEach(s => {
      attendanceMap[s.id] = { attended: 0, total: 0 }; // default
    });
    (attendance || []).forEach(r => {
      const key = String(r.id || r._id || "");
      if (key) attendanceMap[key] = {
        attended: Number(r.attended || 0),
        total: Number(r.total || 0),
      };
    });

    // Normalise tasks
    const normTasks = (tasks || []).map(t => ({
      id: t.id,
      title: t.title,
      subject: t.subject_name || "",
      subject_id: t.subject_id,
      deadline: t.deadline ? t.deadline.split("T")[0] : "",
      priority: t.priority,
      type: t.type,
      status: t.status,
      duration: t.duration_min || 30,
      duration_min: t.duration_min || 30,
      difficulty: t.difficulty,
      energy: t.energy,
      notes: t.notes || "",
      rescheduled: t.rescheduled || false,
      rescheduleReason: t.reschedule_reason || "",
      createdAt: new Date(t.created_at).getTime(),
      subtasks: [],
    }));

    // Normalise pomodoro sessions
    const normSessions = (sessions || []).map(s => ({
      id: s.id,
      subject: s.subject_name || "",
      duration: s.duration_min || 25,
      ts: new Date(s.started_at || s.ended_at).getTime(),
    }));

    // Normalise notifications
    const normNotifs = (notifs || []).map(n => ({
      id: n.id,
      msg: n.message,
      type: n.type,
      read: n.read,
      ts: new Date(n.created_at).getTime(),
    }));

    // Normalise timetable slots
    const normTimetable = (timetable || []).map(s => ({
      time: s.time_start ? s.time_start.slice(0, 5) : "08:00",
      end: s.time_end ? s.time_end.slice(0, 5) : "08:30",
      task: s.task_label || "",
      subject: s.subject || "",
      type: s.slot_type || "study",
      priority: s.priority || "Medium",
      duration: s.duration_min || 30,
      isBreak: s.is_break || false,
    }));

    // Load AI data
    const [aiLogRaw, chatRaw, recsRaw, reportRaw] = await Promise.allSettled([
      api("GET", "/ai/log"),
      api("GET", "/ai/chat"),
      api("GET", "/ai/recommendations"),
      api("GET", "/reports/latest"),
    ]);

    const normAiLog = (aiLogRaw.status === "fulfilled" ? aiLogRaw.value : []).map(l => ({
      action: l.action,
      ts: new Date(l.created_at).getTime(),
    }));

    const normChat = (chatRaw.status === "fulfilled" ? chatRaw.value : []).map(m => ({
      role: m.role,
      content: m.content,
    }));

    const normRecs = (recsRaw.status === "fulfilled" ? recsRaw.value : []).map(r =>
      typeof r.content === "string" ? r.content : JSON.stringify(r.content)
    );

    const savedReport = reportRaw.status === "fulfilled" ? reportRaw.value : null;

    return {
      subjects: normSubjects,
      tasks: normTasks,
      sessions: normSessions,
      notifications: normNotifs,
      timetable: normTimetable,
      attendance: attendanceMap,
      aiLog: normAiLog,
      chatHistory: normChat,
      aiRecs: normRecs,
      report: savedReport || null,
    };
  } catch (e) {
    console.warn("loadAllData failed, falling back to localStorage:", e.message);
    return null;
  }
}

// --- Email Service (via Backend API) -----------------------------------------
// Emails are sent server-side via Nodemailer. No keys exposed in frontend.
async function sendEmail({ to, toName, subject, body }) {
  try {
    await fetch("/api/email/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (localStorage.getItem("sp_token") || ""),
      },
      body: JSON.stringify({ to, toName, subject, body }),
    });
  } catch (e) {
    console.warn("Email send failed (non-critical):", e.message);
  }
}

function buildWelcomeEmail(name) {
  return {
    subject: "Welcome to SmartPlan!",
    body: `Hello ${name},

Welcome to SmartPlan. Your account has been successfully created.

You can now:
  * Organize your subjects and tasks
  * Track attendance and deadlines
  * Generate AI-powered study timetables
  * Improve your productivity with Pomodoro focus sessions

Getting started takes less than a minute:
  1. Add your subjects
  2. Create your first task
  3. Generate today's study plan

Stay focused and productive.
The SmartPlan Team

---
Need help? Reply to this email or visit SmartPlan.
This is an automated message from SmartPlan.`,
  };
}

function buildDeadlineEmail(name, task, timeLabel) {
  return {
    subject: `Reminder: "${task.title}" due in ${timeLabel}`,
    body: `Hello ${name},

Your task is coming up soon.

Task: ${task.title}
Subject: ${task.subject || "N/A"}
Priority: ${task.priority}
Due: ${task.deadline}

Tip: You still have time to complete this task. Consider starting a focus session now.

Open SmartPlan to continue.

The SmartPlan Team`,
  };
}

function buildWeeklyReportEmail(name, stats) {
  return {
    subject: "Your Weekly SmartPlan Productivity Report",
    body: `Hello ${name},

Here is your productivity summary for this week.

Productivity Score: ${stats.score}
Study Time: ${stats.hours} hours
Tasks Completed: ${stats.completed}
Tasks Missed: ${stats.missed}
Average Attendance: ${stats.attendance}%

${stats.score >= 70 ? "Great work this week! Keep up the momentum." : "There is room to improve. Try adding more focus sessions."}

${stats.missed > 0 ? "* You missed " + stats.missed + " tasks. Consider rescheduling them." : "* No missed tasks this week. Excellent!"}
${stats.attendance < 75 ? "* Your attendance needs attention. Try to attend more classes." : "* Your attendance is on track."}

Keep going -- consistency is the key to success.

The SmartPlan Team`,
  };
}

// --- Toast --------------------------------------------------------------------
function ToastContainer({ toasts }) {
  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{
            background: T.card,
            border:
              "1px solid " +
              (t.type === "error"
                ? T.red
                : t.type === "warn"
                  ? T.amber
                  : T.teal),
            borderRadius: 10,
            padding: "12px 18px",
            color: T.bone,
            fontFamily: T.fontBody,
            fontSize: 13,
            boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
            maxWidth: 320,
            animation: "slideIn 0.3s ease",
            borderLeft:
              "3px solid " +
              (t.type === "error"
                ? T.red
                : t.type === "warn"
                  ? T.amber
                  : T.teal),
          }}
        >
          <div
            style={{
              fontWeight: 600,
              color:
                t.type === "error"
                  ? T.red
                  : t.type === "warn"
                    ? T.amber
                    : T.teal,
              marginBottom: 2,
            }}
          >
            {t.type === "error"
              ? "Error"
              : t.type === "warn"
                ? "Warning"
                : "Info"}
          </div>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// --- Sidebar ------------------------------------------------------------------
const NAV = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  },
  {
    id: "subjects",
    label: "Subjects",
    icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
  },
  {
    id: "tasks",
    label: "Tasks",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  },
  {
    id: "timetable",
    label: "Timetable",
    icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
  {
    id: "pomodoro",
    label: "Pomodoro",
    icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    id: "report",
    label: "Report",
    icon: "M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.437L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9",
  },
];

function NavIcon({ d }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

function Sidebar({
  page,
  setPage,
  unread,
  firstName,
  onLogout,
  collapsed,
  setCollapsed,
}) {
  const w = collapsed ? 64 : 220;

  // Ctrl+B keyboard shortcut
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        setCollapsed((c) => {
          const next = !c;
          setSidebarCollapsed(next);
          return next;
        });
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      style={{
        width: w,
        minHeight: "100vh",
        background: T.surface,
        borderRight: "1px solid " + T.border,
        display: "flex",
        flexDirection: "column",
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 100,
        transition: "width 0.22s cubic-bezier(0.4,0,0.2,1)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: collapsed ? "22px 0 18px" : "22px 18px 18px",
          borderBottom: "1px solid " + T.border,
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          gap: 8,
          flexShrink: 0,
        }}
      >
        {!collapsed && (
          <div>
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 20,
                color: T.teal,
                fontWeight: 700,
                letterSpacing: -0.5,
                whiteSpace: "nowrap",
              }}
            >
              SmartPlan
            </div>
            <div
              style={{
                fontFamily: T.fontBody,
                fontSize: 11,
                color: T.boneDim,
                marginTop: 2,
              }}
            >
              Hi, {firstName}
            </div>
          </div>
        )}
        <div
          onClick={() =>
            setCollapsed((c) => {
              const next = !c;
              setSidebarCollapsed(next);
              return next;
            })
          }
          title={
            collapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"
          }
          style={{
            width: 28,
            height: 28,
            borderRadius: 7,
            border: "1px solid " + T.border,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            color: T.boneDim,
            flexShrink: 0,
            transition: "all 0.15s",
            background: "transparent",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = T.teal;
            e.currentTarget.style.borderColor = T.teal;
            e.currentTarget.style.background = T.tealBg;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = T.boneDim;
            e.currentTarget.style.borderColor = T.border;
            e.currentTarget.style.background = "transparent";
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {collapsed ? (
              <>
                <path d="M13 5l7 7-7 7" />
                <path d="M5 5l7 7-7 7" />
              </>
            ) : (
              <>
                <path d="M11 5l-7 7 7 7" />
                <path d="M19 5l-7 7 7 7" />
              </>
            )}
          </svg>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
        {NAV.map((n) => {
          const active = page === n.id;
          return (
            <div
              key={n.id}
              onClick={() => setPage(n.id)}
              title={collapsed ? n.label : ""}
              style={{
                padding: collapsed ? "11px 0" : "10px 18px",
                cursor: "pointer",
                fontFamily: T.fontBody,
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                color: active ? T.teal : T.boneDim,
                background: active ? T.tealBg : "transparent",
                borderLeft: collapsed
                  ? "none"
                  : active
                    ? "3px solid " + T.teal
                    : "3px solid transparent",
                borderRight: collapsed
                  ? active
                    ? "3px solid " + T.teal
                    : "3px solid transparent"
                  : "none",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "center",
                justifyContent: collapsed ? "center" : "space-between",
                gap: 10,
                position: "relative",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.color = T.bone;
                  e.currentTarget.style.background = T.surfaceHover;
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.color = active ? T.teal : T.boneDim;
                  e.currentTarget.style.background = active
                    ? T.tealBg
                    : "transparent";
                }
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexShrink: 0,
                }}
              >
                <NavIcon d={n.icon} />
                {!collapsed && (
                  <span style={{ whiteSpace: "nowrap" }}>{n.label}</span>
                )}
              </div>
              {!collapsed && n.id === "notifications" && unread > 0 && (
                <span
                  style={{
                    background: T.red,
                    color: "#fff",
                    borderRadius: 10,
                    padding: "1px 7px",
                    fontSize: 11,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {unread}
                </span>
              )}
              {collapsed && n.id === "notifications" && unread > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: 6,
                    right: 8,
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: T.red,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div
        style={{
          padding: collapsed ? "12px 0" : "14px 18px",
          borderTop: "1px solid " + T.border,
          display: "flex",
          justifyContent: collapsed ? "center" : "flex-start",
        }}
      >
        <div
          onClick={onLogout}
          title={collapsed ? "Logout" : ""}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontFamily: T.fontBody,
            fontSize: 13,
            color: T.boneDim,
            cursor: "pointer",
            padding: "6px 0",
            transition: "color 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = T.red)}
          onMouseLeave={(e) => (e.currentTarget.style.color = T.boneDim)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          {!collapsed && "Logout"}
        </div>
      </div>
    </div>
  );
}

// --- Profile Dropdown ---------------------------------------------------------
function ProfileDropdown({ user, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div
        onClick={() => setOpen((o) => !o)}
        title={user.name}
        style={{
          width: 38,
          height: 38,
          borderRadius: "50%",
          background: open ? T.teal : T.tealBg,
          border: "2px solid " + (open ? T.teal : T.border),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "all 0.18s",
          fontFamily: T.fontHead,
          fontSize: 14,
          fontWeight: 700,
          color: open ? T.bg : T.teal,
          userSelect: "none",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = T.teal;
        }}
        onMouseLeave={(e) => {
          if (!open) e.currentTarget.style.borderColor = T.border;
        }}
      >
        {initials}
      </div>

      {open && (
        <div
          style={{
            position: "absolute",
            top: 48,
            right: 0,
            zIndex: 9000,
            background: T.card,
            border: "1px solid " + T.border,
            borderRadius: 14,
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
            minWidth: 230,
            overflow: "hidden",
            animation: "dropIn 0.18s ease",
          }}
        >
          <div
            style={{
              padding: "18px 18px 14px",
              borderBottom: "1px solid " + T.border,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: T.tealBg,
                border: "2px solid " + T.teal,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: T.fontHead,
                fontSize: 18,
                fontWeight: 700,
                color: T.teal,
                marginBottom: 10,
              }}
            >
              {initials}
            </div>
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 16,
                color: T.bone,
                fontWeight: 600,
              }}
            >
              {user.name}
            </div>
            <div
              style={{
                fontFamily: T.fontMono,
                fontSize: 11,
                color: T.boneDim,
                marginTop: 3,
              }}
            >
              {user.email}
            </div>
          </div>

          <div style={{ padding: "8px 0" }}>
            <div
              onClick={() => {
                onNavigate("profile");
                setOpen(false);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 18px",
                cursor: "pointer",
                transition: "background 0.12s",
                fontFamily: T.fontBody,
                fontSize: 13,
                color: T.bone,
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = T.tealBg)
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: T.surface,
                  border: "1px solid " + T.border,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  color: T.teal,
                  fontWeight: 700,
                }}
              >
                P
              </div>
              Profile
            </div>

            <div style={{ height: 1, background: T.border, margin: "6px 0" }} />

            <div
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 18px",
                cursor: "pointer",
                transition: "background 0.12s",
                fontFamily: T.fontBody,
                fontSize: 13,
                color: T.red,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = T.redBg)}
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: T.redBg,
                  border: "1px solid " + T.redDim,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  color: T.red,
                  fontWeight: 700,
                }}
              >
                X
              </div>
              Logout
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- KPI Card -----------------------------------------------------------------
function KpiCard({ label, value, color, sub }) {
  return (
    <div
      style={{
        background: T.card,
        border: "1px solid " + T.border,
        borderRadius: 14,
        padding: "20px 22px",
        borderTop: "3px solid " + (color || T.teal),
        flex: 1,
        minWidth: 0,
      }}
    >
      <div
        style={{
          fontFamily: T.fontBody,
          fontSize: 11,
          color: T.boneDim,
          textTransform: "uppercase",
          letterSpacing: 1,
          marginBottom: 8,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: T.fontHead,
          fontSize: 34,
          color: color || T.teal,
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      {sub && (
        <div
          style={{
            fontFamily: T.fontBody,
            fontSize: 11,
            color: T.boneVeryDim,
            marginTop: 6,
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}

// --- Progress Bar -------------------------------------------------------------
function ProgressBar({ pct, color, height }) {
  return (
    <div
      style={{
        background: T.border,
        borderRadius: 99,
        height: height || 6,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: clamp(pct, 0, 100) + "%",
          height: "100%",
          background: color || T.teal,
          borderRadius: 99,
          transition: "width 0.5s ease",
        }}
      />
    </div>
  );
}

// --- Toggle Switch ------------------------------------------------------------
function Toggle({ value, onChange }) {
  return (
    <div
      onClick={() => onChange(!value)}
      style={{
        width: 44,
        height: 24,
        borderRadius: 12,
        background: value ? T.teal : T.border,
        cursor: "pointer",
        position: "relative",
        transition: "background 0.2s",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 3,
          left: value ? 23 : 3,
          width: 18,
          height: 18,
          borderRadius: 9,
          background: value ? T.bg : T.boneDim,
          transition: "left 0.2s",
        }}
      />
    </div>
  );
}

// --- Btn ----------------------------------------------------------------------
function Btn({
  children,
  onClick,
  variant,
  disabled,
  small,
  style: extraStyle,
}) {
  const base = {
    fontFamily: T.fontBody,
    fontSize: small ? 12 : 13,
    fontWeight: 600,
    cursor: disabled ? "not-allowed" : "pointer",
    borderRadius: 8,
    padding: small ? "6px 14px" : "9px 18px",
    border: "none",
    transition: "all 0.15s",
    opacity: disabled ? 0.5 : 1,
    ...(extraStyle || {}),
  };
  if (variant === "ghost") {
    return (
      <button
        style={{
          ...base,
          background: "transparent",
          color: T.boneDim,
          border: "1px solid " + T.border,
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            e.currentTarget.style.borderColor = T.teal;
            e.currentTarget.style.color = T.teal;
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = T.border;
          e.currentTarget.style.color = T.boneDim;
        }}
        onClick={disabled ? undefined : onClick}
      >
        {children}
      </button>
    );
  }
  if (variant === "danger") {
    return (
      <button
        style={{
          ...base,
          background: T.redBg,
          color: T.red,
          border: "1px solid " + T.redDim,
        }}
        onMouseEnter={(e) => {
          if (!disabled)
            e.currentTarget.style.background = "rgba(255,90,90,0.15)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = T.redBg;
        }}
        onClick={disabled ? undefined : onClick}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      style={{ ...base, background: T.teal, color: T.bg }}
      onMouseEnter={(e) => {
        if (!disabled) e.currentTarget.style.background = T.tealDim;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = T.teal;
      }}
      onClick={disabled ? undefined : onClick}
    >
      {children}
    </button>
  );
}

// --- Input --------------------------------------------------------------------
function Input({
  value,
  onChange,
  placeholder,
  type,
  min,
  max,
  onKeyDown,
  style: extraStyle,
}) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      type={type || "text"}
      min={min}
      max={max}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={onKeyDown}
      style={{
        background: T.surface,
        border: "1px solid " + (focused ? T.teal : T.border),
        borderRadius: 8,
        padding: "9px 12px",
        color: T.bone,
        fontFamily: T.fontBody,
        fontSize: 13,
        outline: "none",
        width: "100%",
        boxSizing: "border-box",
        transition: "border-color 0.15s",
        ...(extraStyle || {}),
      }}
    />
  );
}

function Select({ value, onChange, children, style: extraStyle }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        background: T.surface,
        border: "1px solid " + T.border,
        borderRadius: 8,
        padding: "9px 12px",
        color: T.bone,
        fontFamily: T.fontBody,
        fontSize: 13,
        outline: "none",
        width: "100%",
        boxSizing: "border-box",
        cursor: "pointer",
        ...(extraStyle || {}),
      }}
    >
      {children}
    </select>
  );
}

function Textarea({ value, onChange, placeholder, rows }) {
  const [focused, setFocused] = useState(false);
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows || 3}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        background: T.surface,
        border: "1px solid " + (focused ? T.teal : T.border),
        borderRadius: 8,
        padding: "9px 12px",
        color: T.bone,
        fontFamily: T.fontBody,
        fontSize: 13,
        outline: "none",
        width: "100%",
        boxSizing: "border-box",
        resize: "vertical",
        transition: "border-color 0.15s",
      }}
    />
  );
}

// --- Section Header -----------------------------------------------------------
function SectionHead({ title, sub, action }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-between",
        marginBottom: 24,
      }}
    >
      <div>
        <h2
          style={{
            fontFamily: T.fontHead,
            fontSize: 28,
            color: T.bone,
            margin: 0,
            fontWeight: 600,
          }}
        >
          {title}
        </h2>
        {sub && (
          <div
            style={{
              fontFamily: T.fontBody,
              fontSize: 13,
              color: T.boneDim,
              marginTop: 4,
            }}
          >
            {sub}
          </div>
        )}
      </div>
      {action}
    </div>
  );
}

// --- Card ---------------------------------------------------------------------
function Card({ children, style: extraStyle }) {
  return (
    <div
      style={{
        background: T.card,
        border: "1px solid " + T.border,
        borderRadius: 14,
        padding: "20px",
        ...(extraStyle || {}),
      }}
    >
      {children}
    </div>
  );
}

// --- Label --------------------------------------------------------------------
function FieldLabel({ children }) {
  return (
    <div
      style={{
        fontFamily: T.fontBody,
        fontSize: 11,
        color: T.boneDim,
        textTransform: "uppercase",
        letterSpacing: 0.8,
        marginBottom: 6,
        fontWeight: 600,
      }}
    >
      {children}
    </div>
  );
}

// --- Settings Modal (slide-in from right) --------------------------------------
function SettingsModal({ open, onClose, state, dispatch, pushNotif }) {
  const { settings } = state;
  const [s, setS] = useState({ ...settings });

  useEffect(() => {
    setS({ ...settings });
  }, [settings, open]);

  function upd(key, val) {
    setS((prev) => ({ ...prev, [key]: val }));
  }
  function save() {
    dispatch({ type: "SET_SETTINGS", payload: s });
    pushNotif({ type: "info", msg: "Settings saved." });
    onClose();
  }

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 399,
            animation: "fadeIn 0.2s ease",
          }}
        />
      )}
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: 420,
          background: T.surface,
          borderLeft: "1px solid " + T.border,
          zIndex: 400,
          display: "flex",
          flexDirection: "column",
          transform: open ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.3s cubic-bezier(0.4,0,0.2,1)",
          boxShadow: open ? "-8px 0 40px rgba(0,0,0,0.5)" : "none",
        }}
      >
        <div
          style={{
            padding: "24px 28px 20px",
            borderBottom: "1px solid " + T.border,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 22,
                color: T.bone,
                fontWeight: 600,
              }}
            >
              Settings
            </div>
            <div
              style={{
                fontFamily: T.fontBody,
                fontSize: 12,
                color: T.boneDim,
                marginTop: 3,
              }}
            >
              Personalize your SmartPlan experience
            </div>
          </div>
          <div
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: T.card,
              border: "1px solid " + T.border,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: T.boneDim,
              fontSize: 16,
              fontWeight: 700,
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = T.red;
              e.currentTarget.style.color = T.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = T.border;
              e.currentTarget.style.color = T.boneDim;
            }}
          >
            x
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          <div
            style={{
              background: T.card,
              border: "1px solid " + T.border,
              borderRadius: 14,
              padding: "20px",
              marginBottom: 20,
            }}
          >
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 16,
                color: T.bone,
                fontWeight: 600,
                marginBottom: 18,
              }}
            >
              Study Preferences
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <FieldLabel>Study Goal</FieldLabel>
                <Input
                  value={s.studyGoal}
                  onChange={(v) => upd("studyGoal", v)}
                  placeholder="e.g. Improve GPA"
                />
              </div>
              <div>
                <FieldLabel>Daily Target Hours: {s.preferredHours}h</FieldLabel>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={s.preferredHours}
                  onChange={(e) =>
                    upd("preferredHours", Number(e.target.value))
                  }
                  style={{ width: "100%", accentColor: T.teal, marginTop: 6 }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11,
                    color: T.boneVeryDim,
                    marginTop: 4,
                  }}
                >
                  <span>1h</span>
                  <span>12h</span>
                </div>
              </div>
              <div>
                <FieldLabel>Preferred Study Time</FieldLabel>
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  {["morning", "afternoon", "evening"].map((opt) => {
                    const isActive = s.preferredTime === opt;
                    const label = opt.charAt(0).toUpperCase() + opt.slice(1);
                    return (
                      <div
                        key={opt}
                        onClick={() => upd("preferredTime", opt)}
                        style={{
                          flex: 1,
                          textAlign: "center",
                          padding: "9px 0",
                          borderRadius: 8,
                          cursor: "pointer",
                          fontSize: 13,
                          fontWeight: 600,
                          transition: "all 0.15s",
                          background: isActive ? T.teal : T.surface,
                          color: isActive ? T.bg : T.boneDim,
                          border: "1px solid " + (isActive ? T.teal : T.border),
                        }}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              background: T.card,
              border: "1px solid " + T.border,
              borderRadius: 14,
              padding: "20px",
              marginBottom: 20,
            }}
          >
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 16,
                color: T.bone,
                fontWeight: 600,
                marginBottom: 18,
              }}
            >
              Notifications
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {[
                { key: "notifyDeadlines", label: "Deadline Reminders" },
                { key: "notifyMissed", label: "Missed Task Alerts" },
                { key: "notifyAttendance", label: "Attendance Warnings" },
                { key: "notifyReminders", label: "Study Reminders" },
              ].map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: 14, color: T.bone }}>
                    {item.label}
                  </span>
                  <Toggle
                    value={s[item.key]}
                    onChange={(v) => upd(item.key, v)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              background: T.card,
              border: "1px solid " + T.border,
              borderRadius: 14,
              padding: "20px",
              marginBottom: 24,
            }}
          >
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 16,
                color: T.bone,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              Theme
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              {[
                {
                  id: "deep",
                  label: "Deep Dark",
                  bg: "#080C10",
                  accent: "#00D4AA",
                },
                {
                  id: "midnight",
                  label: "Midnight Blue",
                  bg: "#060818",
                  accent: "#5A9EFF",
                },
                {
                  id: "amoled",
                  label: "AMOLED Black",
                  bg: "#000000",
                  accent: "#00E5C4",
                },
              ].map((theme) => {
                const active = (s.theme || "deep") === theme.id;
                return (
                  <div
                    key={theme.id}
                    onClick={() => upd("theme", theme.id)}
                    style={{
                      flex: 1,
                      padding: "10px 12px",
                      borderRadius: 10,
                      cursor: "pointer",
                      textAlign: "center",
                      background: theme.bg,
                      border:
                        "2px solid " + (active ? theme.accent : "#1A2535"),
                      transition: "all 0.15s",
                    }}
                  >
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        background: theme.accent,
                        margin: "0 auto 6px",
                      }}
                    />
                    <div
                      style={{
                        fontSize: 11,
                        color: active ? theme.accent : "#A89F94",
                        fontWeight: active ? 700 : 400,
                      }}
                    >
                      {theme.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          style={{ padding: "20px 28px", borderTop: "1px solid " + T.border }}
        >
          <div
            style={{
              background: "rgba(0,212,170,0.06)",
              border: "1px solid rgba(0,212,170,0.2)",
              borderRadius: 10,
              padding: "11px 14px",
              marginBottom: 14,
              fontSize: 12,
              color: T.teal,
              lineHeight: 1.6,
            }}
          >
            ✉️ <strong>Email notifications</strong> are handled automatically by
            the backend. Configure SMTP credentials in your{" "}
            <code style={{ fontFamily: T.fontMono, fontSize: 11 }}>.env</code>{" "}
            file.
          </div>
          <Btn onClick={save} style={{ width: "100%" }}>
            Save Settings
          </Btn>
        </div>
      </div>
    </>
  );
}

// --- Top Bar (gear + bell + avatar) -------------------------------------------
function TopBar({
  user,
  unread,
  onNavigate,
  onLogout,
  onOpenSettings,
  state,
  dispatch,
  pushNotif,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    function handle(e) {
      if (profileRef.current && !profileRef.current.contains(e.target))
        setProfileOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const iconBtn = (content, onClick, highlight, title) => (
    <div
      onClick={onClick}
      title={title}
      style={{
        width: 38,
        height: 38,
        borderRadius: 10,
        background: highlight ? T.tealBg : "transparent",
        border: "1px solid " + (highlight ? T.teal : T.border),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        transition: "all 0.15s",
        position: "relative",
        color: highlight ? T.teal : T.boneDim,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = T.teal;
        e.currentTarget.style.color = T.teal;
        e.currentTarget.style.background = T.tealBg;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = highlight ? T.teal : T.border;
        e.currentTarget.style.color = highlight ? T.teal : T.boneDim;
        e.currentTarget.style.background = highlight ? T.tealBg : "transparent";
      }}
    >
      {content}
    </div>
  );

  return (
    <>
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        dispatch={dispatch}
        pushNotif={pushNotif}
      />

      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          zIndex: 300,
          padding: "14px 24px",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        {iconBtn(
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>,
          () => setSettingsOpen(true),
          settingsOpen,
          "Settings",
        )}

        <div style={{ position: "relative" }}>
          {iconBtn(
            <>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unread > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    background: T.red,
                    color: "#fff",
                    borderRadius: 10,
                    padding: "1px 5px",
                    fontSize: 10,
                    fontWeight: 700,
                    lineHeight: 1.4,
                  }}
                >
                  {unread}
                </span>
              )}
            </>,
            () => onNavigate("notifications"),
            false,
            "Notifications",
          )}
        </div>

        <div ref={profileRef} style={{ position: "relative" }}>
          <div
            onClick={() => setProfileOpen((o) => !o)}
            title={user.name}
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              background: profileOpen ? T.teal : T.tealBg,
              border: "2px solid " + (profileOpen ? T.teal : T.border),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.18s",
              fontFamily: T.fontHead,
              fontSize: 14,
              fontWeight: 700,
              color: profileOpen ? T.bg : T.teal,
              userSelect: "none",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = T.teal;
            }}
            onMouseLeave={(e) => {
              if (!profileOpen) e.currentTarget.style.borderColor = T.border;
            }}
          >
            {initials}
          </div>

          {profileOpen && (
            <div
              style={{
                position: "absolute",
                top: 48,
                right: 0,
                zIndex: 9000,
                background: T.card,
                border: "1px solid " + T.border,
                borderRadius: 14,
                boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
                minWidth: 230,
                overflow: "hidden",
                animation: "dropIn 0.18s ease",
              }}
            >
              <div
                style={{
                  padding: "18px 18px 14px",
                  borderBottom: "1px solid " + T.border,
                }}
              >
                <div
                  style={{
                    width: 50,
                    height: 50,
                    borderRadius: "50%",
                    background: T.tealBg,
                    border: "2px solid " + T.teal,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: T.fontHead,
                    fontSize: 18,
                    fontWeight: 700,
                    color: T.teal,
                    marginBottom: 12,
                  }}
                >
                  {initials}
                </div>
                <div
                  style={{
                    fontFamily: T.fontHead,
                    fontSize: 16,
                    color: T.bone,
                    fontWeight: 600,
                  }}
                >
                  {user.name}
                </div>
                <div
                  style={{
                    fontFamily: T.fontMono,
                    fontSize: 11,
                    color: T.boneDim,
                    marginTop: 4,
                  }}
                >
                  {user.email}
                </div>
              </div>

              <div style={{ padding: "8px 0" }}>
                <div
                  onClick={() => {
                    onNavigate("profile");
                    setProfileOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "11px 18px",
                    cursor: "pointer",
                    transition: "background 0.12s",
                    fontFamily: T.fontBody,
                    fontSize: 13,
                    color: T.bone,
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = T.tealBg)
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      background: T.tealBg,
                      border: "1px solid " + T.teal + "50",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={T.teal}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  View Profile
                </div>

                <div
                  onClick={() => {
                    setSettingsOpen(true);
                    setProfileOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "11px 18px",
                    cursor: "pointer",
                    transition: "background 0.12s",
                    fontFamily: T.fontBody,
                    fontSize: 13,
                    color: T.bone,
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = T.tealBg)
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      background: T.tealBg,
                      border: "1px solid " + T.teal + "50",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={T.teal}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </div>
                  Settings
                </div>

                <div
                  style={{ height: 1, background: T.border, margin: "6px 0" }}
                />

                <div
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "11px 18px",
                    cursor: "pointer",
                    transition: "background 0.12s",
                    fontFamily: T.fontBody,
                    fontSize: 13,
                    color: T.red,
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = T.redBg)
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      background: T.redBg,
                      border: "1px solid " + T.redDim,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={T.red}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                  </div>
                  Logout
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// --- AUTH SCREENS -------------------------------------------------------------
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [err, setErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  function validatePassword(p) {
    if (p.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(p))
      return "Password must contain at least one uppercase letter.";
    if (!/[0-9]/.test(p)) return "Password must contain at least one number.";
    if (!/[^A-Za-z0-9]/.test(p))
      return "Password must contain at least one symbol.";
    return null;
  }

  function getStrength(p) {
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    if (p.length >= 12) score++;
    return score;
  }

  const strength = getStrength(password);
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"];
  const strengthColors = [
    T.boneVeryDim,
    T.red,
    T.amber,
    T.amber,
    T.teal,
    T.green,
  ];
  const strengthLabel = strengthLabels[strength] || "";
  const strengthColor = strengthColors[strength] || T.boneVeryDim;

  function submit() {
    setErr("");
    if (!email.match(/^[^@]+@[^@]+\.[^@]+$/)) {
      setErr("Enter a valid email address.");
      return;
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      setErr(pwErr);
      return;
    }
    const users = loadUsers();
    if (mode === "signup") {
      if (!name.trim()) {
        setErr("Enter your full name.");
        return;
      }
      if (password !== confirm) {
        setErr("Passwords do not match.");
        return;
      }
      if (users.find((u) => u.email === email)) {
        setErr("An account with this email already exists.");
        return;
      }
      const newUser = { email, password, name: name.trim() };
      saveUsers([...users, newUser]);
      saveUserData(email, emptyData());
      setSuccessMsg("Account created! You can now log in with " + email);
      setMode("login");
      setPassword("");
      setConfirm("");
      setName("");
      // Send welcome email
      const { subject: wSub, body: wBody } = buildWelcomeEmail(name.trim());
      sendEmail({ to: email, toName: name.trim(), subject: wSub, body: wBody });
    } else {
      const u = users.find((u) => u.email === email && u.password === password);
      if (!u) {
        setErr("Incorrect email or password.");
        return;
      }
      const data = loadUserData(email) || emptyData();
      onLogin(u, data);
    }
  }

  const EyeBtn = ({ show, onToggle }) => (
    <div
      onClick={onToggle}
      style={{
        position: "absolute",
        right: 12,
        top: "50%",
        transform: "translateY(-50%)",
        cursor: "pointer",
        color: T.boneDim,
        display: "flex",
        alignItems: "center",
        transition: "color 0.15s",
        zIndex: 1,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.color = T.teal)}
      onMouseLeave={(e) => (e.currentTarget.style.color = T.boneDim)}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {show ? (
          <>
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </>
        ) : (
          <>
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </>
        )}
      </svg>
    </div>
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: T.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: T.fontBody,
        backgroundImage:
          "radial-gradient(ellipse at 20% 50%, rgba(0,212,170,0.04) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(0,212,170,0.03) 0%, transparent 50%)",
      }}
    >
      <div
        style={{
          width: 440,
          background: T.card,
          border: "1px solid " + T.border,
          borderRadius: 20,
          padding: "44px 40px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 34,
              color: T.teal,
              fontWeight: 700,
              letterSpacing: -1,
            }}
          >
            SmartPlan
          </div>
          <div style={{ fontSize: 13, color: T.boneDim, marginTop: 6 }}>
            AI-powered academic productivity
          </div>
        </div>

        {successMsg && (
          <div
            style={{
              background: "rgba(74,214,109,0.08)",
              border: "1px solid rgba(74,214,109,0.4)",
              borderRadius: 10,
              padding: "12px 16px",
              marginBottom: 20,
              fontSize: 13,
              color: T.green,
              lineHeight: 1.5,
            }}
          >
            {successMsg}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {mode === "signup" && (
            <div>
              <FieldLabel>Full Name</FieldLabel>
              <Input
                value={name}
                onChange={setName}
                placeholder="Your full name"
              />
            </div>
          )}

          <div>
            <FieldLabel>Email</FieldLabel>
            <Input
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              type="email"
            />
          </div>

          <div>
            <FieldLabel>Password</FieldLabel>
            <div style={{ position: "relative" }}>
              <Input
                value={password}
                onChange={setPassword}
                placeholder={
                  mode === "signup"
                    ? "Min 8 chars, uppercase, number, symbol"
                    : "Enter password"
                }
                type={showPwd ? "text" : "password"}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && mode === "login") submit();
                }}
                style={{ paddingRight: 44 }}
              />
              <EyeBtn show={showPwd} onToggle={() => setShowPwd((v) => !v)} />
            </div>
            {mode === "signup" && password.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ display: "flex", gap: 3, marginBottom: 5 }}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: 3,
                        borderRadius: 2,
                        background: strength >= i ? strengthColor : T.border,
                        transition: "background 0.3s",
                      }}
                    />
                  ))}
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      color: strengthColor,
                      fontWeight: 600,
                    }}
                  >
                    {strengthLabel}
                  </div>
                  <div style={{ fontSize: 10, color: T.boneVeryDim }}>
                    {!/[A-Z]/.test(password) ? "needs uppercase  " : ""}
                    {!/[0-9]/.test(password) ? "needs number  " : ""}
                    {!/[^A-Za-z0-9]/.test(password) ? "needs symbol" : ""}
                  </div>
                </div>
              </div>
            )}
          </div>

          {mode === "signup" && (
            <div>
              <FieldLabel>Confirm Password</FieldLabel>
              <div style={{ position: "relative" }}>
                <Input
                  value={confirm}
                  onChange={setConfirm}
                  placeholder="Re-enter your password"
                  type={showConfirm ? "text" : "password"}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submit();
                  }}
                  style={{ paddingRight: 44 }}
                />
                <EyeBtn
                  show={showConfirm}
                  onToggle={() => setShowConfirm((v) => !v)}
                />
              </div>
              {confirm.length > 0 && confirm !== password && (
                <div style={{ fontSize: 11, color: T.red, marginTop: 5 }}>
                  Passwords do not match
                </div>
              )}
              {confirm.length > 0 && confirm === password && (
                <div style={{ fontSize: 11, color: T.green, marginTop: 5 }}>
                  Passwords match
                </div>
              )}
            </div>
          )}

          {err && (
            <div
              style={{
                color: T.red,
                fontSize: 12,
                fontWeight: 500,
                background: T.redBg,
                border: "1px solid " + T.redDim,
                borderRadius: 8,
                padding: "8px 12px",
              }}
            >
              {err}
            </div>
          )}

          <Btn
            onClick={submit}
            style={{ marginTop: 4, width: "100%", padding: "12px 18px" }}
          >
            {mode === "login" ? "Login" : "Create Account"}
          </Btn>
        </div>

        <div
          style={{
            textAlign: "center",
            marginTop: 24,
            paddingTop: 24,
            borderTop: "1px solid " + T.border,
          }}
        >
          {mode === "login" ? (
            <div style={{ fontSize: 13, color: T.boneDim }}>
              No account?{" "}
              <span
                onClick={() => {
                  setMode("signup");
                  setErr("");
                  setSuccessMsg("");
                }}
                style={{
                  color: T.teal,
                  cursor: "pointer",
                  fontWeight: 600,
                  textDecoration: "underline",
                }}
              >
                Create account
              </span>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: T.boneDim }}>
              Already have an account?{" "}
              <span
                onClick={() => {
                  setMode("login");
                  setErr("");
                  setSuccessMsg("");
                }}
                style={{
                  color: T.teal,
                  cursor: "pointer",
                  fontWeight: 600,
                  textDecoration: "underline",
                }}
              >
                Login
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Beep Sound via Web Audio API --------------------------------------------

function Dashboard({ setPage }) {
  const { state, user } = useContext(AppCtx);
  const firstName = user.name.split(" ")[0];
  const {
    tasks,
    sessions,
    subjects,
    attendance,
    aiLog,
    aiRecs,
    timetable,
    settings,
  } = state;

  const completed = tasks.filter((t) => t.status === "completed").length;
  const pending = tasks.filter((t) => t.status === "pending").length;
  const missed = tasks.filter((t) => t.status === "missed").length;
  const totalStudyMin = sessions.reduce((s, x) => s + (x.duration || 0), 0);
  const studyHours = (totalStudyMin / 60).toFixed(1);

  const avgAtt = subjects.length
    ? subjects.reduce((s, sub) => {
        const rec = attendance[sub.id];
        const pct = rec && rec.total > 0 ? (rec.attended / rec.total) * 100 : 0;
        return s + pct;
      }, 0) / subjects.length
    : 0;

  const total = tasks.length || 1;
  const taskScore = (completed / total) * 60;
  const hoursScore = clamp(
    (totalStudyMin / 60 / (settings.preferredHours * 7)) * 20,
    0,
    20,
  );
  const attScore = (avgAtt / 100) * 20;
  const score = Math.round(taskScore + hoursScore + attScore);

  const criticalTasks = tasks
    .filter((t) => t.priority === "Critical" && t.status === "pending")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 3);

  const todaySlots = timetable.slice(0, 8);

  const subjectDist = subjects.map((sub) => ({
    name: sub.name.length > 10 ? sub.name.slice(0, 10) + "..." : sub.name,
    value: tasks.filter((t) => t.subject === sub.name).length,
  }));

  // Build last-7-days activity data
  const weeklyActivity = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().split("T")[0];
    const dayLabel = d.toLocaleDateString([], { weekday: "short" });
    const done = tasks.filter(
      (t) => t.status === "completed" && t.deadline === key,
    ).length;
    const missedDay = tasks.filter(
      (t) => t.status === "missed" && t.deadline === key,
    ).length;
    return { day: dayLabel, done, missed: missedDay };
  });

  // Last 14 days heatmap data
  const last14Days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const key = d.toISOString().split("T")[0];
    const min = sessions
      .filter((s) => new Date(s.ts).toISOString().split("T")[0] === key)
      .reduce((a, s) => a + s.duration, 0);
    return { label: key, min };
  });

  // Study streak calculation
  let studyStreak = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    const hadSession = sessions.some(
      (s) => new Date(s.ts).toISOString().split("T")[0] === key,
    );
    if (hadSession) studyStreak++;
    else break;
  }

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1
          style={{
            fontFamily: T.fontHead,
            fontSize: 36,
            color: T.bone,
            margin: 0,
            fontWeight: 400,
            fontStyle: "italic",
          }}
        >
          {greetTime()}, <span style={{ color: T.teal }}>{firstName}</span>
        </h1>
        <div
          style={{
            fontFamily: T.fontMono,
            fontSize: 11,
            color: T.boneVeryDim,
            marginTop: 6,
          }}
        >
          {new Date().toLocaleDateString([], {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          gap: 14,
          marginBottom: 24,
          flexWrap: "wrap",
          alignItems: "stretch",
        }}
      >
        <KpiCard
          label="Productivity Score"
          value={score}
          color={score >= 70 ? T.teal : score >= 40 ? T.amber : T.red}
          sub="out of 100"
        />
        <KpiCard
          label="Study Hours"
          value={studyHours}
          color={T.blue}
          sub="total logged"
        />
        <KpiCard
          label="Completed"
          value={completed}
          color={T.green}
          sub="tasks done"
        />
        <KpiCard
          label="Pending"
          value={pending}
          color={T.amber}
          sub="tasks left"
        />
        <KpiCard
          label="Missed"
          value={missed}
          color={T.red}
          sub="tasks missed"
        />
        <div
          onClick={() => setPage("pomodoro")}
          style={{
            background:
              "linear-gradient(135deg, " +
              T.tealBg +
              ", rgba(155,127,255,0.08))",
            border: "1px solid " + T.teal + "50",
            borderRadius: 14,
            padding: "16px 20px",
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: 6,
            minWidth: 140,
            flex: "0 0 auto",
            transition: "all 0.18s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = T.teal;
            e.currentTarget.style.background = T.tealBgHover;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = T.teal + "50";
            e.currentTarget.style.background =
              "linear-gradient(135deg, " +
              T.tealBg +
              ", rgba(155,127,255,0.08))";
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke={T.teal}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 13,
              color: T.teal,
              fontWeight: 700,
            }}
          >
            Start Focus
          </div>
          <div style={{ fontSize: 10, color: T.boneDim }}>Pomodoro session</div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 20,
        }}
      >
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 16,
                color: T.bone,
                fontWeight: 600,
              }}
            >
              Today's Timetable
            </div>
            <span
              onClick={() => setPage("timetable")}
              style={{ fontSize: 12, color: T.teal, cursor: "pointer" }}
            >
              View all
            </span>
          </div>
          {todaySlots.length === 0 ? (
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No plan generated. Go to Timetable to create one.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {todaySlots.map((slot, i) => {
                const isBreak = slot.type === "break";
                return (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: 12,
                      alignItems: "center",
                      opacity: isBreak ? 0.5 : 1,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: T.fontMono,
                        fontSize: 11,
                        color: T.boneDim,
                        width: 50,
                        flexShrink: 0,
                      }}
                    >
                      {slot.time}
                    </div>
                    <div
                      style={{
                        flex: 1,
                        background: isBreak
                          ? T.border
                          : typeColor(slot.type) + "20",
                        border:
                          "1px solid " +
                          (isBreak ? T.boneVeryDim : typeColor(slot.type)),
                        borderRadius: 6,
                        padding: "5px 10px",
                        fontStyle: isBreak ? "italic" : "normal",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 12,
                          color: isBreak ? T.boneDim : T.bone,
                        }}
                      >
                        {slot.task}
                      </div>
                      {slot.subject && (
                        <div style={{ fontSize: 11, color: T.boneDim }}>
                          {slot.subject}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            Critical Tasks
          </div>
          {criticalTasks.length === 0 ? (
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No critical tasks pending. Good job!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {criticalTasks.map((t) => (
                <div
                  key={t.id}
                  style={{
                    background: T.redBg,
                    border: "1px solid " + T.redDim,
                    borderRadius: 8,
                    padding: "10px 14px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{ fontSize: 13, color: T.bone, fontWeight: 600 }}
                    >
                      {t.title}
                    </div>
                    <div
                      style={{
                        fontFamily: T.fontMono,
                        fontSize: 11,
                        color: T.red,
                      }}
                    >
                      Due {fmtDate(t.deadline)}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: T.boneDim, marginTop: 4 }}>
                    {t.subject} - {t.type}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 20,
        }}
      >
        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            Subject Task Distribution
          </div>
          {subjectDist.length === 0 ? (
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No subjects added yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={subjectDist}
                layout="vertical"
                margin={{ top: 0, right: 10, left: 0, bottom: 0 }}
              >
                <XAxis type="number" tick={{ fill: T.boneDim, fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: T.boneDim, fontSize: 11 }}
                  width={80}
                />
                <Tooltip
                  contentStyle={{
                    background: T.card,
                    border: "1px solid " + T.border,
                    borderRadius: 8,
                  }}
                  labelStyle={{ color: T.bone }}
                  itemStyle={{ color: T.teal }}
                />
                <Bar dataKey="value" fill={T.teal} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 4,
            }}
          >
            Weekly Activity
          </div>
          <div style={{ fontSize: 11, color: T.boneDim, marginBottom: 14 }}>
            Tasks completed vs missed over last 7 days
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart
              data={weeklyActivity}
              margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gradDone" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={T.teal} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={T.teal} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradMiss" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={T.red} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={T.red} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke={T.border}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="day"
                tick={{ fill: T.boneDim, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: T.boneDim, fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: T.card,
                  border: "1px solid " + T.border,
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelStyle={{ color: T.bone }}
                itemStyle={{ color: T.teal }}
              />
              <Area
                type="monotone"
                dataKey="done"
                name="Completed"
                stroke={T.teal}
                strokeWidth={2}
                fill="url(#gradDone)"
                dot={{ fill: T.teal, r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Area
                type="monotone"
                dataKey="missed"
                name="Missed"
                stroke={T.red}
                strokeWidth={2}
                fill="url(#gradMiss)"
                dot={{ fill: T.red, r: 3 }}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
          <div
            style={{
              display: "flex",
              gap: 20,
              marginTop: 10,
              justifyContent: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div
                style={{
                  width: 10,
                  height: 3,
                  borderRadius: 2,
                  background: T.teal,
                }}
              />
              <span style={{ fontSize: 11, color: T.boneDim }}>Completed</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div
                style={{
                  width: 10,
                  height: 3,
                  borderRadius: 2,
                  background: T.red,
                }}
              />
              <span style={{ fontSize: 11, color: T.boneDim }}>Missed</span>
            </div>
          </div>
        </Card>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 20,
        }}
      >
        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 4,
            }}
          >
            Study Streak
          </div>
          <div style={{ fontSize: 11, color: T.boneDim, marginBottom: 16 }}>
            Consecutive days with focus sessions
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontFamily: T.fontHead,
                  fontSize: 52,
                  color: T.teal,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {studyStreak}
              </div>
              <div style={{ fontSize: 12, color: T.boneDim, marginTop: 4 }}>
                day streak
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: T.bone, marginBottom: 8 }}>
                Last 14 days activity
              </div>
              <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                {last14Days.map((d, i) => (
                  <div
                    key={i}
                    title={d.label + ": " + d.min + "min"}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 4,
                      background:
                        d.min > 60
                          ? T.teal
                          : d.min > 0
                            ? T.tealDim + "80"
                            : T.border,
                      transition: "transform 0.1s",
                      cursor: "default",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = "scale(1.2)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = "scale(1)")
                    }
                  />
                ))}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      background: T.teal,
                    }}
                  />
                  <span style={{ fontSize: 10, color: T.boneDim }}>
                    60+ min
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      background: T.tealDim + "80",
                    }}
                  />
                  <span style={{ fontSize: 10, color: T.boneDim }}>Active</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      background: T.border,
                    }}
                  />
                  <span style={{ fontSize: 10, color: T.boneDim }}>
                    No data
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 4,
            }}
          >
            AI Activity Log
          </div>
          <div style={{ fontSize: 11, color: T.boneDim, marginBottom: 12 }}>
            Recent AI operations
          </div>
          {aiLog.length === 0 ? (
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No AI activity yet.
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                maxHeight: 180,
                overflowY: "auto",
              }}
            >
              {aiLog.slice(0, 10).map((entry, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: 10,
                    alignItems: "flex-start",
                    padding: "5px 0",
                    borderBottom: "1px solid " + T.border,
                  }}
                >
                  <div
                    style={{
                      fontFamily: T.fontMono,
                      fontSize: 10,
                      color: T.boneVeryDim,
                      flexShrink: 0,
                      width: 52,
                    }}
                  >
                    {fmt(entry.ts)}
                  </div>
                  <div style={{ fontSize: 11, color: T.boneDim }}>
                    {entry.action}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

// --- SUBJECTS -----------------------------------------------------------------
function Subjects() {
  const { state, dispatch, pushNotif } = useContext(AppCtx);
  const { subjects, tasks } = state;
  const [name, setName] = useState("");
  const [credits, setCredits] = useState("");
  const [req, setReq] = useState("75");
  const [diff, setDiff] = useState("Medium");
  const [err, setErr] = useState("");

  function add() {
    setErr("");
    if (!name.trim()) {
      setErr("Subject name is required.");
      return;
    }
    if (
      subjects.find((s) => s.name.toLowerCase() === name.trim().toLowerCase())
    ) {
      setErr("Subject already exists.");
      return;
    }
    const sub = {
      id: uid(),
      name: name.trim(),
      credits: Number(credits) || 3,
      req: Number(req) || 75,
      difficulty: diff,
    };
    dispatch({ type: "ADD_SUBJECT", payload: sub });
    pushNotif({ type: "info", msg: "Subject '" + sub.name + "' added." });
    setName("");
    setCredits("");
    setReq("75");
  }

  function del(id) {
    dispatch({ type: "DEL_SUBJECT", payload: id });
    pushNotif({ type: "warn", msg: "Subject removed." });
  }

  return (
    <div>
      <SectionHead
        title="Subjects"
        sub="Manage your courses and track progress"
      />
      <div
        style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 20 }}
      >
        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            Add Subject
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <FieldLabel>Name</FieldLabel>
              <Input
                value={name}
                onChange={setName}
                placeholder="e.g. Data Structures"
              />
            </div>
            <div>
              <FieldLabel>Credits</FieldLabel>
              <Input
                value={credits}
                onChange={setCredits}
                placeholder="3"
                type="number"
              />
            </div>
            <div>
              <FieldLabel>Attendance Requirement (%)</FieldLabel>
              <Input
                value={req}
                onChange={setReq}
                placeholder="75"
                type="number"
              />
            </div>
            <div>
              <FieldLabel>Difficulty</FieldLabel>
              <Select value={diff} onChange={setDiff}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </Select>
            </div>
            {err && <div style={{ color: T.red, fontSize: 12 }}>{err}</div>}
            <Btn onClick={add}>Add Subject</Btn>
          </div>
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {subjects.length === 0 ? (
            <Card>
              <div style={{ color: T.boneDim, fontSize: 13 }}>
                No subjects yet. Add your first course.
              </div>
            </Card>
          ) : (
            subjects.map((sub) => {
              const subTasks = tasks.filter((t) => t.subject === sub.name);
              const done = subTasks.filter(
                (t) => t.status === "completed",
              ).length;
              const pct = subTasks.length
                ? Math.round((done / subTasks.length) * 100)
                : 0;
              const diffColor =
                { Easy: T.green, Medium: T.amber, Hard: T.red }[
                  sub.difficulty
                ] || T.boneDim;
              return (
                <Card key={sub.id}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: T.fontHead,
                          fontSize: 18,
                          color: T.bone,
                          fontWeight: 600,
                        }}
                      >
                        {sub.name}
                      </div>
                      <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
                        <span
                          style={{
                            fontFamily: T.fontMono,
                            fontSize: 11,
                            color: T.boneDim,
                          }}
                        >
                          {sub.credits} cr
                        </span>
                        <span
                          style={{
                            fontFamily: T.fontMono,
                            fontSize: 11,
                            color: T.boneDim,
                          }}
                        >
                          Req: {sub.req}%
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            color: diffColor,
                            fontWeight: 600,
                          }}
                        >
                          {sub.difficulty}
                        </span>
                      </div>
                    </div>
                    <Btn onClick={() => del(sub.id)} variant="danger" small>
                      Remove
                    </Btn>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontSize: 12, color: T.boneDim }}>
                        Task Completion
                      </span>
                      <span
                        style={{
                          fontFamily: T.fontMono,
                          fontSize: 12,
                          color: T.teal,
                        }}
                      >
                        {done}/{subTasks.length}
                      </span>
                    </div>
                    <ProgressBar pct={pct} />
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// --- TASKS --------------------------------------------------------------------
function Tasks() {
  const { state, dispatch, pushNotif } = useContext(AppCtx);
  const { tasks, subjects } = state;
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [type, setType] = useState("study");
  const [duration, setDuration] = useState("30");
  const [difficulty, setDifficulty] = useState("Medium");
  const [energy, setEnergy] = useState("Medium");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("deadline");
  const [showForm, setShowForm] = useState(false);

  // Auto-detect overdue
  useEffect(() => {
    const tod = today();
    tasks.forEach((t) => {
      if (t.status === "pending" && t.deadline && t.deadline < tod) {
        dispatch({
          type: "UPDATE_TASK",
          payload: { id: t.id, status: "missed" },
        });
        pushNotif({
          type: "warn",
          msg: "Task '" + t.title + "' marked as missed (overdue).",
        });
      }
    });
  }, []);

  function add() {
    setErr("");
    if (!title.trim()) {
      setErr("Title is required.");
      return;
    }
    if (!deadline) {
      setErr("Deadline is required.");
      return;
    }
    const task = {
      id: uid(),
      title: title.trim(),
      subject,
      deadline,
      priority,
      type,
      duration: Number(duration) || 30,
      difficulty,
      energy,
      notes,
      status: "pending",
      rescheduled: false,
      rescheduleReason: "",
      createdAt: Date.now(),
      subtasks: [],
    };
    dispatch({ type: "ADD_TASK", payload: task });
    pushNotif({ type: "info", msg: "Task '" + task.title + "' added." });
    setTitle("");
    setDeadline("");
    setNotes("");
    setEnergy("Medium");
    setShowForm(false);
  }

  let visible = tasks.filter((t) => filter === "all" || t.status === filter);
  visible = [...visible].sort((a, b) => {
    if (sortBy === "priority")
      return priorityOrder(a.priority) - priorityOrder(b.priority);
    return new Date(a.deadline) - new Date(b.deadline);
  });

  return (
    <div>
      <SectionHead
        title="Tasks"
        sub={tasks.length + " total tasks"}
        action={
          <div style={{ display: "flex", gap: 10 }}>
            <Select
              value={filter}
              onChange={setFilter}
              style={{ width: "auto" }}
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="missed">Missed</option>
            </Select>
            <Select
              value={sortBy}
              onChange={setSortBy}
              style={{ width: "auto" }}
            >
              <option value="deadline">Sort: Deadline</option>
              <option value="priority">Sort: Priority</option>
            </Select>
            <Btn onClick={() => setShowForm(!showForm)}>
              {showForm ? "Cancel" : "+ Add Task"}
            </Btn>
          </div>
        }
      />

      {showForm && (
        <Card style={{ marginBottom: 20 }}>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            New Task
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 14,
            }}
          >
            <div>
              <FieldLabel>Title</FieldLabel>
              <Input
                value={title}
                onChange={setTitle}
                placeholder="Task title"
              />
            </div>
            <div>
              <FieldLabel>Subject</FieldLabel>
              <Select value={subject} onChange={setSubject}>
                <option value="">-- None --</option>
                {subjects.map((s) => (
                  <option key={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel>Deadline</FieldLabel>
              <Input value={deadline} onChange={setDeadline} type="date" />
            </div>
            <div>
              <FieldLabel>Priority</FieldLabel>
              <Select value={priority} onChange={setPriority}>
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </Select>
            </div>
            <div>
              <FieldLabel>Type</FieldLabel>
              <Select value={type} onChange={setType}>
                <option>study</option>
                <option>assignment</option>
                <option>exam prep</option>
                <option>project</option>
                <option>revision</option>
                <option>lab</option>
              </Select>
            </div>
            <div>
              <FieldLabel>Duration (min)</FieldLabel>
              <Input
                value={duration}
                onChange={setDuration}
                type="number"
                placeholder="30"
              />
            </div>
            <div>
              <FieldLabel>Difficulty</FieldLabel>
              <Select value={difficulty} onChange={setDifficulty}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </Select>
            </div>
            <div>
              <FieldLabel>Energy Level</FieldLabel>
              <Select value={energy} onChange={setEnergy}>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </Select>
            </div>
            <div style={{ gridColumn: "span 2" }}>
              <FieldLabel>Notes</FieldLabel>
              <Input
                value={notes}
                onChange={setNotes}
                placeholder="Optional notes"
              />
            </div>
          </div>
          {err && (
            <div style={{ color: T.red, fontSize: 12, marginTop: 10 }}>
              {err}
            </div>
          )}
          <div style={{ marginTop: 16 }}>
            <Btn onClick={add}>Add Task</Btn>
          </div>
        </Card>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {visible.length === 0 ? (
          <Card>
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No tasks in this filter.
            </div>
          </Card>
        ) : (
          visible.map((t) => {
            const pColor = priorityColor(t.priority);
            const tColor = typeColor(t.type);
            const isMissed = t.status === "missed";
            const isDone = t.status === "completed";
            return (
              <Card key={t.id} style={{ borderLeft: "3px solid " + pColor }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                        flexWrap: "wrap",
                        marginBottom: 6,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: T.fontHead,
                          fontSize: 16,
                          color: isDone ? T.boneDim : T.bone,
                          textDecoration: isDone ? "line-through" : "none",
                        }}
                      >
                        {t.title}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: pColor,
                          background: pColor + "20",
                          padding: "2px 8px",
                          borderRadius: 4,
                          fontWeight: 600,
                        }}
                      >
                        {t.priority}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: tColor,
                          background: tColor + "20",
                          padding: "2px 8px",
                          borderRadius: 4,
                        }}
                      >
                        {t.type}
                      </span>
                      {t.rescheduled && (
                        <span
                          style={{
                            fontSize: 11,
                            color: T.amber,
                            background: T.amberBg,
                            padding: "2px 8px",
                            borderRadius: 4,
                          }}
                        >
                          Rescheduled
                        </span>
                      )}
                      {isMissed && (
                        <span
                          style={{
                            fontSize: 11,
                            color: T.red,
                            background: T.redBg,
                            padding: "2px 8px",
                            borderRadius: 4,
                          }}
                        >
                          Missed
                        </span>
                      )}
                      {isDone && (
                        <span
                          style={{
                            fontSize: 11,
                            color: T.green,
                            background: "rgba(74,214,109,0.1)",
                            padding: "2px 8px",
                            borderRadius: 4,
                          }}
                        >
                          Done
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 14,
                        flexWrap: "wrap",
                        alignItems: "center",
                      }}
                    >
                      {t.subject && (
                        <span style={{ fontSize: 12, color: T.boneDim }}>
                          {t.subject}
                        </span>
                      )}
                      <span
                        style={{
                          fontFamily: T.fontMono,
                          fontSize: 11,
                          color: T.boneDim,
                        }}
                      >
                        Due: {fmtDate(t.deadline)}
                      </span>
                      <span
                        style={{
                          fontFamily: T.fontMono,
                          fontSize: 11,
                          color: T.boneDim,
                        }}
                      >
                        {t.duration}min
                      </span>
                      {t.createdAt && (
                        <span
                          style={{
                            fontFamily: T.fontMono,
                            fontSize: 10,
                            color: T.boneVeryDim,
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <svg
                            width="10"
                            height="10"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                          >
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          Created{" "}
                          {new Date(t.createdAt).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          at{" "}
                          {new Date(t.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    {t.rescheduleReason && (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 12,
                          color: T.amber,
                          fontStyle: "italic",
                        }}
                      >
                        AI: {t.rescheduleReason}
                      </div>
                    )}
                    {t.notes && (
                      <div
                        style={{
                          marginTop: 4,
                          fontSize: 12,
                          color: T.boneVeryDim,
                        }}
                      >
                        {t.notes}
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexShrink: 0,
                      marginLeft: 16,
                    }}
                  >
                    {t.status === "pending" && (
                      <>
                        <Btn
                          small
                          onClick={() => {
                            dispatch({
                              type: "UPDATE_TASK",
                              payload: { id: t.id, status: "completed" },
                            });
                            pushNotif({ type: "info", msg: "Task completed!" });
                          }}
                        >
                          Complete
                        </Btn>
                        <Btn
                          small
                          variant="danger"
                          onClick={() => {
                            dispatch({
                              type: "UPDATE_TASK",
                              payload: { id: t.id, status: "missed" },
                            });
                            pushNotif({
                              type: "warn",
                              msg: "Task marked missed.",
                            });
                          }}
                        >
                          Miss
                        </Btn>
                      </>
                    )}
                    {t.status !== "pending" && (
                      <Btn
                        small
                        variant="ghost"
                        onClick={() =>
                          dispatch({
                            type: "UPDATE_TASK",
                            payload: {
                              id: t.id,
                              status: "pending",
                              rescheduled: false,
                              rescheduleReason: "",
                            },
                          })
                        }
                      >
                        Restore
                      </Btn>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

// --- ATTENDANCE ---------------------------------------------------------------
function Attendance() {
  const { state, dispatch, pushNotif } = useContext(AppCtx);
  const { subjects, attendance, settings } = state;

  // Helper: check if string is valid MongoDB ObjectId (24 hex chars)
  function isValidMongoId(id) {
    return /^[0-9a-f]{24}$/i.test(String(id));
  }

  function mark(subId, type) {
    const subIdStr = String(subId);
    
    // Validate that this is a real MongoDB ID, not a temporary frontend ID
    if (!isValidMongoId(subIdStr)) {
      pushNotif({ 
        type: "error", 
        msg: "Subject not yet synced to database. Please refresh the page and try again." 
      });
      console.warn(`[Attendance] Invalid subject ID: ${subIdStr} - not a valid MongoDB ObjectId`);
      return;
    }

    dispatch({ type: "MARK_ATTENDANCE", payload: { subId: subIdStr, type } });
    if (type === "absent") {
      const sub = subjects.find((s) => String(s.id) === String(subId));
      if (sub && settings.notifyAttendance)
        pushNotif({ type: "warn", msg: "Marked absent in " + sub.name });
    }
  }

  const chartData = subjects.map((sub) => {
    const rec = attendance[sub.id] || { attended: 0, total: 0 };
    const pct =
      rec.total > 0 ? Math.round((rec.attended / rec.total) * 100) : 0;
    return {
      name: sub.name.length > 12 ? sub.name.slice(0, 12) + "..." : sub.name,
      pct,
    };
  });

  const safe = subjects.filter((sub) => {
    const rec = attendance[sub.id] || { attended: 0, total: 0 };
    const pct = rec.total > 0 ? (rec.attended / rec.total) * 100 : 0;
    return pct >= sub.req;
  });
  const atRisk = subjects.filter((sub) => {
    const rec = attendance[sub.id] || { attended: 0, total: 0 };
    const pct = rec.total > 0 ? (rec.attended / rec.total) * 100 : 0;
    return rec.total > 0 && pct < sub.req;
  });

  const avgPct = subjects.length
    ? Math.round(
        subjects.reduce((s, sub) => {
          const rec = attendance[sub.id] || { attended: 0, total: 0 };
          return s + (rec.total > 0 ? (rec.attended / rec.total) * 100 : 0);
        }, 0) / subjects.length,
      )
    : 0;

  return (
    <div>
      <SectionHead title="Attendance" sub="Track your class attendance" />

      {atRisk.length > 0 && (
        <div
          style={{
            background: T.redBg,
            border: "1px solid " + T.redDim,
            borderRadius: 10,
            padding: "14px 18px",
            marginBottom: 20,
          }}
        >
          <div
            style={{
              color: T.red,
              fontWeight: 600,
              fontSize: 13,
              marginBottom: 4,
            }}
          >
            At-Risk Subjects
          </div>
          <div style={{ fontSize: 13, color: T.bone }}>
            {atRisk.map((s) => s.name).join(", ")} - attendance below required
            threshold
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 14, marginBottom: 24 }}>
        <KpiCard
          label="Average Attendance"
          value={avgPct + "%"}
          color={avgPct >= 75 ? T.teal : T.red}
        />
        <KpiCard label="Subjects Safe" value={safe.length} color={T.green} />
        <KpiCard label="Subjects At Risk" value={atRisk.length} color={T.red} />
      </div>

      {subjects.length > 0 && (
        <Card style={{ marginBottom: 24 }}>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            Attendance Overview
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ left: 0, right: 20 }}
            >
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fill: T.boneDim, fontSize: 11 }}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: T.boneDim, fontSize: 11 }}
                width={90}
              />
              <Tooltip
                contentStyle={{
                  background: T.card,
                  border: "1px solid " + T.border,
                  borderRadius: 8,
                }}
                labelStyle={{ color: T.bone }}
                formatter={(v) => [v + "%", "Attendance"]}
              />
              <Bar dataKey="pct" radius={[0, 4, 4, 0]}>
                {chartData.map((d, i) => (
                  <Cell key={i} fill={d.pct >= 75 ? T.teal : T.red} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {subjects.length === 0 ? (
          <Card>
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No subjects added. Add subjects first.
            </div>
          </Card>
        ) : (
          subjects.map((sub) => {
            const rec = attendance[sub.id] || { attended: 0, total: 0 };
            const pct =
              rec.total > 0 ? Math.round((rec.attended / rec.total) * 100) : 0;
            const isSafe = pct >= sub.req;
            const needed =
              !isSafe && rec.total > 0
                ? Math.ceil(
                    ((sub.req / 100) * (rec.total + 10) - rec.attended) /
                      (1 - sub.req / 100),
                  )
                : 0;
            return (
              <Card
                key={sub.id}
                style={{ borderLeft: "3px solid " + (isSafe ? T.teal : T.red) }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontFamily: T.fontHead,
                        fontSize: 17,
                        color: T.bone,
                        fontWeight: 600,
                        marginBottom: 8,
                      }}
                    >
                      {sub.name}
                    </div>
                    <div style={{ display: "flex", gap: 20, marginBottom: 10 }}>
                      <span
                        style={{
                          fontFamily: T.fontMono,
                          fontSize: 12,
                          color: T.boneDim,
                        }}
                      >
                        {rec.attended}/{rec.total} classes
                      </span>
                      <span
                        style={{
                          fontFamily: T.fontMono,
                          fontSize: 14,
                          color: isSafe ? T.teal : T.red,
                          fontWeight: 700,
                        }}
                      >
                        {pct}%
                      </span>
                      <span style={{ fontSize: 11, color: T.boneDim }}>
                        Required: {sub.req}%
                      </span>
                    </div>
                    <ProgressBar
                      pct={pct}
                      color={isSafe ? T.teal : T.red}
                      height={8}
                    />
                    {!isSafe && rec.total > 0 && (
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 12,
                          color: T.amber,
                          lineHeight: 1.6,
                        }}
                      >
                        Attend more classes to reach {sub.req}% (currently {pct}
                        %)
                        {(() => {
                          const needed = Math.ceil(
                            (sub.req / 100) * (rec.total + 20) - rec.attended,
                          );
                          const classesNeeded = Math.max(
                            0,
                            Math.ceil(
                              (sub.req * rec.total - 100 * rec.attended) /
                                (100 - sub.req),
                            ),
                          );
                          return classesNeeded > 0 ? (
                            <span
                              style={{
                                display: "block",
                                color: T.red,
                                fontWeight: 600,
                                marginTop: 3,
                              }}
                            >
                              Must attend next {classesNeeded} class
                              {classesNeeded > 1 ? "es" : ""} to reach {sub.req}
                              %
                            </span>
                          ) : null;
                        })()}
                      </div>
                    )}
                    {isSafe && rec.total > 0 && pct >= 90 && (
                      <div
                        style={{ marginTop: 6, fontSize: 11, color: T.green }}
                      >
                        Excellent attendance! You can miss up to{" "}
                        {Math.floor(
                          (rec.attended - (sub.req / 100) * (rec.total + 4)) /
                            1,
                        )}{" "}
                        more class(es).
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 10, marginLeft: 20 }}>
                    <Btn onClick={() => mark(sub.id, "present")}>Present</Btn>
                    <Btn
                      variant="danger"
                      onClick={() => mark(sub.id, "absent")}
                    >
                      Absent
                    </Btn>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

// --- TIMETABLE ----------------------------------------------------------------
// Ensure a 10-min break after every task (not optional)
function ensureBreaksAfterTasks(slots) {
  if (!Array.isArray(slots) || slots.length === 0) return slots;

  const result = [];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    result.push(slot);

    // If this is not a break and not the last slot, check if next slot is a break
    const isCurrentBreak = slot.isBreak || slot.type === "break";
    const isLastSlot = i === slots.length - 1;

    if (!isCurrentBreak && !isLastSlot) {
      const nextSlot = slots[i + 1];
      const isNextBreak =
        nextSlot && (nextSlot.isBreak || nextSlot.type === "break");

      // If next slot is NOT a break, insert a break after current task
      if (!isNextBreak) {
        const breakEnd = slot.end || slot.time;
        result.push({
          time: breakEnd,
          end: breakEnd, // Will be recalculated in fixOverlaps
          task: "Break",
          subject: "",
          type: "break",
          priority: "Low",
          duration: 10,
          isBreak: true,
        });
      }
    }
  }
  return result;
}

// Fix overlapping time slots from AI output
function fixOverlaps(slots) {
  function toMins(t) {
    if (!t) return 0;
    const [h, m] = t.split(":").map(Number);
    return h * 60 + (m || 0);
  }
  function toTime(m) {
    const h = Math.floor(m / 60) % 24;
    const mn = m % 60;
    return String(h).padStart(2, "0") + ":" + String(mn).padStart(2, "0");
  }
  let cursor = 0;
  return slots.map((slot, i) => {
    const isBreak = slot.isBreak || slot.type === "break";
    const slotStart = toMins(slot.time);
    const dur = slot.duration || (isBreak ? 10 : 25);
    const start = Math.max(slotStart, cursor);
    const end = start + dur;
    // Don't add padding after breaks
    cursor = isBreak ? end : end + 1;
    return {
      ...slot,
      time: toTime(start),
      end: toTime(end),
      duration: dur,
      isBreak,
    };
  });
}

function Timetable() {
  const { state, dispatch, pushNotif, logAI } = useContext(AppCtx);
  const { tasks, subjects, settings, timetable } = state;
  const [loading, setLoading] = useState(false);

  async function generate() {
    const pending = tasks.filter((t) => t.status === "pending");
    if (pending.length === 0) {
      pushNotif({ type: "warn", msg: "No pending tasks to plan." });
      return;
    }
    setLoading(true);
    pushNotif({ type: "info", msg: "Generating today's plan..." });
    try {
      const startHour =
        settings.preferredTime === "afternoon"
          ? 13
          : settings.preferredTime === "evening"
            ? 17
            : 8;

      // Sort tasks by urgency: deadline proximity + priority level
      const today_str = new Date().toISOString().split("T")[0];
      const priorityMap = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      const sortedTasks = [...pending].sort((a, b) => {
        // 1. Tasks with sooner deadlines come first
        const deadlineDiff =
          new Date(a.deadline || "2099-12-31") -
          new Date(b.deadline || "2099-12-31");
        if (deadlineDiff !== 0) return deadlineDiff;
        // 2. If same deadline, higher priority comes first
        const priorityDiff =
          (priorityMap[b.priority] || 0) - (priorityMap[a.priority] || 0);
        if (priorityDiff !== 0) return priorityDiff;
        // 3. If same priority, tasks with more energy requirement first (focus on hard things first)
        const energyMap = { High: 3, Medium: 2, Low: 1 };
        return (energyMap[b.energy] || 2) - (energyMap[a.energy] || 2);
      });

      const prompt = JSON.stringify({
        tasks: sortedTasks.slice(0, 10).map((t) => ({
          id: t.id,
          title: t.title,
          subject: t.subject,
          priority: t.priority,
          type: t.type,
          duration: Math.max(15, Math.min(120, t.duration || 45)),
          deadline: t.deadline,
          energy: t.energy || "Medium",
        })),
        preferences: {
          startHour,
          targetHours: settings.preferredHours || 4,
          preferredTime: settings.preferredTime,
          goal: settings.studyGoal,
        },
      });

      const systemPrompt = `You are a strict academic scheduler. Generate an optimal study timetable.

CRITICAL RULES:
1. NEVER overlap time slots. Each slot must start exactly when the previous ends.
2. INSERT 10-MIN BREAK AFTER EVERY SINGLE TASK/SUBJECT (not optional, always required).
3. Priority ordering (STRICT):
   - Critical priority tasks FIRST (regardless of deadline)
   - Then High priority
   - Then Medium priority
   - Then Low priority
   - Within same priority: sort by deadline (nearest first)
4. Task scheduling factors:
   - Place HIGH ENERGY tasks early when student is fresh
   - Place LOW ENERGY tasks later
   - Respect task deadlines (don't schedule far-deadline tasks before urgent ones)
5. Break format (EXACT): {"isBreak": true, "task": "Break", "duration": 10, "time": "HH:MM", "end": "HH:MM", "type": "break"}
6. Task format: {"time": "HH:MM", "end": "HH:MM", "task": "title", "subject": "subject", "type": "type", "priority": "priority", "duration": minutes, "isBreak": false}
7. Times in 24-hour format (HH:MM)
8. MANDATORY: Break after EVERY task. No exceptions.
9. Return ONLY valid JSON array. No markdown, no explanation.`;

      const raw = await callClaude(
        [
          {
            role: "user",
            content: "Create a prioritized study schedule:\n" + prompt,
          },
        ],
        systemPrompt,
      );

      // Robust JSON parsing with cleaning
      let clean = raw.replace(/```json|```/g, "").trim();
      // Remove newlines inside quoted strings
      clean = clean.replace(/"\s*\n\s*"/g, '" "');
      clean = clean.replace(/": "([^"]*)\n([^"]*)"/g, '": "$1 $2"');

      let slots;
      try {
        // Try direct parse first
        slots = JSON.parse(clean);
      } catch (e1) {
        try {
          // Try extracting JSON array
          const match = clean.match(/\[[\s\S]*\]/);
          slots = JSON.parse(match ? match[0] : clean);
        } catch (e2) {
          // Fallback: create minimal schedule from pending tasks
          slots = pending
            .slice(0, 5)
            .map((t, i) => [
              {
                time: String(8 + Math.floor(i * 0.8)).padStart(2, "0") + ":00",
                end:
                  String(8 + Math.floor(i * 0.8) + 0.5).padStart(2, "0") +
                  ":30",
                task: t.title,
                subject: t.subject,
                priority: t.priority,
                duration: t.duration || 30,
                isBreak: false,
              },
              {
                time:
                  String(8 + Math.floor(i * 0.8) + 0.5).padStart(2, "0") +
                  ":30",
                end:
                  String(8 + Math.floor(i * 0.8) + 1).padStart(2, "0") + ":00",
                task: "Break",
                duration: 10,
                isBreak: true,
                type: "break",
              },
            ])
            .flat();
        }
      }

      // Map task IDs back to task titles from tasks array
      const taskIdMap = {};
      tasks.forEach((t) => {
        taskIdMap[t.id] = t.title;
      });
      slots = slots.map((slot) => {
        if (!slot.isBreak && slot.task) {
          // If task is an object, extract title; if it's an ID, map to title; otherwise use as-is
          if (typeof slot.task === "object" && slot.task.title) {
            return { ...slot, task: slot.task.title };
          } else if (taskIdMap[slot.task]) {
            return { ...slot, task: taskIdMap[slot.task] };
          }
        }
        return slot;
      });

      // Ensure all task properties are strings (not objects)
      slots = slots.map((slot) => ({
        ...slot,
        task: String(slot.task || "Task"),
        subject: String(slot.subject || ""),
        priority: String(slot.priority || "Medium"),
      }));

      // Client-side verification: ensure break after each task
      slots = ensureBreaksAfterTasks(slots);
      slots = fixOverlaps(slots);

      dispatch({ type: "SET_TIMETABLE", payload: slots });
      logAI(
        "Generated today's timetable with " +
          slots.filter((s) => !s.isBreak).length +
          " study blocks + breaks",
      );
      pushNotif({
        type: "info",
        msg:
          "Timetable generated! " +
          slots.filter((s) => !s.isBreak).length +
          " study blocks with 10-min breaks.",
      });
    } catch (e) {
      pushNotif({
        type: "error",
        msg: "Failed to generate timetable: " + e.message,
      });
    }
    setLoading(false);
  }

  async function reschedule() {
    const missed = tasks.filter((t) => t.status === "missed");
    if (missed.length === 0) {
      pushNotif({ type: "warn", msg: "No missed tasks to reschedule." });
      return;
    }
    setLoading(true);
    pushNotif({ type: "info", msg: "Rescheduling missed tasks..." });
    try {
      const raw = await callClaude([
        {
          role: "user",
          content:
            "Reschedule these missed academic tasks: " +
            JSON.stringify(
              missed.map((t) => ({
                id: t.id,
                title: t.title,
                deadline: t.deadline,
                priority: t.priority,
                type: t.type,
              })),
            ) +
            ". Today is " +
            today() +
            ". Return JSON array: [{id, newDeadline, newPriority, suggestedTime, reason}]. Only JSON, no markdown.",
        },
      ]);
      const clean = raw.replace(/```json|```/g, "").trim();
      const match = clean.match(/\[[\s\S]*?\]/);
      const updates = JSON.parse(match ? match[0] : clean);
      updates.forEach((u) => {
        dispatch({
          type: "UPDATE_TASK",
          payload: {
            id: u.id,
            status: "pending",
            deadline: u.newDeadline,
            priority: u.newPriority,
            rescheduled: true,
            rescheduleReason: u.reason,
          },
        });
      });
      logAI("Rescheduled " + updates.length + " missed tasks");
      pushNotif({
        type: "info",
        msg: "Rescheduled " + updates.length + " tasks.",
      });
    } catch (e) {
      pushNotif({ type: "error", msg: "Failed to reschedule: " + e.message });
    }
    setLoading(false);
  }

  const missedCount = tasks.filter((t) => t.status === "missed").length;

  return (
    <div>
      <SectionHead
        title="Timetable"
        sub="AI-generated daily study plan"
        action={
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="ghost" onClick={reschedule} disabled={loading}>
              {loading ? "..." : "Reschedule Missed (" + missedCount + ")"}
            </Btn>
            <Btn onClick={generate} disabled={loading}>
              {loading ? "Generating..." : "Generate Today's Plan"}
            </Btn>
          </div>
        }
      />

      {timetable.length === 0 ? (
        <Card>
          <div
            style={{
              textAlign: "center",
              padding: 40,
              color: T.boneDim,
              fontSize: 14,
            }}
          >
            No timetable generated yet. Click "Generate Today's Plan" to create
            your schedule.
          </div>
        </Card>
      ) : (
        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 20,
            }}
          >
            Today's Schedule -{" "}
            {new Date().toLocaleDateString([], {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {timetable.map((slot, i) => {
              const isBreak = slot.isBreak || slot.type === "break";
              const color = isBreak ? T.boneVeryDim : typeColor(slot.type);
              return (
                <div
                  key={i}
                  style={{ display: "flex", gap: 16, alignItems: "stretch" }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      width: 70,
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: T.fontMono,
                        fontSize: 12,
                        color: T.teal,
                      }}
                    >
                      {slot.time}
                    </div>
                    <div
                      style={{
                        flex: 1,
                        width: 2,
                        background: T.border,
                        margin: "4px 0",
                      }}
                    />
                    {slot.end && (
                      <div
                        style={{
                          fontFamily: T.fontMono,
                          fontSize: 11,
                          color: T.boneDim,
                        }}
                      >
                        {slot.end}
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      flex: 1,
                      background: isBreak ? T.surface : color + "15",
                      border:
                        "1px solid " + (isBreak ? T.border : color + "60"),
                      borderRadius: 10,
                      padding: "12px 16px",
                      opacity: isBreak ? 0.6 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 14,
                            color: isBreak ? T.boneDim : T.bone,
                            fontStyle: isBreak ? "italic" : "normal",
                            fontWeight: isBreak ? 400 : 600,
                          }}
                        >
                          {slot.task}
                        </div>
                        {slot.subject && (
                          <div
                            style={{
                              fontSize: 12,
                              color: T.boneDim,
                              marginTop: 3,
                            }}
                          >
                            {slot.subject}
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                        {slot.priority && !isBreak && (
                          <span
                            style={{
                              fontSize: 11,
                              color: priorityColor(slot.priority),
                              background: priorityColor(slot.priority) + "20",
                              padding: "2px 8px",
                              borderRadius: 4,
                            }}
                          >
                            {slot.priority}
                          </span>
                        )}
                        {slot.duration && (
                          <span
                            style={{
                              fontFamily: T.fontMono,
                              fontSize: 11,
                              color: T.boneDim,
                            }}
                          >
                            {slot.duration}min
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

// --- CALENDAR -----------------------------------------------------------------
function Calendar() {
  const { state } = useContext(AppCtx);
  const { tasks } = state;
  const [curDate, setCurDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  const year = curDate.getFullYear();
  const month = curDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const tasksByDay = {};
  tasks.forEach((t) => {
    if (t.deadline) {
      const key = t.deadline;
      if (!tasksByDay[key]) tasksByDay[key] = [];
      tasksByDay[key].push(t);
    }
  });

  const prevMonth = () => setCurDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurDate(new Date(year, month + 1, 1));

  const dayKey = selectedDay
    ? year +
      "-" +
      String(month + 1).padStart(2, "0") +
      "-" +
      String(selectedDay).padStart(2, "0")
    : null;
  const selectedTasks = dayKey ? tasksByDay[dayKey] || [] : [];

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const upcomingDeadlines = tasks
    .filter((t) => t.status === "pending" && t.deadline >= today())
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 10);

  return (
    <div>
      <SectionHead
        title="Calendar"
        sub="Visualize deadlines and upcoming tasks"
      />
      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20 }}
      >
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <Btn variant="ghost" small onClick={prevMonth}>
              Prev
            </Btn>
            <div
              style={{ fontFamily: T.fontHead, fontSize: 20, color: T.bone }}
            >
              {months[month]} {year}
            </div>
            <Btn variant="ghost" small onClick={nextMonth}>
              Next
            </Btn>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 2,
              marginBottom: 8,
            }}
          >
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                style={{
                  textAlign: "center",
                  fontFamily: T.fontBody,
                  fontSize: 11,
                  color: T.boneDim,
                  fontWeight: 600,
                  padding: "6px 0",
                }}
              >
                {d}
              </div>
            ))}
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 2,
            }}
          >
            {Array(firstDay)
              .fill(null)
              .map((_, i) => (
                <div key={"e" + i} />
              ))}
            {Array(daysInMonth)
              .fill(null)
              .map((_, i) => {
                const day = i + 1;
                const key =
                  year +
                  "-" +
                  String(month + 1).padStart(2, "0") +
                  "-" +
                  String(day).padStart(2, "0");
                const dayTasks = tasksByDay[key] || [];
                const isToday = key === today();
                const isSel = selectedDay === day;
                return (
                  <div
                    key={day}
                    onClick={() =>
                      setSelectedDay(day === selectedDay ? null : day)
                    }
                    style={{
                      minHeight: 60,
                      background: isSel
                        ? T.tealBg
                        : isToday
                          ? T.surfaceHover
                          : "transparent",
                      border:
                        "1px solid " +
                        (isSel ? T.teal : isToday ? T.tealDim : T.border),
                      borderRadius: 8,
                      padding: "6px 8px",
                      cursor: "pointer",
                      transition: "all 0.1s",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 13,
                        color: isToday ? T.teal : T.bone,
                        fontWeight: isToday ? 700 : 400,
                        marginBottom: 4,
                      }}
                    >
                      {day}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                      {dayTasks.slice(0, 4).map((t, di) => (
                        <div
                          key={di}
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: priorityColor(t.priority),
                          }}
                          title={t.title}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>

          {selectedDay && (
            <div
              style={{
                marginTop: 20,
                borderTop: "1px solid " + T.border,
                paddingTop: 20,
              }}
            >
              <div
                style={{
                  fontFamily: T.fontHead,
                  fontSize: 16,
                  color: T.bone,
                  marginBottom: 12,
                }}
              >
                {months[month]} {selectedDay}, {year}
              </div>
              {selectedTasks.length === 0 ? (
                <div style={{ color: T.boneDim, fontSize: 13 }}>
                  No tasks due this day.
                </div>
              ) : (
                selectedTasks.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      padding: "8px 0",
                      borderBottom: "1px solid " + T.border,
                    }}
                  >
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: priorityColor(t.priority),
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: T.bone }}>
                        {t.title}
                      </div>
                      {t.subject && (
                        <div style={{ fontSize: 11, color: T.boneDim }}>
                          {t.subject}
                        </div>
                      )}
                    </div>
                    <span
                      style={{ fontSize: 11, color: priorityColor(t.priority) }}
                    >
                      {t.priority}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Card>
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 16,
                color: T.bone,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              Upcoming Deadlines
            </div>
            {upcomingDeadlines.length === 0 ? (
              <div style={{ color: T.boneDim, fontSize: 13 }}>
                No upcoming deadlines.
              </div>
            ) : (
              upcomingDeadlines.map((t) => (
                <div
                  key={t.id}
                  style={{
                    padding: "8px 0",
                    borderBottom: "1px solid " + T.border,
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, color: T.bone }}>{t.title}</div>
                    {t.subject && (
                      <div style={{ fontSize: 11, color: T.boneDim }}>
                        {t.subject}
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      fontFamily: T.fontMono,
                      fontSize: 11,
                      color: priorityColor(t.priority),
                      flexShrink: 0,
                      marginLeft: 8,
                    }}
                  >
                    {fmtDate(t.deadline)}
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

// --- POMODORO -----------------------------------------------------------------
function Pomodoro() {
  const { state, dispatch, pushNotif } = useContext(AppCtx);
  const { subjects, sessions } = state;
  const [mode, setMode] = useState("focus");
  const [running, setRunning] = useState(false);
  const [cycles, setCycles] = useState(0);
  const [selSubject, setSelSubject] = useState("");
  const [editingMins, setEditingMins] = useState(false);
  const [focusMins, setFocusMins] = useState(25);
  const [focusInput, setFocusInput] = useState("25");
  const [ambientSound, setAmbientSound] = useState("none");
  const [focusMode, setFocusMode] = useState(false);
  const intervalRef = useRef(null);
  const ambientRef = useRef(null);
  const ambientCtxRef = useRef(null);

  const modeSeconds = { focus: focusMins * 60, short: 5 * 60, long: 15 * 60 };
  const modeLabels = {
    focus: "Focus",
    short: "Short Break",
    long: "Long Break",
  };
  const [seconds, setSeconds] = useState(focusMins * 60);

  useEffect(() => {
    setSeconds(modeSeconds[mode]);
    setRunning(false);
    clearInterval(intervalRef.current);
  }, [mode, focusMins]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            handleComplete();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  function handleComplete() {
    if (mode === "focus") {
      const newCycles = cycles + 1;
      setCycles(newCycles);
      const sess = {
        id: uid(),
        subject: selSubject,
        duration: focusMins,
        ts: Date.now(),
      };
      dispatch({ type: "ADD_SESSION", payload: sess });
      pushNotif({
        type: "info",
        msg: "Focus session complete! +" + focusMins + " min logged.",
      });
      playBeep("focus");
      if (newCycles % 4 === 0) setMode("long");
      else setMode("short");
    } else {
      playBeep("break");
      setMode("focus");
    }
  }

  function reset() {
    setRunning(false);
    clearInterval(intervalRef.current);
    setSeconds(modeSeconds[mode]);
  }

  function applyFocusMins() {
    const v = parseInt(focusInput, 10);
    if (!isNaN(v) && v >= 1 && v <= 120) {
      setFocusMins(v);
    }
    setEditingMins(false);
  }

  // Ambient sound engine using Web Audio API
  function startAmbient(type) {
    stopAmbient();
    if (type === "none") return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      ambientCtxRef.current = ctx;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.18, ctx.currentTime);
      masterGain.connect(ctx.destination);
      ambientRef.current = masterGain;

      if (type === "rain") {
        // White noise filtered to rain
        const bufSize = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
        const src2 = ctx.createBufferSource();
        src2.buffer = buf;
        src2.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 800;
        src2.connect(filter);
        filter.connect(masterGain);
        src2.start();
      } else if (type === "whitenoise") {
        const bufSize = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
        const src2 = ctx.createBufferSource();
        src2.buffer = buf;
        src2.loop = true;
        src2.connect(masterGain);
        src2.start();
      } else if (type === "cafe") {
        // Low hum with occasional noise bursts
        for (let i = 0; i < 4; i++) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 60 + i * 40 + Math.random() * 20;
          g.gain.value = 0.04;
          osc.connect(g);
          g.connect(masterGain);
          osc.start();
        }
      } else if (type === "library") {
        // Very subtle pink noise (near silence)
        const bufSize = ctx.sampleRate;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0,
          b1 = 0,
          b2 = 0,
          b3 = 0,
          b4 = 0,
          b5 = 0,
          b6 = 0;
        for (let i = 0; i < bufSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
        }
        const src2 = ctx.createBufferSource();
        src2.buffer = buf;
        src2.loop = true;
        src2.connect(masterGain);
        src2.start();
        masterGain.gain.value = 0.08;
      }
    } catch (e) {
      /* AudioContext unavailable */
    }
  }

  function stopAmbient() {
    try {
      ambientCtxRef.current && ambientCtxRef.current.close();
    } catch {}
    ambientCtxRef.current = null;
    ambientRef.current = null;
  }

  useEffect(() => {
    if (running && ambientSound !== "none") startAmbient(ambientSound);
    else stopAmbient();
    return stopAmbient;
  }, [running, ambientSound]);

  const totalSec = modeSeconds[mode];
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  const pct = totalSec > 0 ? 1 - seconds / totalSec : 0;
  const r = 90;
  const circ = 2 * Math.PI * r;
  const dash = circ * (1 - pct);
  const modeColor =
    mode === "focus" ? T.teal : mode === "short" ? T.green : T.purple;

  const todaySessions = sessions.filter(
    (s) => new Date(s.ts).toDateString() === new Date().toDateString(),
  );
  const todayMin = todaySessions.reduce((s, x) => s + x.duration, 0);

  return (
    <div>
      <SectionHead
        title="Pomodoro Timer"
        sub="Stay focused with timed study sessions"
      />
      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20 }}
      >
        <Card style={{ textAlign: "center" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 10,
              marginBottom: 24,
            }}
          >
            {Object.entries(modeLabels).map(([k, v]) => (
              <div
                key={k}
                onClick={() => {
                  if (!running) setMode(k);
                }}
                style={{
                  padding: "8px 18px",
                  borderRadius: 20,
                  cursor: running ? "not-allowed" : "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  background: mode === k ? modeColor : T.surface,
                  color: mode === k ? T.bg : T.boneDim,
                  border: "1px solid " + (mode === k ? modeColor : T.border),
                  transition: "all 0.15s",
                  opacity: running && mode !== k ? 0.5 : 1,
                }}
              >
                {v}
              </div>
            ))}
          </div>

          {mode === "focus" && (
            <div
              style={{
                marginBottom: 16,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 12, color: T.boneDim }}>
                Focus duration:
              </span>
              {editingMins ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={focusInput}
                    onChange={(e) => setFocusInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") applyFocusMins();
                      if (e.key === "Escape") setEditingMins(false);
                    }}
                    autoFocus
                    style={{
                      width: 56,
                      background: T.surface,
                      border: "1px solid " + T.teal,
                      borderRadius: 6,
                      padding: "4px 8px",
                      color: T.bone,
                      fontFamily: T.fontMono,
                      fontSize: 13,
                      outline: "none",
                    }}
                  />
                  <span style={{ fontSize: 12, color: T.boneDim }}>min</span>
                  <Btn small onClick={applyFocusMins}>
                    Set
                  </Btn>
                  <Btn
                    small
                    variant="ghost"
                    onClick={() => setEditingMins(false)}
                  >
                    Cancel
                  </Btn>
                </div>
              ) : (
                <div
                  onClick={() => {
                    if (!running) {
                      setFocusInput(String(focusMins));
                      setEditingMins(true);
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    cursor: running ? "not-allowed" : "pointer",
                    background: T.tealBg,
                    border: "1px solid " + T.teal + "60",
                    borderRadius: 6,
                    padding: "4px 10px",
                  }}
                >
                  <span
                    style={{
                      fontFamily: T.fontMono,
                      fontSize: 13,
                      color: T.teal,
                      fontWeight: 600,
                    }}
                  >
                    {focusMins} min
                  </span>
                  {!running && (
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={T.teal}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  )}
                </div>
              )}
            </div>
          )}

          <div
            style={{
              position: "relative",
              display: "inline-block",
              marginBottom: 24,
            }}
          >
            <svg width={220} height={220}>
              <circle
                cx={110}
                cy={110}
                r={r}
                fill="none"
                stroke={T.border}
                strokeWidth={10}
              />
              <circle
                cx={110}
                cy={110}
                r={r}
                fill="none"
                stroke={modeColor}
                strokeWidth={10}
                strokeDasharray={circ}
                strokeDashoffset={dash}
                strokeLinecap="round"
                transform="rotate(-90 110 110)"
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
              <circle cx={110} cy={110} r={r - 14} fill={T.surface + "99"} />
              <text
                x={110}
                y={103}
                textAnchor="middle"
                fontFamily={T.fontMono}
                fontSize={38}
                fill={T.bone}
                fontWeight={700}
              >
                {String(min).padStart(2, "0")}:{String(sec).padStart(2, "0")}
              </text>
              <text
                x={110}
                y={128}
                textAnchor="middle"
                fontFamily={T.fontBody}
                fontSize={13}
                fill={T.boneDim}
              >
                {modeLabels[mode]}
              </text>
            </svg>
          </div>

          <div style={{ marginBottom: 14 }}>
            <FieldLabel>Subject (optional)</FieldLabel>
            <Select
              value={selSubject}
              onChange={setSelSubject}
              style={{ maxWidth: 260, margin: "0 auto" }}
            >
              <option value="">-- None --</option>
              {subjects.map((s) => (
                <option key={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>

          <div style={{ marginBottom: 14 }}>
            <FieldLabel>Ambient Sound</FieldLabel>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 6,
                flexWrap: "wrap",
              }}
            >
              {[
                ["none", "Off"],
                ["rain", "Rain"],
                ["whitenoise", "White"],
                ["cafe", "Cafe"],
                ["library", "Library"],
              ].map(([val, lab]) => (
                <div
                  key={val}
                  onClick={() => setAmbientSound(val)}
                  style={{
                    padding: "5px 12px",
                    borderRadius: 16,
                    cursor: "pointer",
                    fontSize: 11,
                    fontWeight: 600,
                    background: ambientSound === val ? T.purple : T.surface,
                    color: ambientSound === val ? "#fff" : T.boneDim,
                    border:
                      "1px solid " +
                      (ambientSound === val ? T.purple : T.border),
                    transition: "all 0.15s",
                  }}
                >
                  {lab}
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              marginBottom: 18,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <div
              onClick={() => setFocusMode((f) => !f)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "7px 18px",
                borderRadius: 20,
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 600,
                background: focusMode ? T.amber + "22" : T.surface,
                color: focusMode ? T.amber : T.boneDim,
                border: "1px solid " + (focusMode ? T.amber : T.border),
                transition: "all 0.2s",
              }}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4l3 3" />
              </svg>
              {focusMode ? "Focus Mode ON" : "Enable Focus Mode"}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: 14 }}>
            <Btn onClick={() => setRunning((rv) => !rv)}>
              {running ? "Pause" : "Start"}
            </Btn>
            <Btn variant="ghost" onClick={reset}>
              Reset
            </Btn>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 32,
              marginTop: 24,
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontFamily: T.fontMono,
                  fontSize: 26,
                  color: modeColor,
                  fontWeight: 700,
                }}
              >
                {cycles}
              </div>
              <div style={{ fontSize: 11, color: T.boneDim, marginTop: 2 }}>
                Cycles Today
              </div>
            </div>
            <div style={{ width: 1, background: T.border }} />
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontFamily: T.fontMono,
                  fontSize: 26,
                  color: modeColor,
                  fontWeight: 700,
                }}
              >
                {todayMin}
              </div>
              <div style={{ fontSize: 11, color: T.boneDim, marginTop: 2 }}>
                Min Focused
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            Session Log
          </div>
          {sessions.length === 0 ? (
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No sessions logged yet. Start a focus session!
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                maxHeight: 440,
                overflowY: "auto",
              }}
            >
              {[...sessions].reverse().map((s) => (
                <div
                  key={s.id}
                  style={{
                    padding: "10px 12px",
                    background: T.surface,
                    borderRadius: 8,
                    border: "1px solid " + T.border,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{ fontSize: 12, color: T.bone, fontWeight: 500 }}
                    >
                      {s.subject || "General Study"}
                    </div>
                    <div
                      style={{
                        fontFamily: T.fontMono,
                        fontSize: 12,
                        color: T.teal,
                        fontWeight: 600,
                      }}
                    >
                      {s.duration}min
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: T.fontMono,
                      fontSize: 11,
                      color: T.boneDim,
                      marginTop: 4,
                    }}
                  >
                    {fmt(s.ts)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {focusMode && running && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(8,12,16,0.97)",
            zIndex: 400,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            animation: "fadeIn 0.4s ease",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: T.fontMono,
                fontSize: 11,
                color: T.teal,
                letterSpacing: 4,
                textTransform: "uppercase",
                marginBottom: 24,
              }}
            >
              Focus Mode
            </div>
            <svg width={280} height={280}>
              <circle
                cx={140}
                cy={140}
                r={120}
                fill="none"
                stroke={T.border}
                strokeWidth={10}
              />
              <circle
                cx={140}
                cy={140}
                r={120}
                fill="none"
                stroke={
                  mode === "focus"
                    ? T.teal
                    : mode === "short"
                      ? T.green
                      : T.purple
                }
                strokeWidth={10}
                strokeDasharray={2 * Math.PI * 120}
                strokeDashoffset={
                  2 *
                  Math.PI *
                  120 *
                  (1 -
                    (1 -
                      (modeSeconds[mode] > 0
                        ? seconds / modeSeconds[mode]
                        : 0)))
                }
                strokeLinecap="round"
                transform="rotate(-90 140 140)"
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
              <text
                x={140}
                y={128}
                textAnchor="middle"
                fontFamily={T.fontMono}
                fontSize={52}
                fill={T.bone}
                fontWeight={700}
              >
                {String(Math.floor(seconds / 60)).padStart(2, "0")}:
                {String(seconds % 60).padStart(2, "0")}
              </text>
              <text
                x={140}
                y={160}
                textAnchor="middle"
                fontFamily={T.fontBody}
                fontSize={14}
                fill={T.boneDim}
              >
                {modeLabels[mode]}
              </text>
            </svg>
            {selSubject && (
              <div
                style={{
                  fontFamily: T.fontBody,
                  fontSize: 14,
                  color: T.boneDim,
                  marginTop: 10,
                }}
              >
                Studying: {selSubject}
              </div>
            )}
            <div
              style={{
                marginTop: 28,
                display: "flex",
                gap: 14,
                justifyContent: "center",
              }}
            >
              <Btn onClick={() => setRunning((rv) => !rv)}>
                {running ? "Pause" : "Resume"}
              </Btn>
              <Btn variant="ghost" onClick={() => setFocusMode(false)}>
                Exit Focus Mode
              </Btn>
            </div>
            <div style={{ marginTop: 16, fontSize: 11, color: T.boneVeryDim }}>
              Press Esc to exit focus mode
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- REPORT -------------------------------------------------------------------
function Report() {
  const { state, dispatch, pushNotif, logAI } = useContext(AppCtx);
  const { tasks, sessions, subjects, attendance, settings, report } = state;
  const [loading, setLoading] = useState(false);

  const completed = tasks.filter((t) => t.status === "completed").length;
  const missed = tasks.filter((t) => t.status === "missed").length;
  const pending = tasks.filter((t) => t.status === "pending").length;
  const total = tasks.length;
  const totalStudyMin = sessions.reduce((s, x) => s + x.duration, 0);
  const avgAtt = subjects.length
    ? subjects.reduce((s, sub) => {
        const rec = attendance[sub.id];
        return (
          s + (rec && rec.total > 0 ? (rec.attended / rec.total) * 100 : 0)
        );
      }, 0) / subjects.length
    : 0;

  const taskScore = (completed / (total || 1)) * 60;
  const hoursScore = clamp(
    (totalStudyMin / 60 / (settings.preferredHours * 7)) * 20,
    0,
    20,
  );
  const attScore = (avgAtt / 100) * 20;
  const score = Math.round(taskScore + hoursScore + attScore);

  const pieData = [
    { name: "Completed", value: Math.max(0, completed) },
    { name: "Pending", value: Math.max(0, pending) },
    { name: "Missed", value: Math.max(0, missed) },
  ].filter((d) => d.value > 0);
  const pieColors = [T.green, T.amber, T.red];

  async function generateReport() {
    setLoading(true);
    pushNotif({ type: "info", msg: "Generating weekly report..." });
    try {
      // Call backend endpoint which has improved AI context and prompting
      const rep = await api("POST", "/reports/generate");
      
      // Sanitize — ensure all fields are plain strings / arrays of strings
      function toStrArr(v) {
        if (Array.isArray(v)) return v.map(x => typeof x === "object" ? JSON.stringify(x) : String(x));
        if (typeof v === "object" && v !== null) return Object.entries(v).map(([k, val]) => k + ": " + val);
        return [];
      }

      const safeRep = {
        score: typeof rep.score === "number" ? rep.score : Number(rep.score) || 0,
        grade: typeof rep.grade === "string" ? rep.grade : String(rep.grade || ""),
        summary: typeof rep.summary === "string" ? rep.summary : (rep.summary ? JSON.stringify(rep.summary) : ""),
        strengths: toStrArr(rep.strengths || rep.highlights || []),
        improvements: toStrArr(rep.improvements || rep.areasToImprove || rep.weaknesses || []),
        nextWeekPlan: toStrArr(rep.nextWeekPlan || rep.next_week_plan || rep.plan || []),
        motivationalQuote: typeof rep.motivationalQuote === "string" ? rep.motivationalQuote : String(rep.motivationalQuote || ""),
      };

      dispatch({ type: "SET_REPORT", payload: safeRep });
      logAI(
        "Generated detailed weekly productivity report (score: " + safeRep.score + ")",
      );
      pushNotif({
        type: "info",
        msg: "Report generated! Check insights below.",
      });
    } catch (e) {
      pushNotif({
        type: "error",
        msg: "Report generation failed: " + e.message,
      });
    }
    setLoading(false);
  }

  // ── PDF Download ─────────────────────────────────────────────────────────────
  function downloadPDF() {
    if (!report) return;
    const grade2 =
      score >= 90
        ? "A+"
        : score >= 80
          ? "A"
          : score >= 70
            ? "B"
            : score >= 60
              ? "C"
              : "D";
    const lines = [
      "SmartPlan - Weekly Productivity Report",
      "Generated: " + new Date().toLocaleDateString(),
      "",
      "PRODUCTIVITY OVERVIEW",
      "Score: " + score + "/100  |  Grade: " + grade2,
      "Study Hours: " +
        (totalStudyMin / 60).toFixed(1) +
        "h  |  Avg Attendance: " +
        Math.round(avgAtt) +
        "%",
      "",
      "TASK SUMMARY",
      "Completed: " +
        completed +
        "  |  Pending: " +
        pending +
        "  |  Missed: " +
        missed +
        "  |  Total: " +
        total,
      "",
      "SUMMARY",
      report.summary || "N/A",
      "",
      "STRENGTHS",
      ...(report.strengths || []).map((s) => "• " + s),
      "",
      "AREAS TO IMPROVE",
      ...(report.improvements || []).map((s) => "• " + s),
      "",
      "NEXT WEEK PLAN",
      ...(report.nextWeekPlan || []).map((s) => "• " + s),
      "",
      report.motivationalQuote ? '"' + report.motivationalQuote + '"' : "",
    ];
    const content = lines.join("");
    // Build a minimal HTML-based PDF via print dialog
    const win = window.open("", "_blank");
    win.document
      .write(`<!DOCTYPE html><html><head><title>SmartPlan Report</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#222;max-width:700px;margin:0 auto}
      h1{color:#00a87a;border-bottom:2px solid #00a87a;padding-bottom:8px}
      h2{color:#333;font-size:15px;margin-top:22px;margin-bottom:6px;border-left:3px solid #00a87a;padding-left:8px}
      p,li{font-size:13px;line-height:1.7;color:#444}
      ul{padding-left:20px} .stat{display:inline-block;margin-right:24px;font-size:13px}
      .score{font-size:32px;font-weight:700;color:#00a87a} .quote{font-style:italic;color:#666;border-left:3px solid #ccc;padding-left:12px;margin-top:20px}
      @media print{body{padding:20px}}
    </style></head><body>
    <h1>SmartPlan — Weekly Productivity Report</h1>
    <p style="color:#888;font-size:12px">Generated: ${new Date().toLocaleDateString()}</p>
    <div><span class="score">${score}</span><span style="font-size:18px;color:#888">/100</span>
    &nbsp;&nbsp;<span style="font-size:18px;font-weight:700;color:${score >= 80 ? "#00a87a" : score >= 60 ? "#f5a623" : "#e53e3e"}">${grade2}</span></div>
    <p><span class="stat">📚 Study: ${(totalStudyMin / 60).toFixed(1)}h</span>
    <span class="stat">✅ Completed: ${completed}</span>
    <span class="stat">❌ Missed: ${missed}</span>
    <span class="stat">📊 Attendance: ${Math.round(avgAtt)}%</span></p>
    ${report.summary ? "<h2>Summary</h2><p>" + report.summary + "</p>" : ""}
    ${(report.strengths || []).length ? "<h2>Strengths</h2><ul>" + (report.strengths || []).map((s) => "<li>" + s + "</li>").join("") + "</ul>" : ""}
    ${(report.improvements || []).length ? "<h2>Areas to Improve</h2><ul>" + (report.improvements || []).map((s) => "<li>" + s + "</li>").join("") + "</ul>" : ""}
    ${(report.nextWeekPlan || []).length ? "<h2>Next Week Plan</h2><ul>" + (report.nextWeekPlan || []).map((s) => "<li>" + s + "</li>").join("") + "</ul>" : ""}
    ${report.motivationalQuote ? '<div class="quote">"' + report.motivationalQuote + '"</div>' : ""}
    </body></html>`);
    win.document.close();
    setTimeout(() => {
      win.print();
    }, 400);
  }

  // ── Excel Download ────────────────────────────────────────────────────────────
  function downloadExcel() {
    if (!report) return;
    const grade2 =
      score >= 90
        ? "A+"
        : score >= 80
          ? "A"
          : score >= 70
            ? "B"
            : score >= 60
              ? "C"
              : "D";
    const rows = [
      ["SmartPlan Weekly Report", "", "", ""],
      ["Generated", new Date().toLocaleDateString(), "", ""],
      ["", "", "", ""],
      ["METRIC", "VALUE", "", ""],
      ["Productivity Score", score, "", ""],
      ["Grade", grade2, "", ""],
      ["Study Hours", (totalStudyMin / 60).toFixed(1), "", ""],
      ["Average Attendance", Math.round(avgAtt) + "%", "", ""],
      ["Tasks Completed", completed, "", ""],
      ["Tasks Missed", missed, "", ""],
      ["Tasks Pending", pending, "", ""],
      ["Total Tasks", total, "", ""],
      ["", "", "", ""],
      ["SUMMARY", "", "", ""],
      [report.summary || "N/A", "", "", ""],
      ["", "", "", ""],
      ["STRENGTHS", "", "", ""],
      ...(report.strengths || []).map((s) => [s, "", "", ""]),
      ["", "", "", ""],
      ["AREAS TO IMPROVE", "", "", ""],
      ...(report.improvements || []).map((s) => [s, "", "", ""]),
      ["", "", "", ""],
      ["NEXT WEEK PLAN", "", "", ""],
      ...(report.nextWeekPlan || []).map((s) => [s, "", "", ""]),
    ];
    // Build CSV content
    const csv = rows
      .map((r) =>
        r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "SmartPlan_Report_" + new Date().toISOString().split("T")[0] + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const grade =
    score >= 90
      ? "A+"
      : score >= 80
        ? "A"
        : score >= 70
          ? "B"
          : score >= 60
            ? "C"
            : "D";
  const gradeColor =
    grade === "A+" || grade === "A"
      ? T.teal
      : grade === "B"
        ? T.green
        : grade === "C"
          ? T.amber
          : T.red;

  return (
    <div>
      <SectionHead
        title="Weekly Report"
        sub="Track your overall academic performance"
        action={
          <div style={{ display: "flex", gap: 8 }}>
            <Btn onClick={generateReport} disabled={loading}>
              {loading ? "Generating..." : "Generate AI Report"}
            </Btn>
            {report && (
              <>
                <Btn variant="ghost" onClick={downloadPDF} disabled={loading}>
                  ⬇ PDF
                </Btn>
                <Btn variant="ghost" onClick={downloadExcel} disabled={loading}>
                  ⬇ Excel
                </Btn>
              </>
            )}
          </div>
        }
      />

      <div style={{ display: "flex", gap: 14, marginBottom: 24 }}>
        <KpiCard
          label="Productivity Score"
          value={String(score)}
          color={gradeColor}
          sub="out of 100"
        />
        <KpiCard label="Grade" value={String(grade)} color={gradeColor} />
        <KpiCard
          label="Study Hours"
          value={String((totalStudyMin / 60).toFixed(1))}
          color={T.blue}
          sub="this week"
        />
        <KpiCard
          label="Avg Attendance"
          value={String(Math.round(avgAtt) + "%")}
          color={avgAtt >= 75 ? T.teal : T.red}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 20,
        }}
      >
        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            Task Status
          </div>
          {!pieData || pieData.length === 0 ? (
            <div
              style={{
                color: T.boneDim,
                fontSize: 13,
                textAlign: "center",
                padding: "40px 0",
              }}
            >
              No task data yet.
            </div>
          ) : (
            <div
              style={{
                width: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div style={{ width: "100%", height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData || []}
                      cx="50%"
                      cy="40%"
                      outerRadius={75}
                      dataKey="value"
                    >
                      {Array.isArray(pieData) &&
                        pieData.map((_, i) => (
                          <Cell key={i} fill={pieColors[i] || T.teal} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: T.card,
                        border: "1px solid " + T.border,
                        borderRadius: 8,
                      }}
                      formatter={(value, name, props) =>
                        props.payload.name + ": " + value
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 20,
                  flexWrap: "wrap",
                  justifyContent: "center",
                  paddingBottom: 8,
                }}
              >
                {Array.isArray(pieData) &&
                  pieData.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13,
                        color: T.boneDim,
                      }}
                    >
                      <div
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          background: pieColors[i] || T.teal,
                        }}
                      />
                      <span>
                        {item.name}: {item.value}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </Card>

        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            Attendance Health
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {Array.isArray(subjects) && subjects.length > 0 ? (
              subjects.map((sub) => {
                const rec = (attendance && attendance[sub.id]) || {
                  attended: 0,
                  total: 0,
                };
                const pct =
                  rec && rec.total > 0
                    ? Math.round((rec.attended / rec.total) * 100)
                    : 0;
                return (
                  <div key={sub.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ fontSize: 12, color: T.bone }}>
                        {String(sub.name) || "Unknown"}
                      </span>
                      <span
                        style={{
                          fontFamily: T.fontMono,
                          fontSize: 12,
                          color: pct >= sub.req ? T.teal : T.red,
                        }}
                      >
                        {String(pct)}%
                      </span>
                    </div>
                    <ProgressBar
                      pct={pct}
                      color={pct >= sub.req ? T.teal : T.red}
                    />
                  </div>
                );
              })
            ) : (
              <div style={{ color: T.boneDim, fontSize: 13 }}>
                No subjects yet.
              </div>
            )}
          </div>
        </Card>
      </div>

      {report && typeof report === "object" && (
        <>
          {report.motivationalQuote && (
            <div
              style={{
                background: T.tealBg,
                border: "1px solid " + T.teal,
                borderRadius: 14,
                padding: "20px 24px",
                marginBottom: 20,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: T.fontHead,
                  fontSize: 18,
                  color: T.teal,
                  fontStyle: "italic",
                }}
              >
                {String(report.motivationalQuote)}
              </div>
            </div>
          )}
          {report.summary && typeof report.summary === "string" && (
            <Card style={{ marginBottom: 20 }}>
              <div
                style={{
                  fontFamily: T.fontHead,
                  fontSize: 16,
                  color: T.bone,
                  fontWeight: 600,
                  marginBottom: 10,
                }}
              >
                Summary
              </div>
              <div style={{ fontSize: 14, color: T.boneDim, lineHeight: 1.7 }}>
                {report.summary}
              </div>
            </Card>
          )}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 20,
            }}
          >
            {[
              {
                title: "Strengths",
                items: Array.isArray(report.strengths) ? report.strengths : [],
                color: T.teal,
              },
              {
                title: "Areas to Improve",
                items: Array.isArray(report.improvements)
                  ? report.improvements
                  : [],
                color: T.amber,
              },
              {
                title: "Next Week Plan",
                items: Array.isArray(report.nextWeekPlan)
                  ? report.nextWeekPlan
                  : [],
                color: T.blue,
              },
            ].map((col) => (
              <Card key={col.title}>
                <div
                  style={{
                    fontSize: 14,
                    color: col.color,
                    fontWeight: 700,
                    marginBottom: 12,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}
                >
                  {col.title}
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 8 }}
                >
                  {col.items.length > 0 ? (
                    col.items.map((item, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          gap: 8,
                          alignItems: "flex-start",
                        }}
                      >
                        <span
                          style={{
                            color: col.color,
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          -
                        </span>
                        <span style={{ fontSize: 13, color: T.boneDim }}>
                          {String(item)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div
                      style={{
                        fontSize: 12,
                        color: T.boneDim,
                        fontStyle: "italic",
                      }}
                    >
                      No items yet
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// --- AI INSIGHTS --------------------------------------------------------------
function Insights() {
  const { state, dispatch, pushNotif, logAI } = useContext(AppCtx);
  const {
    tasks,
    subjects,
    attendance,
    sessions,
    aiRecs,
    chatHistory,
    settings,
  } = state;
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, loadingChat]);

  async function refreshRecs() {
    setLoadingRecs(true);
    pushNotif({ type: "info", msg: "Refreshing AI insights..." });
    try {
      const stats = {
        tasks: {
          total: tasks.length,
          completed: tasks.filter((t) => t.status === "completed").length,
          missed: tasks.filter((t) => t.status === "missed").length,
        },
        attendance: subjects.map((s) => {
          const r = attendance[s.id] || { attended: 0, total: 0 };
          return {
            name: s.name,
            pct: r.total > 0 ? Math.round((r.attended / r.total) * 100) : 0,
          };
        }),
        studyHours: (sessions.reduce((s, x) => s + x.duration, 0) / 60).toFixed(
          1,
        ),
        goal: settings.studyGoal,
      };
      const raw = await callClaude([
        {
          role: "user",
          content:
            "Generate 5 personalized academic recommendations for this student: " +
            JSON.stringify(stats) +
            ". Return JSON array: [{category, text}]. Only JSON.",
        },
      ]);
      const clean = raw.replace(/```json|```/g, "").trim();
      const match = clean.match(/\[[\s\S]*?\]/);
      const recs = JSON.parse(match ? match[0] : clean);
      dispatch({ type: "SET_RECS", payload: recs });
      logAI("Refreshed AI recommendations");
      pushNotif({ type: "info", msg: "Insights updated!" });
    } catch (e) {
      pushNotif({ type: "error", msg: "Failed to get insights: " + e.message });
    }
    setLoadingRecs(false);
  }

  async function sendChat() {
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatInput("");
    const context = {
      tasks:
        tasks.length +
        " tasks, " +
        tasks.filter((t) => t.status === "completed").length +
        " completed",
      subjects: subjects.map((s) => s.name).join(", "),
      studyHours:
        (sessions.reduce((s, x) => s + x.duration, 0) / 60).toFixed(1) +
        " hours",
    };
    const history = [...chatHistory, { role: "user", content: msg }];
    dispatch({ type: "SET_CHAT", payload: history });
    setLoadingChat(true);
    try {
      const sysPrompt =
        "You are SmartPlan AI, an academic productivity assistant. Student context: " +
        JSON.stringify(context) +
        ". Answer helpfully and concisely. No JSON needed, just plain text.";
      const raw = await callClaude(
        history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        sysPrompt,
      );
      const reply = { role: "assistant", content: raw };
      dispatch({ type: "SET_CHAT", payload: [...history, reply] });
      logAI("Chat: answered question about " + msg.slice(0, 40));
    } catch (e) {
      dispatch({
        type: "SET_CHAT",
        payload: [
          ...history,
          {
            role: "assistant",
            content: "Sorry, I encountered an error. Please try again.",
          },
        ],
      });
    }
    setLoadingChat(false);
  }

  return (
    <div>
      <SectionHead
        title="AI Insights"
        sub="Smart recommendations and chat assistant"
      />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 18,
            }}
          >
            <div
              style={{
                fontFamily: T.fontHead,
                fontSize: 16,
                color: T.bone,
                fontWeight: 600,
              }}
            >
              Smart Recommendations
            </div>
            <Btn small onClick={refreshRecs} disabled={loadingRecs}>
              {loadingRecs ? "..." : "Refresh"}
            </Btn>
          </div>
          {aiRecs.length === 0 ? (
            <div
              style={{
                color: T.boneDim,
                fontSize: 13,
                textAlign: "center",
                padding: 20,
              }}
            >
              Click "Refresh" to generate personalized insights.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {aiRecs.map((r, i) => (
                <div
                  key={i}
                  style={{
                    background: T.surface,
                    border: "1px solid " + T.border,
                    borderRadius: 10,
                    padding: "14px 16px",
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      color: T.teal,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                      marginBottom: 6,
                    }}
                  >
                    {r.category}
                  </div>
                  <div style={{ fontSize: 13, color: T.bone, lineHeight: 1.6 }}>
                    {r.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            AI Chat Assistant
          </div>
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              maxHeight: 400,
              marginBottom: 14,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            {chatHistory.length === 0 && (
              <div
                style={{
                  color: T.boneDim,
                  fontSize: 13,
                  textAlign: "center",
                  padding: 20,
                }}
              >
                Ask me anything about your studies, tasks, or how to improve!
              </div>
            )}
            {chatHistory.map((m, i) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: isUser ? "flex-end" : "flex-start",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "80%",
                      padding: "10px 14px",
                      borderRadius: isUser
                        ? "14px 14px 4px 14px"
                        : "14px 14px 14px 4px",
                      background: isUser ? T.teal : T.surface,
                      color: isUser ? T.bg : T.bone,
                      fontSize: 13,
                      lineHeight: 1.6,
                      border: isUser ? "none" : "1px solid " + T.border,
                    }}
                  >
                    {m.content}
                  </div>
                </div>
              );
            })}
            {loadingChat && (
              <div style={{ display: "flex", gap: 4, padding: "10px 14px" }}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: T.teal,
                      animation: "pulse 1.2s infinite",
                      animationDelay: i * 0.2 + "s",
                    }}
                  />
                ))}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Input
              value={chatInput}
              onChange={setChatInput}
              placeholder="Ask a question..."
              onKeyDown={(e) => {
                if (e.key === "Enter") sendChat();
              }}
              style={{ flex: 1 }}
            />
            <Btn onClick={sendChat} disabled={loadingChat || !chatInput.trim()}>
              Send
            </Btn>
          </div>
        </Card>
      </div>
    </div>
  );
}

// --- NOTIFICATIONS ------------------------------------------------------------
function Notifications() {
  const { state, dispatch, pushNotif } = useContext(AppCtx);
  const { notifications } = state;
  const [activeTab, setActiveTab] = useState("all");
  const [snoozed, setSnoozed] = useState({});
  const [archived, setArchived] = useState(new Set());
  const [showArchive, setShowArchive] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [showBulk, setShowBulk] = useState(false);
  const [openSnoozeId, setOpenSnoozeId] = useState(null);

  function markRead(id) {
    dispatch({ type: "MARK_NOTIF_READ", payload: id });
  }
  function markAll() {
    dispatch({ type: "MARK_ALL_READ" });
  }

  function deleteNotif(id) {
    dispatch({ type: "DELETE_NOTIF", payload: id });
  }
  function archiveNotif(id) {
    setArchived((prev) => {
      const s = new Set(prev);
      s.add(id);
      return s;
    });
    markRead(id);
  }
  function unarchiveNotif(id) {
    setArchived((prev) => {
      const s = new Set(prev);
      s.delete(id);
      return s;
    });
  }
  function deleteSelected() {
    selected.forEach((id) => deleteNotif(id));
    setSelected(new Set());
  }
  function deleteByCategory(cat) {
    notifications
      .filter((n) => notifCategory(n) === cat || cat === "all")
      .forEach((n) => deleteNotif(n.id));
  }
  function toggleSelect(id) {
    setSelected((prev) => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }
  function selectAll() {
    setSelected(new Set(visible.map((n) => n.id)));
  }
  function markSelectedRead() {
    selected.forEach((id) => markRead(id));
    setSelected(new Set());
  }

  // Auto-clean notifications older than 30 days
  const thirtyDaysAgo = Date.now() - 30 * 24 * 3600000;
  const autoCleanCount = notifications.filter(
    (n) => n.ts < thirtyDaysAgo && !archived.has(n.id),
  ).length;

  function snooze(n, minutes) {
    const until = Date.now() + minutes * 60 * 1000;
    setSnoozed((prev) => ({ ...prev, [n.id]: until }));
    markRead(n.id);
    const label =
      minutes < 60 ? minutes + " min" : minutes === 60 ? "1 hour" : "tomorrow";
    pushNotif({
      type: "info",
      msg: "Snoozed for " + label + ": " + n.msg.slice(0, 50) + "...",
    });
  }

  function notifCategory(n) {
    const m = n.msg.toLowerCase();
    if (
      m.includes("task") ||
      m.includes("deadline") ||
      m.includes("overdue") ||
      m.includes("missed")
    )
      return "tasks";
    if (m.includes("attend")) return "attendance";
    if (m.includes("ai") || m.includes("timetable") || m.includes("generat"))
      return "ai";
    if (
      m.includes("pomodoro") ||
      m.includes("session") ||
      m.includes("focus") ||
      m.includes("study")
    )
      return "study";
    return "system";
  }

  function notifPriority(n) {
    const m = n.msg.toLowerCase();
    if (m.includes("critical") || m.includes("overdue") || m.includes("missed"))
      return "critical";
    if (m.includes("deadline") || m.includes("due")) return "deadline";
    if (m.includes("attend")) return "attendance";
    if (
      m.includes("focus") ||
      m.includes("session") ||
      m.includes("pomodoro") ||
      m.includes("study")
    )
      return "study";
    if (m.includes("ai") || m.includes("timetable") || m.includes("generat"))
      return "ai";
    return "system";
  }

  const priorityColors = {
    critical: T.red,
    deadline: "#FF8C42",
    attendance: T.amber,
    study: T.teal,
    ai: T.purple,
    system: T.boneDim,
  };

  const tabs = ["all", "tasks", "attendance", "ai", "study", "system"];
  const now = Date.now();
  const visible = [...notifications].reverse().filter((n) => {
    if (archived.has(n.id)) return false;
    if (snoozed[n.id] && now < snoozed[n.id]) return false;
    if (activeTab === "all") return true;
    return notifCategory(n) === activeTab;
  });
  const archivedList = [...notifications]
    .reverse()
    .filter((n) => archived.has(n.id));

  const snoozeOptions = [
    { label: "10 min", mins: 10 },
    { label: "30 min", mins: 30 },
    { label: "1 hour", mins: 60 },
    { label: "Tomorrow", mins: 24 * 60 },
  ];

  return (
    <div>
      <SectionHead
        title="Notifications"
        sub={notifications.filter((n) => !n.read).length + " unread"}
        action={
          <div style={{ display: "flex", gap: 8 }}>
            <Btn variant="ghost" small onClick={() => setShowBulk((b) => !b)}>
              {showBulk ? "Cancel" : "Select"}
            </Btn>
            <Btn
              variant="ghost"
              small
              onClick={() => setShowArchive((a) => !a)}
            >
              {showArchive
                ? "Hide Archive"
                : "Archive (" + archivedList.length + ")"}
            </Btn>
            <Btn variant="ghost" small onClick={markAll}>
              Mark All Read
            </Btn>
            <Btn variant="danger" small onClick={() => deleteByCategory("all")}>
              Clear All
            </Btn>
          </div>
        }
      />

      {autoCleanCount > 0 && (
        <div
          style={{
            background: T.amberBg,
            border: "1px solid " + T.amber + "40",
            borderRadius: 10,
            padding: "10px 16px",
            marginBottom: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 12, color: T.amber }}>
            {autoCleanCount} notification{autoCleanCount > 1 ? "s" : ""} older
            than 30 days
          </span>
          <Btn
            small
            variant="ghost"
            onClick={() =>
              notifications
                .filter((n) => n.ts < thirtyDaysAgo)
                .forEach((n) => deleteNotif(n.id))
            }
          >
            Clean Up
          </Btn>
        </div>
      )}

      {showBulk && selected.size > 0 && (
        <div
          style={{
            background: T.tealBg,
            border: "1px solid " + T.teal + "40",
            borderRadius: 10,
            padding: "10px 16px",
            marginBottom: 14,
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontSize: 12, color: T.teal, fontWeight: 600 }}>
            {selected.size} selected
          </span>
          <Btn small onClick={selectAll}>
            Select All
          </Btn>
          <Btn small onClick={markSelectedRead}>
            Mark Read
          </Btn>
          <Btn small variant="danger" onClick={deleteSelected}>
            Delete Selected
          </Btn>
        </div>
      )}

      <div
        style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}
      >
        {tabs.map((tab) => (
          <div
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: "6px 16px",
              borderRadius: 20,
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 600,
              background: activeTab === tab ? T.teal : T.surface,
              color: activeTab === tab ? T.bg : T.boneDim,
              border: "1px solid " + (activeTab === tab ? T.teal : T.border),
              transition: "all 0.15s",
              textTransform: "capitalize",
            }}
          >
            {tab}
          </div>
        ))}
      </div>

      {activeTab !== "all" && visible.length > 0 && (
        <div
          style={{
            marginBottom: 12,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <Btn
            small
            variant="danger"
            onClick={() => deleteByCategory(activeTab)}
          >
            Delete All {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}{" "}
            Notifications
          </Btn>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {visible.length === 0 ? (
          <Card>
            <div style={{ color: T.boneDim, fontSize: 13 }}>
              No notifications in this category.
            </div>
          </Card>
        ) : (
          visible.map((n) => {
            const prio = notifPriority(n);
            const col = priorityColors[prio] || T.teal;
            const isSelected = selected.has(n.id);
            // Determine status badge
            const now2 = Date.now();
            const isSnoozedNow = snoozed[n.id] && now2 < snoozed[n.id];
            const isArchived = archived.has(n.id);
            const statusLabel = isSnoozedNow
              ? "Snoozed"
              : isArchived
                ? "Archived"
                : n.read
                  ? "Read"
                  : "Active";
            const statusColor = isSnoozedNow
              ? T.amber
              : isArchived
                ? T.purple
                : n.read
                  ? T.boneDim
                  : T.teal;
            return (
              <div
                key={n.id}
                style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
              >
                {showBulk && (
                  <div
                    onClick={() => toggleSelect(n.id)}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      flexShrink: 0,
                      marginTop: 16,
                      border: "2px solid " + (isSelected ? T.teal : T.border),
                      background: isSelected ? T.teal : "transparent",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.12s",
                    }}
                  >
                    {isSelected && (
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke={T.bg}
                        strokeWidth="3"
                        strokeLinecap="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <Card
                    style={{
                      borderLeft: "3px solid " + col,
                      opacity: n.read ? 0.55 : 1,
                      transition: "all 0.2s",
                      outline: isSelected ? "1px solid " + T.teal : "none",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 10,
                      }}
                    >
                      <div
                        style={{ flex: 1, cursor: "pointer" }}
                        onClick={() => markRead(n.id)}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                            marginBottom: 5,
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              fontSize: 10,
                              color: col,
                              fontWeight: 700,
                              textTransform: "uppercase",
                              background: col + "18",
                              padding: "2px 8px",
                              borderRadius: 10,
                            }}
                          >
                            {prio}
                          </span>
                          <span
                            style={{
                              fontSize: 10,
                              color: statusColor,
                              fontWeight: 600,
                              background: statusColor + "15",
                              padding: "2px 8px",
                              borderRadius: 10,
                              border: "1px solid " + statusColor + "30",
                            }}
                          >
                            {statusLabel}
                          </span>
                          {!n.read && !n.read && (
                            <span
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: "50%",
                                background: T.teal,
                                display: "inline-block",
                              }}
                            />
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            color: T.bone,
                            lineHeight: 1.5,
                          }}
                        >
                          {n.msg}
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-end",
                          gap: 5,
                          flexShrink: 0,
                        }}
                      >
                        <div
                          style={{
                            fontFamily: T.fontMono,
                            fontSize: 11,
                            color: T.boneVeryDim,
                          }}
                        >
                          {fmt(n.ts)}
                        </div>
                        <div style={{ display: "flex", gap: 5 }}>
                          <div style={{ position: "relative" }}>
                            <div
                              onClick={() =>
                                setOpenSnoozeId((id) =>
                                  id === n.id ? null : n.id,
                                )
                              }
                              style={{
                                fontSize: 11,
                                color: T.boneDim,
                                cursor: "pointer",
                                padding: "3px 8px",
                                border: "1px solid " + T.border,
                                borderRadius: 6,
                                background: T.surface,
                                transition: "all 0.12s",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = T.amber;
                                e.currentTarget.style.borderColor = T.amber;
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = T.boneDim;
                                e.currentTarget.style.borderColor = T.border;
                              }}
                            >
                              Snooze
                            </div>
                            {openSnoozeId === n.id && (
                              <div
                                style={{
                                  position: "absolute",
                                  right: 0,
                                  top: 28,
                                  zIndex: 200,
                                  background: T.card,
                                  border: "1px solid " + T.border,
                                  borderRadius: 10,
                                  boxShadow: "0 6px 24px rgba(0,0,0,0.4)",
                                  overflow: "hidden",
                                  animation: "dropIn 0.15s ease",
                                  minWidth: 130,
                                }}
                              >
                                {snoozeOptions.map((opt) => (
                                  <div
                                    key={opt.label}
                                    onClick={() => {
                                      snooze(n, opt.mins);
                                      setOpenSnoozeId(null);
                                    }}
                                    style={{
                                      padding: "9px 14px",
                                      cursor: "pointer",
                                      fontSize: 12,
                                      color: T.boneDim,
                                      transition: "all 0.12s",
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.background =
                                        T.tealBg;
                                      e.currentTarget.style.color = T.teal;
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.background =
                                        "transparent";
                                      e.currentTarget.style.color = T.boneDim;
                                    }}
                                  >
                                    {opt.label}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          <div
                            onClick={() => archiveNotif(n.id)}
                            style={{
                              fontSize: 11,
                              color: T.boneDim,
                              cursor: "pointer",
                              padding: "3px 8px",
                              border: "1px solid " + T.border,
                              borderRadius: 6,
                              background: T.surface,
                              transition: "all 0.12s",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = T.purple;
                              e.currentTarget.style.borderColor = T.purple;
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = T.boneDim;
                              e.currentTarget.style.borderColor = T.border;
                            }}
                          >
                            Archive
                          </div>
                          <div
                            onClick={() => deleteNotif(n.id)}
                            style={{
                              fontSize: 11,
                              color: T.boneDim,
                              cursor: "pointer",
                              padding: "3px 8px",
                              border: "1px solid " + T.border,
                              borderRadius: 6,
                              background: T.surface,
                              transition: "all 0.12s",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = T.red;
                              e.currentTarget.style.borderColor = T.red;
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = T.boneDim;
                              e.currentTarget.style.borderColor = T.border;
                            }}
                          >
                            Delete
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showArchive && (
        <div style={{ marginTop: 24 }}>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 12,
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke={T.purple}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="21 8 21 21 3 21 3 8" />
              <rect x="1" y="3" width="22" height="5" />
              <line x1="10" y1="12" x2="14" y2="12" />
            </svg>
            Archive ({archivedList.length})
          </div>
          {archivedList.length === 0 ? (
            <Card>
              <div style={{ color: T.boneDim, fontSize: 13 }}>
                No archived notifications.
              </div>
            </Card>
          ) : (
            archivedList.map((n) => (
              <Card
                key={n.id}
                style={{
                  borderLeft: "3px solid " + T.purple,
                  opacity: 0.65,
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 12, color: T.boneDim, flex: 1 }}>
                    {n.msg}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <div
                      style={{
                        fontFamily: T.fontMono,
                        fontSize: 10,
                        color: T.boneVeryDim,
                      }}
                    >
                      {fmt(n.ts)}
                    </div>
                    <div
                      onClick={() => unarchiveNotif(n.id)}
                      style={{
                        fontSize: 11,
                        color: T.boneDim,
                        cursor: "pointer",
                        padding: "2px 7px",
                        border: "1px solid " + T.border,
                        borderRadius: 5,
                        background: T.surface,
                        transition: "all 0.12s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = T.teal;
                        e.currentTarget.style.borderColor = T.teal;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = T.boneDim;
                        e.currentTarget.style.borderColor = T.border;
                      }}
                    >
                      Restore
                    </div>
                    <div
                      onClick={() => deleteNotif(n.id)}
                      style={{
                        fontSize: 11,
                        color: T.boneDim,
                        cursor: "pointer",
                        padding: "2px 7px",
                        border: "1px solid " + T.border,
                        borderRadius: 5,
                        background: T.surface,
                        transition: "all 0.12s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = T.red;
                        e.currentTarget.style.borderColor = T.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = T.boneDim;
                        e.currentTarget.style.borderColor = T.border;
                      }}
                    >
                      Delete
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// --- PROFILE PAGE -------------------------------------------------------------
function ProfilePage({ user }) {
  const { state, dispatch } = useContext(AppCtx);
  const { tasks, sessions, subjects, attendance } = state;
  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const completed = tasks.filter((t) => t.status === "completed").length;
  const totalStudyMin = sessions.reduce((s, x) => s + x.duration, 0);
  const avgAtt = subjects.length
    ? Math.round(
        subjects.reduce((s, sub) => {
          const rec = attendance[sub.id];
          return (
            s + (rec && rec.total > 0 ? (rec.attended / rec.total) * 100 : 0)
          );
        }, 0) / subjects.length,
      )
    : 0;

  // Best study day
  const dayTotals = {};
  sessions.forEach((s) => {
    const d = new Date(s.ts).toLocaleDateString([], { weekday: "long" });
    dayTotals[d] = (dayTotals[d] || 0) + s.duration;
  });
  const bestDay = Object.entries(dayTotals).sort((a, b) => b[1] - a[1])[0];

  // Productivity score avg
  const taskScore = (completed / (tasks.length || 1)) * 60;
  const hoursScore = clamp(
    (totalStudyMin / 60 / ((state.settings.preferredHours || 4) * 7)) * 20,
    0,
    20,
  );
  const attScore = (avgAtt / 100) * 20;
  const prodScore = Math.round(taskScore + hoursScore + attScore);

  // Achievements
  const achievements = [
    {
      id: "focus10",
      label: "Focus Starter",
      desc: "Complete 10 Pomodoro sessions",
      icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
      earned: sessions.length >= 10,
      color: T.teal,
    },
    {
      id: "focus100",
      label: "Focus Master",
      desc: "Complete 100 Pomodoro sessions",
      icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
      earned: sessions.length >= 100,
      color: T.purple,
    },
    {
      id: "tasks10",
      label: "Task Crusher",
      desc: "Complete 10 tasks",
      icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
      earned: completed >= 10,
      color: T.green,
    },
    {
      id: "deadline_hero",
      label: "Deadline Hero",
      desc: "Complete 5 critical tasks",
      icon: "M13 10V3L4 14h7v7l9-11h-7z",
      earned:
        tasks.filter(
          (t) => t.priority === "Critical" && t.status === "completed",
        ).length >= 5,
      color: T.amber,
    },
    {
      id: "att_champ",
      label: "Attendance Champion",
      desc: "Keep avg attendance above 90%",
      icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
      earned: avgAtt >= 90,
      color: T.teal,
    },
    {
      id: "study_hours",
      label: "Study Marathon",
      desc: "Log 50+ study hours",
      icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
      earned: totalStudyMin / 60 >= 50,
      color: T.blue,
    },
  ];

  // Export data
  function exportData() {
    const blob = new Blob([JSON.stringify({ user, data: state }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "smartplan_backup_" + user.email + "_" + today() + ".json";
    a.click();
  }

  // Import data
  function importData() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          const importedData = parsed.data || parsed;
          Object.keys(importedData).forEach((key) => {
            if (key in state)
              dispatch({
                type: "IMPORT_KEY",
                payload: { key, value: importedData[key] },
              });
          });
          alert("Data imported successfully!");
        } catch {
          alert("Invalid backup file.");
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  const stats = [
    { label: "Subjects", value: subjects.length, color: T.teal },
    { label: "Tasks Done", value: completed, color: T.green },
    {
      label: "Study Hours",
      value: (totalStudyMin / 60).toFixed(1),
      color: T.blue,
    },
    {
      label: "Avg Attendance",
      value: avgAtt + "%",
      color: avgAtt >= 75 ? T.teal : T.red,
    },
    {
      label: "Productivity",
      value: prodScore,
      color: prodScore >= 70 ? T.teal : prodScore >= 40 ? T.amber : T.red,
    },
    {
      label: "Best Day",
      value: bestDay ? bestDay[0].slice(0, 3) : "N/A",
      color: T.purple,
    },
  ];

  return (
    <div>
      <SectionHead title="Profile" sub="Your account overview" />
      <div style={{ maxWidth: 720 }}>
        <Card style={{ marginBottom: 20 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: T.tealBg,
                  border: "3px solid " + T.teal,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: T.fontHead,
                  fontSize: 26,
                  fontWeight: 700,
                  color: T.teal,
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
              <div>
                <div
                  style={{
                    fontFamily: T.fontHead,
                    fontSize: 24,
                    color: T.bone,
                    fontWeight: 600,
                  }}
                >
                  {user.name}
                </div>
                <div
                  style={{
                    fontFamily: T.fontMono,
                    fontSize: 13,
                    color: T.boneDim,
                    marginTop: 4,
                  }}
                >
                  {user.email}
                </div>
                <div
                  style={{ fontSize: 12, color: T.boneVeryDim, marginTop: 3 }}
                >
                  SmartPlan Student
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn variant="ghost" small onClick={exportData}>
                Export Backup
              </Btn>
              <Btn variant="ghost" small onClick={importData}>
                Import Backup
              </Btn>
            </div>
          </div>
        </Card>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12,
            marginBottom: 20,
          }}
        >
          {stats.map((s) => (
            <Card
              key={s.label}
              style={{
                borderLeft: "3px solid " + s.color,
                padding: "14px 18px",
              }}
            >
              <div
                style={{
                  fontFamily: T.fontBody,
                  fontSize: 10,
                  color: T.boneDim,
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                  marginBottom: 5,
                }}
              >
                {s.label}
              </div>
              <div
                style={{
                  fontFamily: T.fontHead,
                  fontSize: 26,
                  color: s.color,
                  fontWeight: 700,
                }}
              >
                {s.value}
              </div>
            </Card>
          ))}
        </div>

        <Card style={{ marginBottom: 20 }}>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            Achievements
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 12,
            }}
          >
            {achievements.map((a) => (
              <div
                key={a.id}
                style={{
                  padding: "14px 16px",
                  borderRadius: 12,
                  background: a.earned ? a.color + "12" : T.surface,
                  border: "1px solid " + (a.earned ? a.color + "50" : T.border),
                  opacity: a.earned ? 1 : 0.45,
                  transition: "all 0.2s",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: a.earned ? a.color + "22" : T.border,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={a.earned ? a.color : T.boneDim}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d={a.icon} />
                    </svg>
                  </div>
                  {a.earned && (
                    <span
                      style={{
                        fontSize: 10,
                        background: T.green + "22",
                        color: T.green,
                        borderRadius: 8,
                        padding: "2px 7px",
                        fontWeight: 700,
                      }}
                    >
                      EARNED
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: a.earned ? T.bone : T.boneDim,
                    fontWeight: 600,
                    marginBottom: 3,
                  }}
                >
                  {a.label}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: T.boneVeryDim,
                    lineHeight: 1.4,
                  }}
                >
                  {a.desc}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div
            style={{
              fontFamily: T.fontHead,
              fontSize: 16,
              color: T.bone,
              fontWeight: 600,
              marginBottom: 16,
            }}
          >
            Account Details
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {[
              { label: "Full Name", value: user.name },
              { label: "Email Address", value: user.email },
              { label: "Account Type", value: "Student" },
              { label: "Pomodoro Sessions", value: sessions.length },
              {
                label: "Best Study Day",
                value: bestDay
                  ? bestDay[0] +
                    " (" +
                    Math.round((bestDay[1] / 60) * 10) / 10 +
                    "h)"
                  : "No data",
              },
            ].map((row, i) => (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 0",
                  borderBottom: i < 4 ? "1px solid " + T.border : "none",
                }}
              >
                <span
                  style={{
                    fontFamily: T.fontBody,
                    fontSize: 13,
                    color: T.boneDim,
                  }}
                >
                  {row.label}
                </span>
                <span
                  style={{
                    fontFamily: T.fontMono,
                    fontSize: 13,
                    color: T.bone,
                    fontWeight: 500,
                  }}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// --- FLOATING AI CHATBOT ------------------------------------------------------
const SAMPLE_QUESTIONS = [
  "What should I study today?",
  "Am I behind schedule?",
  "Which subject needs the most attention?",
  "How can I improve my productivity score?",
  "Give me a study tip for my upcoming exam",
  "How do I manage missed tasks?",
  "Which tasks are critical right now?",
  "What is the Pomodoro technique?",
];

const FOLLOW_UP_QUESTIONS = [
  "What should I study today?",
  "Am I behind schedule?",
  "Which subject needs attention?",
  "Give me a focus tip",
  "Help me prioritize tasks",
  "How is my attendance?",
];

function FloatingChatbot() {
  const { state, dispatch, logAI, user } = useContext(AppCtx);
  const { tasks, subjects, sessions, attendance, chatHistory } = state;
  const [open, setOpen] = useState(false);
  const [activePanel, setActivePanel] = useState("chat");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [examDate, setExamDate] = useState("");
  const [examSubject, setExamSubject] = useState("");
  const [examGoal, setExamGoal] = useState("");
  const [studyPlan, setStudyPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (open)
      setTimeout(
        () => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }),
        80,
      );
  }, [chatHistory, loading, open]);

  // Show follow-up chips after every AI response
  useEffect(() => {
    if (
      chatHistory.length > 0 &&
      chatHistory[chatHistory.length - 1].role === "assistant"
    ) {
      setShowSuggestions(true);
    }
  }, [chatHistory]);

  function buildContext() {
    const pending = tasks.filter((t) => t.status === "pending");
    const overdue = pending.filter((t) => t.deadline < today());
    const critical = pending.filter((t) => t.priority === "Critical");
    const todayTasks = pending.filter((t) => t.deadline === today());
    const totalMin = sessions.reduce((s, x) => s + x.duration, 0);
    const avgAtt = subjects.length
      ? Math.round(
          subjects.reduce((s, sub) => {
            const r = attendance[sub.id];
            return s + (r && r.total > 0 ? (r.attended / r.total) * 100 : 0);
          }, 0) / subjects.length,
        )
      : 0;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const taskScore = (completed / (tasks.length || 1)) * 60;
    const prodScore = Math.round(
      taskScore +
        Math.min(
          (totalMin / 60 / ((state.settings.preferredHours || 4) * 7)) * 20,
          20,
        ) +
        (avgAtt / 100) * 20,
    );
    return {
      studentName: user ? user.name.split(" ")[0] : "Student",
      totalTasks: tasks.length,
      completed,
      pending: pending.length,
      missed: tasks.filter((t) => t.status === "missed").length,
      overdueTasks: overdue.map((t) => t.title + " (due " + t.deadline + ")"),
      criticalTasks: critical.map((t) => t.title),
      todayTasks: todayTasks.map((t) => t.title),
      subjects: subjects.map((s) => s.name),
      studyHours: (totalMin / 60).toFixed(1),
      avgAttendance: avgAtt + "%",
      productivityScore: prodScore,
      pomodoroSessions: sessions.length,
      todayDate: today(),
      studyGoal: state.settings.studyGoal || "",
    };
  }

  async function send(msg) {
    const text = (msg || input).trim();
    if (!text) return;
    setInput("");
    setShowSuggestions(false);
    const context = buildContext();
    const updated = [...chatHistory, { role: "user", content: text }];
    dispatch({ type: "SET_CHAT", payload: updated });
    setLoading(true);
    try {
      const sys =
        "You are SmartPlan AI, a warm and insightful academic productivity assistant. Student: " +
        context.studentName +
        ". Their data: " +
        JSON.stringify(context) +
        ". Rules: 1) Be warm and personal. 2) Keep responses to 3-5 sentences max -- concise and actionable. 3) Plain conversational text only -- no markdown, no bullet points, no headers. 4) End with one specific next action they can take right now.";
      const raw = await callClaude(
        updated.slice(-14).map((m) => ({ role: m.role, content: m.content })),
        sys,
      );
      dispatch({
        type: "SET_CHAT",
        payload: [...updated, { role: "assistant", content: raw }],
      });
      if (logAI) logAI("Chat: " + text.slice(0, 50));
    } catch (e) {
      dispatch({
        type: "SET_CHAT",
        payload: [
          ...updated,
          {
            role: "assistant",
            content: "Sorry, something went wrong. Please try again.",
          },
        ],
      });
    }
    setLoading(false);
  }

  function clearChat() {
    dispatch({ type: "SET_CHAT", payload: [] });
    setShowSuggestions(false);
  }

  async function generateStudyPlan() {
    if (!examDate || !examSubject.trim()) return;
    setPlanLoading(true);
    setStudyPlan(null);
    const context = buildContext();
    const daysLeft = Math.max(
      1,
      Math.round((new Date(examDate) - new Date()) / 86400000),
    );
    try {
      const prompt =
        'Create a detailed daily study plan. Subject: "' +
        examSubject +
        '". Exam: ' +
        examDate +
        " (" +
        daysLeft +
        " days away). Goal: " +
        (examGoal || "Pass with a high grade") +
        ". Context: " +
        JSON.stringify(context) +
        ". Rules: prioritize hard topics early, add revision days near exam, apply spaced repetition. Return JSON array: [{day,date,focus,tasks:[string],hours,tips}]. Max " +
        Math.min(daysLeft, 14) +
        " days. Only JSON array, no markdown.";
      const raw = await callClaude([{ role: "user", content: prompt }]);
      // Parse with array-depth stack to handle nested arrays safely
      function safeParseArray(rawText) {
        let s = rawText.replace(/```json[\s\S]*?```|```[\s\S]*?```/g, "").trim();
        // Find outermost [ ] by depth counting
        let start = -1, depth = 0;
        for (let i = 0; i < s.length; i++) {
          if (s[i] === "[") { if (depth === 0) start = i; depth++; }
          else if (s[i] === "]") {
            depth--;
            if (depth === 0 && start !== -1) {
              try { return JSON.parse(s.slice(start, i + 1)); } catch (_) {}
            }
          }
        }
        try { return JSON.parse(s); } catch (_) { return null; }
      }
      const plan = safeParseArray(raw);
      if (!plan) throw new Error("Could not parse study plan JSON");
      setStudyPlan(plan);
      if (logAI) logAI("Study plan for " + examSubject + " on " + examDate);
      // Save to MongoDB
      try {
        const token = localStorage.getItem("sp_token") || "";
        await fetch("/api/ai/study-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify({ subject: examSubject, exam_date: examDate, goal: examGoal || "" }),
        });
      } catch (_) {}
    } catch (e) {
      setStudyPlan([
        {
          day: "Error",
          date: "",
          focus: "Generation failed",
          tasks: ["Please try again."],
          hours: 0,
          tips: "",
        },
      ]);
    }
    setPlanLoading(false);
  }

  const panelTabs = [
    {
      id: "chat",
      label: "AI Chat",
      icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    },
    {
      id: "studyplan",
      label: "Study Plan",
      icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
    },
  ];

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 500,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
      }}
    >
      {open && (
        <div
          style={{
            width: 384,
            height: 600,
            background: T.card,
            border: "1px solid " + T.border,
            borderRadius: 20,
            boxShadow: "0 20px 80px rgba(0,0,0,0.7)",
            display: "flex",
            flexDirection: "column",
            marginBottom: 14,
            animation: "chatUp 0.25s cubic-bezier(0.4,0,0.2,1)",
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: "14px 16px 0",
              background: T.surface,
              borderBottom: "1px solid " + T.border,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background:
                      "linear-gradient(135deg," +
                      T.tealBg +
                      ",rgba(155,127,255,0.15))",
                    border: "2px solid " + T.teal,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={T.teal}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M16 8v5a3 3 0 006 0v-1a10 10 0 10-3.92 7.94" />
                  </svg>
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: T.fontHead,
                      fontSize: 14,
                      color: T.bone,
                      fontWeight: 600,
                    }}
                  >
                    SmartPlan AI
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: T.teal,
                      fontWeight: 500,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <span
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: "50%",
                        background: T.teal,
                        display: "inline-block",
                      }}
                    />
                    online
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {activePanel === "chat" && chatHistory.length > 0 && (
                  <div
                    onClick={clearChat}
                    title="Clear chat"
                    style={{
                      cursor: "pointer",
                      color: T.boneDim,
                      padding: "4px 8px",
                      borderRadius: 6,
                      fontSize: 11,
                      border: "1px solid " + T.border,
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = T.amber;
                      e.currentTarget.style.borderColor = T.amber;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = T.boneDim;
                      e.currentTarget.style.borderColor = T.border;
                    }}
                  >
                    Clear
                  </div>
                )}
                <div
                  onClick={() => setOpen(false)}
                  style={{
                    cursor: "pointer",
                    color: T.boneDim,
                    padding: 5,
                    borderRadius: 6,
                    transition: "color 0.15s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = T.red)}
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.color = T.boneDim)
                  }
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </div>
              </div>
            </div>
            {/* Panel Tabs */}
            <div
              style={{
                display: "flex",
                marginLeft: -16,
                marginRight: -16,
                paddingLeft: 16,
                borderBottom: "none",
              }}
            >
              {panelTabs.map((tab) => (
                <div
                  key={tab.id}
                  onClick={() => setActivePanel(tab.id)}
                  style={{
                    padding: "8px 14px",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 600,
                    color: activePanel === tab.id ? T.teal : T.boneDim,
                    borderBottom:
                      "2px solid " +
                      (activePanel === tab.id ? T.teal : "transparent"),
                    transition: "all 0.15s",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={tab.icon} />
                  </svg>
                  {tab.label}
                </div>
              ))}
            </div>
          </div>

          {/* Chat Panel */}
          {activePanel === "chat" && (
            <>
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "14px 14px 8px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {chatHistory.length === 0 && (
                  <div>
                    <div
                      style={{
                        background: T.tealBg,
                        border: "1px solid " + T.teal + "30",
                        borderRadius: 12,
                        padding: "12px 14px",
                        marginBottom: 14,
                        fontSize: 12,
                        color: T.boneDim,
                        lineHeight: 1.6,
                      }}
                    >
                      Hi! I know your tasks, subjects, attendance and progress.
                      Ask me anything below.
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color: T.boneVeryDim,
                        marginBottom: 8,
                        textTransform: "uppercase",
                        letterSpacing: 0.8,
                      }}
                    >
                      Try asking:
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                      }}
                    >
                      {SAMPLE_QUESTIONS.map((q, i) => (
                        <div
                          key={i}
                          onClick={() => send(q)}
                          style={{
                            padding: "8px 12px",
                            background: T.surface,
                            border: "1px solid " + T.border,
                            borderRadius: 10,
                            cursor: "pointer",
                            fontSize: 12,
                            color: T.boneDim,
                            transition: "all 0.15s",
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = T.teal;
                            e.currentTarget.style.color = T.bone;
                            e.currentTarget.style.background = T.tealBg;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = T.border;
                            e.currentTarget.style.color = T.boneDim;
                            e.currentTarget.style.background = T.surface;
                          }}
                        >
                          <svg
                            width="9"
                            height="9"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke={T.teal}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          >
                            <path d="M5 12h14M12 5l7 7-7 7" />
                          </svg>
                          {q}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {chatHistory.map((m, i) => {
                  const isUser = m.role === "user";
                  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: isUser ? "flex-end" : "flex-start",
                        gap: 7,
                        alignItems: "flex-end",
                      }}
                    >
                      {!isUser && (
                        <div
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            background: T.tealBg,
                            border: "1px solid " + T.teal,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <svg
                            width="10"
                            height="10"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke={T.teal}
                            strokeWidth="2"
                            strokeLinecap="round"
                          >
                            <circle cx="12" cy="12" r="4" />
                            <path d="M16 8v5a3 3 0 006 0v-1a10 10 0 10-3.92 7.94" />
                          </svg>
                        </div>
                      )}
                      <div
                        style={{
                          maxWidth: "80%",
                          padding: "9px 13px",
                          borderRadius: isUser
                            ? "16px 16px 4px 16px"
                            : "16px 16px 16px 4px",
                          background: isUser ? T.teal : T.surface,
                          color: isUser ? T.bg : T.bone,
                          fontSize: 12,
                          lineHeight: 1.7,
                          border: isUser ? "none" : "1px solid " + T.border,
                        }}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })}

                {loading && (
                  <div
                    style={{ display: "flex", gap: 7, alignItems: "flex-end" }}
                  >
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: T.tealBg,
                        border: "1px solid " + T.teal,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke={T.teal}
                        strokeWidth="2"
                        strokeLinecap="round"
                      >
                        <circle cx="12" cy="12" r="4" />
                        <path d="M16 8v5a3 3 0 006 0v-1a10 10 0 10-3.92 7.94" />
                      </svg>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 4,
                        padding: "10px 14px",
                        background: T.surface,
                        border: "1px solid " + T.border,
                        borderRadius: "16px 16px 16px 4px",
                      }}
                    >
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background: T.teal,
                            animation: "pulse 1.2s infinite",
                            animationDelay: i * 0.2 + "s",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Follow-up chips shown after every AI reply */}
                {showSuggestions && !loading && chatHistory.length > 0 && (
                  <div style={{ marginTop: 6 }}>
                    <div
                      style={{
                        fontSize: 10,
                        color: T.boneVeryDim,
                        marginBottom: 7,
                        textTransform: "uppercase",
                        letterSpacing: 0.8,
                      }}
                    >
                      Ask a follow-up:
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {FOLLOW_UP_QUESTIONS.map((q, i) => (
                        <div
                          key={i}
                          onClick={() => {
                            send(q);
                            setShowSuggestions(false);
                          }}
                          style={{
                            padding: "5px 10px",
                            background: T.surface,
                            border: "1px solid " + T.border,
                            borderRadius: 20,
                            cursor: "pointer",
                            fontSize: 11,
                            color: T.boneDim,
                            transition: "all 0.15s",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = T.teal;
                            e.currentTarget.style.color = T.teal;
                            e.currentTarget.style.background = T.tealBg;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = T.border;
                            e.currentTarget.style.color = T.boneDim;
                            e.currentTarget.style.background = T.surface;
                          }}
                        >
                          {q}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderTop: "1px solid " + T.border,
                  display: "flex",
                  gap: 8,
                }}
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !loading) send();
                  }}
                  placeholder="Ask me anything..."
                  style={{
                    flex: 1,
                    background: T.surface,
                    border: "1px solid " + T.border,
                    borderRadius: 12,
                    padding: "9px 12px",
                    color: T.bone,
                    fontFamily: T.fontBody,
                    fontSize: 12,
                    outline: "none",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = T.teal)}
                  onBlur={(e) => (e.target.style.borderColor = T.border)}
                />
                <div
                  onClick={() => {
                    if (!loading) send();
                  }}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    background: loading
                      ? T.border
                      : "linear-gradient(135deg," +
                        T.teal +
                        "," +
                        T.tealDim +
                        ")",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: loading ? "not-allowed" : "pointer",
                    flexShrink: 0,
                    transition: "all 0.15s",
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={T.bg}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </div>
              </div>
            </>
          )}

          {/* Study Plan Panel */}
          {activePanel === "studyplan" && (
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 14px" }}>
              {!studyPlan ? (
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      color: T.boneDim,
                      marginBottom: 16,
                      lineHeight: 1.6,
                    }}
                  >
                    Enter your exam details. I'll generate a personalized daily
                    plan with topics, tasks, and study tips for each day.
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 11,
                          color: T.boneDim,
                          marginBottom: 5,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Subject / Exam Name *
                      </div>
                      <input
                        value={examSubject}
                        onChange={(e) => setExamSubject(e.target.value)}
                        placeholder="e.g. Data Structures, Physics Final"
                        style={{
                          width: "100%",
                          background: T.surface,
                          border: "1px solid " + T.border,
                          borderRadius: 10,
                          padding: "9px 12px",
                          color: T.bone,
                          fontFamily: T.fontBody,
                          fontSize: 12,
                          outline: "none",
                        }}
                        onFocus={(e) => (e.target.style.borderColor = T.teal)}
                        onBlur={(e) => (e.target.style.borderColor = T.border)}
                      />
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: 11,
                          color: T.boneDim,
                          marginBottom: 5,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Exam Date *
                      </div>
                      <input
                        type="date"
                        value={examDate}
                        onChange={(e) => setExamDate(e.target.value)}
                        min={today()}
                        style={{
                          width: "100%",
                          background: T.surface,
                          border: "1px solid " + T.border,
                          borderRadius: 10,
                          padding: "9px 12px",
                          color: T.bone,
                          fontFamily: T.fontBody,
                          fontSize: 12,
                          outline: "none",
                        }}
                        onFocus={(e) => (e.target.style.borderColor = T.teal)}
                        onBlur={(e) => (e.target.style.borderColor = T.border)}
                      />
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: 11,
                          color: T.boneDim,
                          marginBottom: 5,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Your Goal (optional)
                      </div>
                      <input
                        value={examGoal}
                        onChange={(e) => setExamGoal(e.target.value)}
                        placeholder="e.g. Score 90%, Cover all chapters"
                        style={{
                          width: "100%",
                          background: T.surface,
                          border: "1px solid " + T.border,
                          borderRadius: 10,
                          padding: "9px 12px",
                          color: T.bone,
                          fontFamily: T.fontBody,
                          fontSize: 12,
                          outline: "none",
                        }}
                        onFocus={(e) => (e.target.style.borderColor = T.teal)}
                        onBlur={(e) => (e.target.style.borderColor = T.border)}
                      />
                    </div>
                    {examDate && examSubject && (
                      <div
                        style={{
                          padding: "10px 12px",
                          background: T.tealBg,
                          border: "1px solid " + T.teal + "40",
                          borderRadius: 10,
                          fontSize: 11,
                          color: T.teal,
                        }}
                      >
                        {Math.max(
                          0,
                          Math.round(
                            (new Date(examDate) - new Date()) / 86400000,
                          ),
                        )}{" "}
                        days until exam
                      </div>
                    )}
                    <div
                      onClick={() => !planLoading && generateStudyPlan()}
                      style={{
                        padding: "11px",
                        borderRadius: 12,
                        textAlign: "center",
                        cursor:
                          planLoading || !examDate || !examSubject
                            ? "not-allowed"
                            : "pointer",
                        background:
                          planLoading || !examDate || !examSubject
                            ? T.border
                            : "linear-gradient(135deg," +
                              T.teal +
                              "," +
                              T.tealDim +
                              ")",
                        color: T.bg,
                        fontWeight: 700,
                        fontSize: 13,
                        fontFamily: T.fontHead,
                        transition: "all 0.2s",
                      }}
                    >
                      {planLoading
                        ? "Generating Plan..."
                        : "Generate My Study Plan"}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 14,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 13,
                          color: T.bone,
                          fontWeight: 600,
                          fontFamily: T.fontHead,
                        }}
                      >
                        {examSubject}
                      </div>
                      <div style={{ fontSize: 11, color: T.boneDim }}>
                        Exam: {examDate} - {studyPlan.length} day plan
                      </div>
                    </div>
                    <div
                      onClick={() => {
                        setStudyPlan(null);
                        setExamDate("");
                        setExamSubject("");
                        setExamGoal("");
                      }}
                      style={{
                        fontSize: 11,
                        color: T.teal,
                        cursor: "pointer",
                        padding: "4px 8px",
                        border: "1px solid " + T.teal + "50",
                        borderRadius: 6,
                      }}
                    >
                      New Plan
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {studyPlan.map((day, i) => (
                      <div
                        key={i}
                        style={{
                          background: T.surface,
                          border: "1px solid " + T.border,
                          borderRadius: 12,
                          padding: "12px 14px",
                          borderLeft: "3px solid " + T.teal,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: 6,
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: 12,
                                color: T.teal,
                                fontWeight: 700,
                              }}
                            >
                              {day.day}
                            </div>
                            {day.date && (
                              <div
                                style={{
                                  fontSize: 10,
                                  color: T.boneVeryDim,
                                  fontFamily: T.fontMono,
                                }}
                              >
                                {day.date}
                              </div>
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: T.amber,
                              background: T.amberBg,
                              padding: "2px 8px",
                              borderRadius: 10,
                            }}
                          >
                            {day.hours}h
                          </div>
                        </div>
                        {day.focus && (
                          <div
                            style={{
                              fontSize: 12,
                              color: T.bone,
                              fontWeight: 600,
                              marginBottom: 6,
                            }}
                          >
                            {day.focus}
                          </div>
                        )}
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 4,
                          }}
                        >
                          {(day.tasks || []).map((t, j) => (
                            <div
                              key={j}
                              style={{
                                display: "flex",
                                gap: 8,
                                alignItems: "flex-start",
                              }}
                            >
                              <div
                                style={{
                                  width: 5,
                                  height: 5,
                                  borderRadius: "50%",
                                  background: T.teal,
                                  flexShrink: 0,
                                  marginTop: 5,
                                }}
                              />
                              <div
                                style={{
                                  fontSize: 11,
                                  color: T.boneDim,
                                  lineHeight: 1.5,
                                }}
                              >
                                {t}
                              </div>
                            </div>
                          ))}
                        </div>
                        {day.tips && (
                          <div
                            style={{
                              marginTop: 8,
                              fontSize: 11,
                              color: T.purple,
                              background: "rgba(155,127,255,0.08)",
                              padding: "6px 10px",
                              borderRadius: 8,
                              fontStyle: "italic",
                            }}
                          >
                            Tip: {day.tips}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating bubble */}
      <div
        onClick={() => setOpen((o) => !o)}
        style={{
          width: 54,
          height: 54,
          borderRadius: "50%",
          background: open
            ? T.tealDim
            : "linear-gradient(135deg," + T.teal + "," + T.tealDim + ")",
          boxShadow: "0 4px 24px rgba(0,212,170,0.45)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "all 0.22s",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.08)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
        title="SmartPlan AI Assistant"
      >
        {open ? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke={T.bg}
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke={T.bg}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M16 8v5a3 3 0 006 0v-1a10 10 0 10-3.92 7.94" />
          </svg>
        )}
      </div>
    </div>
  );
}
// --- REDUCER ------------------------------------------------------------------
function reducer(state, action) {
  switch (action.type) {
    case "ADD_SUBJECT": {
      const subjects = [...state.subjects, action.payload];
      const attendance = {
        ...state.attendance,
        [action.payload.id]: { attended: 0, total: 0 },
      };
      return { ...state, subjects, attendance };
    }
    case "DEL_SUBJECT": {
      const subjects = state.subjects.filter((s) => s.id !== action.payload);
      const attendance = { ...state.attendance };
      delete attendance[action.payload];
      return { ...state, subjects, attendance };
    }
    case "ADD_TASK":
      return { ...state, tasks: [...state.tasks, action.payload] };
    case "UPDATE_TASK": {
      const tasks = state.tasks.map((t) =>
        t.id === action.payload.id ? { ...t, ...action.payload } : t,
      );
      return { ...state, tasks };
    }
    case "MARK_ATTENDANCE": {
      const { subId, type } = action.payload;
      const key = String(subId);           // always string — matches MongoDB _id strings
      const rec = state.attendance[key] || { attended: 0, total: 0 };
      const attendance = {
        ...state.attendance,
        [key]: {
          attended: rec.attended + (type === "present" ? 1 : 0),
          total: rec.total + 1,
        },
      };
      return { ...state, attendance };
    }
    case "ADD_SESSION":
      return { ...state, sessions: [...state.sessions, action.payload] };
    case "SET_TIMETABLE":
      return { ...state, timetable: action.payload };
    case "SET_REPORT":
      return { ...state, report: action.payload };
    case "SET_RECS":
      return { ...state, aiRecs: action.payload };
    case "SET_CHAT":
      return { ...state, chatHistory: action.payload };
    case "ADD_NOTIF":
      return {
        ...state,
        notifications: [...state.notifications, action.payload],
      };
    case "MARK_NOTIF_READ": {
      const notifications = state.notifications.map((n) =>
        n.id === action.payload ? { ...n, read: true } : n,
      );
      return { ...state, notifications };
    }
    case "MARK_ALL_READ": {
      const notifications = state.notifications.map((n) => ({
        ...n,
        read: true,
      }));
      return { ...state, notifications };
    }
    case "DELETE_NOTIF": {
      const notifications = state.notifications.filter(
        (n) => n.id !== action.payload,
      );
      return { ...state, notifications };
    }
    case "ADD_AI_LOG": {
      const aiLog = [action.payload, ...state.aiLog].slice(0, 50);
      return { ...state, aiLog };
    }
    case "SET_SETTINGS":
      return { ...state, settings: action.payload };
    case "IMPORT_KEY": {
      return { ...state, [action.payload.key]: action.payload.value };
    }
    default:
      return state;
  }
}

// --- ROOT APP -----------------------------------------------------------------
export default function App() {
  // Full-stack integration: auto-load user from JWT localStorage if present
  const jwtUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("sp_user") || "null");
    } catch {
      return null;
    }
  })();
  const [user, setUser] = useState(() => {
    if (jwtUser) return jwtUser;
    return null;
  });
  const [page, setPage] = useState("dashboard");
  const [toasts, setToasts] = useState([]);
  const [appState, setAppState] = useState(() => {
    if (jwtUser) return loadUserData(jwtUser.email) || emptyData();
    return emptyData();
  });
  const appStateRef = useRef(appState);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(getSidebarCollapsed);

  // appDispatch: optimistic local update + background PostgreSQL sync
  function appDispatch(action) {
    setAppState((prev) => {
      const next = reducer(prev, action);
      appStateRef.current = next;
      if (user) saveUserData(user.email, next); // localStorage cache/fallback
      return next;
    });
    syncToBackend(action).catch(e =>
      console.warn("Backend sync failed for", action.type, ":", e.message)
    );
  }

  async function syncToBackend(action) {
    const state = appStateRef.current;
    switch (action.type) {

      case "ADD_SUBJECT": {
        const s = action.payload;
        await api("POST", "/subjects", {
          name: s.name, credits: s.credits,
          req_attendance: s.req, difficulty: s.difficulty,
          color: s.color || "#00D4AA",
        });
        const fresh = await api("GET", "/subjects");
        // MongoDB returns _id; normalise to string id for consistent lookups
        const normSubjects = fresh.map(x => ({
          id: String(x._id || x.id || ""),
          name: x.name,
          credits: x.credits || 3,
          req: x.reqAttendance || x.req_attendance || 75,
          difficulty: x.difficulty || "Medium",
          color: x.color || "#00D4AA",
        }));
        setAppState(prev => {
          // Also rebuild attendance map with new real IDs (add missing subjects with 0)
          const attendance = { ...prev.attendance };
          normSubjects.forEach(sub => {
            if (!attendance[sub.id]) attendance[sub.id] = { attended: 0, total: 0 };
          });
          const next = { ...prev, subjects: normSubjects, attendance };
          appStateRef.current = next;
          if (user) saveUserData(user.email, next);
          return next;
        });
        break;
      }

      case "DEL_SUBJECT":
        await api("DELETE", "/subjects/" + action.payload);
        break;

      case "ADD_TASK": {
        const t = action.payload;
        const sub = state.subjects.find(s => s.name === t.subject);
        const created = await api("POST", "/tasks", {
          title: t.title, notes: t.notes || null, deadline: t.deadline || null,
          priority: t.priority, type: t.type, duration_min: t.duration || 30,
          difficulty: t.difficulty, energy: t.energy,
          subject_id: sub ? sub.id : null,
        });
        if (created && created.id) {
          setAppState(prev => {
            const tasks = prev.tasks.map(x =>
              x.id === t.id ? { ...x, id: created.id, subject_id: created.subject_id } : x
            );
            const next = { ...prev, tasks };
            appStateRef.current = next;
            if (user) saveUserData(user.email, next);
            return next;
          });
        }
        break;
      }

      case "UPDATE_TASK": {
        const { id, status, deadline, priority, rescheduled, rescheduleReason } = action.payload;
        await api("PATCH", "/tasks/" + id, {
          ...(status !== undefined && { status }),
          ...(deadline !== undefined && { deadline }),
          ...(priority !== undefined && { priority }),
          ...(rescheduled !== undefined && { rescheduled }),
          ...(rescheduleReason !== undefined && { reschedule_reason: rescheduleReason }),
        });
        break;
      }

      case "MARK_ATTENDANCE": {
        const { subId, type } = action.payload;
        // subId is already a string ID — use directly as MongoDB subject_id
        await api("POST", "/attendance", {
          subject_id: String(subId),
          date: new Date().toISOString().split("T")[0],
          status: type === "present" ? "present" : "absent",
        });
        // Reload attendance summary from backend so graph reflects real DB state
        try {
          const freshAtt = await api("GET", "/attendance/summary");
          const newAttMap = {};
          state.subjects.forEach(s => { newAttMap[String(s.id)] = { attended: 0, total: 0 }; });
          (freshAtt || []).forEach(r => {
            const k = String(r.id || r._id || "");
            if (k) newAttMap[k] = { attended: Number(r.attended || 0), total: Number(r.total || 0) };
          });
          setAppState(prev => {
            const next = { ...prev, attendance: newAttMap };
            appStateRef.current = next;
            if (user) saveUserData(user.email, next);
            return next;
          });
        } catch (_) {}
        break;
      }

      case "ADD_SESSION": {
        const s = action.payload;
        const sub = state.subjects.find(x => x.name === s.subject);
        const created = await api("POST", "/pomodoro", {
          subject_id: sub ? sub.id : null,
          duration_min: s.duration || 25,
          mode: "focus", completed: true,
        });
        if (created && created.id) {
          setAppState(prev => {
            const sessions = prev.sessions.map(x =>
              x.id === s.id ? { ...x, id: created.id } : x
            );
            const next = { ...prev, sessions };
            appStateRef.current = next;
            if (user) saveUserData(user.email, next);
            return next;
          });
        }
        break;
      }

      case "SET_TIMETABLE":
        await api("POST", "/timetable", {
          date: new Date().toISOString().split("T")[0],
          slots: action.payload,
        });
        break;

      case "ADD_NOTIF": {
        const n = action.payload;
        const cat = (() => {
          const m = (n.msg || "").toLowerCase();
          if (m.includes("task") || m.includes("deadline") || m.includes("overdue") || m.includes("missed")) return "tasks";
          if (m.includes("attend")) return "attendance";
          if (m.includes("ai") || m.includes("timetable") || m.includes("generat")) return "ai";
          if (m.includes("pomodoro") || m.includes("session") || m.includes("focus") || m.includes("study")) return "study";
          return "system";
        })();
        const created = await api("POST", "/notifications", {
          type: n.type || "info", category: cat, message: n.msg,
        });
        if (created && created.id) {
          setAppState(prev => {
            const notifications = prev.notifications.map(x =>
              x.id === n.id ? { ...x, id: created.id } : x
            );
            const next = { ...prev, notifications };
            appStateRef.current = next;
            if (user) saveUserData(user.email, next);
            return next;
          });
        }
        break;
      }

      case "MARK_NOTIF_READ":
        await api("PATCH", "/notifications/" + action.payload + "/read");
        break;

      case "MARK_ALL_READ":
        await api("PATCH", "/notifications/read-all");
        break;

      case "DELETE_NOTIF":
        await api("DELETE", "/notifications/" + action.payload);
        break;

      // ── REPORT ────────────────────────────────────────────────────────────────
      case "SET_REPORT": {
        const rep = action.payload;
        if (!rep) break;
        await api("POST", "/reports/save", { report: rep });
        break;
      }

      // ── AI RECOMMENDATIONS ─────────────────────────────────────────────────
      case "SET_RECS": {
        const recs = action.payload;
        if (!Array.isArray(recs) || recs.length === 0) break;
        // Ensure all items are plain strings before sending
        const cleanRecs = recs.map(r => typeof r === "string" ? r : JSON.stringify(r));
        await api("POST", "/ai/recommendations", { recommendations: cleanRecs });
        break;
      }

      // ── CHAT HISTORY ───────────────────────────────────────────────────────
      case "SET_CHAT": {
        // SET_CHAT replaces the whole history — sync last message if exists
        const msgs = action.payload;
        if (!Array.isArray(msgs) || msgs.length === 0) break;
        // Only save the newest message (the last one added)
        const last = msgs[msgs.length - 1];
        if (last && last.role && last.content) {
          await api("POST", "/ai/chat", { role: last.role, content: last.content });
        }
        break;
      }

      // ── AI LOG ─────────────────────────────────────────────────────────────
      case "ADD_AI_LOG": {
        const entry = action.payload;
        if (!entry || !entry.action) break;
        await api("POST", "/ai/log", { action: entry.action });
        break;
      }

      default:
        break;
    }
  }

  function pushNotif(notif) {
    if (!user) return;
    const n = { id: uid(), ts: Date.now(), read: false, ...notif };
    appDispatch({ type: "ADD_NOTIF", payload: n });
    const toastId = uid();
    setToasts((prev) => [...prev, { id: toastId, ...notif }]);
    setTimeout(
      () => setToasts((prev) => prev.filter((t) => t.id !== toastId)),
      4000,
    );
  }

  function logAI(action) {
    appDispatch({ type: "ADD_AI_LOG", payload: { action, ts: Date.now() } });
  }

  // Smart deadline reminders: 24h, 6h, 1h before
  const deadlineNotifiedRef = useRef(new Set());
  useEffect(() => {
    if (!user) return;
    const iv = setInterval(() => {
      const now = Date.now();
      const tasks = appStateRef.current.tasks || [];
      tasks.forEach((task) => {
        if (task.status !== "pending" || !task.deadline) return;
        const due = new Date(task.deadline + "T23:59:00").getTime();
        const diff = due - now;
        [
          { label: "24h", ms: 24 * 3600000, window: 2 * 60000 },
          { label: "6h", ms: 6 * 3600000, window: 2 * 60000 },
          { label: "1h", ms: 1 * 3600000, window: 2 * 60000 },
        ].forEach(({ label, ms, window: win }) => {
          const key = task.id + "_" + label;
          if (
            !deadlineNotifiedRef.current.has(key) &&
            diff > 0 &&
            diff <= ms + win &&
            diff >= ms - win
          ) {
            deadlineNotifiedRef.current.add(key);
            const n = {
              id: uid(),
              ts: now,
              read: false,
              type: "warn",
              msg:
                '\u26a0\ufe0f Task "' +
                task.title +
                '" is due in ' +
                label +
                "! Priority: " +
                task.priority,
            };
            setAppState((prev) => {
              const next = {
                ...prev,
                notifications: [...(prev.notifications || []), n],
              };
              appStateRef.current = next;
              if (user) saveUserData(user.email, next);
              return next;
            });
            const tid = uid();
            setToasts((prev) => [
              ...prev,
              {
                id: tid,
                type: "warn",
                msg: "Due in " + label + ": " + task.title,
              },
            ]);
            setTimeout(
              () => setToasts((prev) => prev.filter((t) => t.id !== tid)),
              6000,
            );
            playBeep("break");
            // Send deadline reminder email
            if (user) {
              const { subject: dSub, body: dBody } = buildDeadlineEmail(
                user.name,
                task,
                label,
              );
              sendEmail({
                to: user.email,
                toName: user.name,
                subject: dSub,
                body: dBody,
              });
            }
          }
        });
      });
    }, 60000);
    return () => clearInterval(iv);
  }, [user]);

  // 30-minute timetable suggestion after task creation
  const notifiedTasksRef = useRef(new Set());
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      const now = Date.now();
      const tasks = appStateRef.current.tasks || [];
      const newlyTriggered = tasks.filter(
        (task) =>
          task.status === "pending" &&
          task.createdAt &&
          !notifiedTasksRef.current.has(task.id) &&
          now - task.createdAt >= 30 * 60 * 1000 &&
          now - task.createdAt < 32 * 60 * 1000,
      );
      if (newlyTriggered.length === 0) return;

      newlyTriggered.forEach((task) => {
        notifiedTasksRef.current.add(task.id);
        const createdTime = new Date(task.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        const n = {
          id: uid(),
          ts: Date.now(),
          read: false,
          type: "info",
          msg:
            '30 min passed since task "' +
            task.title +
            '" was created at ' +
            createdTime +
            ". Auto-generating your timetable now!",
        };
        setAppState((prev) => {
          const next = {
            ...prev,
            notifications: [...(prev.notifications || []), n],
          };
          appStateRef.current = next;
          if (user) saveUserData(user.email, next);
          return next;
        });
      });

      // Play alert sound
      playBeep("focus");

      // Show toast
      const names = newlyTriggered
        .map((t) => "\u201c" + t.title + "\u201d")
        .join(", ");
      const toastId = uid();
      setToasts((prev) => [
        ...prev,
        {
          id: toastId,
          type: "info",
          msg: "30 min since " + names + " \u2014 auto-generating timetable...",
        },
      ]);
      setTimeout(
        () => setToasts((prev) => prev.filter((t) => t.id !== toastId)),
        8000,
      );

      // Auto-generate timetable using pending tasks
      try {
        const currentState = appStateRef.current;
        const pending = (currentState.tasks || []).filter(
          (t) => t.status === "pending",
        );
        if (pending.length === 0) return;
        const settings = currentState.settings || {};
        const prompt = JSON.stringify({
          tasks: pending.map((t) => ({
            id: t.id,
            title: t.title,
            subject: t.subject,
            priority: t.priority,
            type: t.type,
            duration: t.duration,
            deadline: t.deadline,
          })),
          preferences: {
            preferredTime: settings.preferredTime,
            targetHours: settings.preferredHours,
            goal: settings.studyGoal,
          },
        });
        const raw = await callClaude([
          {
            role: "user",
            content:
              "Generate today's study timetable from this data: " +
              prompt +
              ". Return a JSON array of time blocks: [{time, end, task, subject, type, priority, duration, isBreak}]. Start from current time approx, use HH:MM 24h format. Add short breaks. Apply priority-first ordering. Return ONLY the JSON array, no markdown.",
          },
        ]);
        const clean = raw.replace(/```json|```/g, "").trim();
        const match = clean.match(/\[[\s\S]*?\]/);
        const slots = JSON.parse(match ? match[0] : clean);
        setAppState((prev) => {
          const next = { ...prev, timetable: slots };
          appStateRef.current = next;
          if (user) saveUserData(user.email, next);
          return next;
        });
        const doneToastId = uid();
        setToasts((prev) => [
          ...prev,
          {
            id: doneToastId,
            type: "info",
            msg: "Timetable auto-generated! Check your Dashboard or Timetable page.",
          },
        ]);
        setTimeout(
          () => setToasts((prev) => prev.filter((t) => t.id !== doneToastId)),
          8000,
        );
      } catch (e) {
        const errId = uid();
        setToasts((prev) => [
          ...prev,
          {
            id: errId,
            type: "error",
            msg: "Auto-timetable failed: " + e.message,
          },
        ]);
        setTimeout(
          () => setToasts((prev) => prev.filter((t) => t.id !== errId)),
          6000,
        );
      }
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, [user]);

  // Weekly email report (Sunday evening)
  useEffect(() => {
    if (!user) return;
    const checkWeekly = setInterval(
      () => {
        const now = new Date();
        const isSunday = now.getDay() === 0;
        const isEvening = now.getHours() >= 18 && now.getHours() < 19;
        const lastKey = "sp_weekly_email_" + user.email;
        const lastSent = parseInt(localStorage.getItem(lastKey) || "0");
        const oneWeek = 7 * 24 * 3600000;
        if (isSunday && isEvening && Date.now() - lastSent > oneWeek) {
          const st = appStateRef.current;
          const tasks = st.tasks || [];
          const sessions = st.sessions || [];
          const subjects = st.subjects || [];
          const attendance = st.attendance || {};
          const completed = tasks.filter(
            (t) => t.status === "completed",
          ).length;
          const missed = tasks.filter((t) => t.status === "missed").length;
          const hours = (
            sessions.reduce((a, s) => a + s.duration, 0) / 60
          ).toFixed(1);
          const avgAtt = subjects.length
            ? Math.round(
                subjects.reduce((a, sub) => {
                  const r = attendance[sub.id];
                  return (
                    a + (r && r.total > 0 ? (r.attended / r.total) * 100 : 0)
                  );
                }, 0) / subjects.length,
              )
            : 0;
          const taskScore = (completed / (tasks.length || 1)) * 60;
          const score = Math.round(
            Math.min(100, taskScore + 20 + (avgAtt / 100) * 20),
          );
          const { subject: rSub, body: rBody } = buildWeeklyReportEmail(
            user.name,
            { score, hours, completed, missed, attendance: avgAtt },
          );
          sendEmail({
            to: user.email,
            toName: user.name,
            subject: rSub,
            body: rBody,
          });
          localStorage.setItem(lastKey, String(Date.now()));
        }
      },
      30 * 60 * 1000,
    );
    return () => clearInterval(checkWeekly);
  }, [user]);

  // Daily study reminder (if Pomodoro not started by preferred time)
  useEffect(() => {
    if (!user) return;
    const checkDaily = setInterval(() => {
      const now = new Date();
      const h = now.getHours();
      const settings = appStateRef.current.settings || {};
      const pref = settings.preferredTime || "morning";
      const triggerHour =
        pref === "morning" ? 9 : pref === "afternoon" ? 13 : 19;
      if (h !== triggerHour) return;
      const todaySessions = (appStateRef.current.sessions || []).filter(
        (s) => new Date(s.ts).toDateString() === now.toDateString(),
      );
      if (todaySessions.length === 0) {
        const lastKey =
          "sp_daily_reminder_" + user.email + "_" + now.toDateString();
        if (!localStorage.getItem(lastKey)) {
          localStorage.setItem(lastKey, "1");
          const nid = uid();
          const n = {
            id: nid,
            ts: Date.now(),
            read: false,
            type: "info",
            msg:
              "Your " +
              pref +
              " study window has started. Begin your first focus session!",
          };
          setAppState((prev) => {
            const next = {
              ...prev,
              notifications: [...(prev.notifications || []), n],
            };
            appStateRef.current = next;
            if (user) saveUserData(user.email, next);
            return next;
          });
          const tid = uid();
          setToasts((prev) => [
            ...prev,
            {
              id: tid,
              type: "info",
              msg: "Time to study! Your " + pref + " session window is open.",
            },
          ]);
          setTimeout(
            () => setToasts((prev) => prev.filter((t) => t.id !== tid)),
            8000,
          );
          playBeep("break");
        }
      }
    }, 60 * 1000);
    return () => clearInterval(checkDaily);
  }, [user]);

  async function onLogin(u, data) {
    setUser(u);
    // Try loading fresh data from PostgreSQL first
    const backendData = await loadAllData();
    const merged = backendData
      ? {
          ...emptyData(),
          ...backendData,
          // Preserve AI logs, recs, chat, report, settings from local/login
          aiLog: data?.aiLog || [],
          aiRecs: data?.aiRecs || [],
          chatHistory: data?.chatHistory || [],
          report: data?.report || emptyData().report,
          settings: data?.settings || emptyData().settings,
        }
      : (data || emptyData());
    setAppState(merged);
    appStateRef.current = merged;
    setPage("dashboard");
  }

  // Clear chat from DB when user explicitly resets it
  async function clearChatHistory() {
    appDispatch({ type: "SET_CHAT", payload: [] });
    try { await api("DELETE", "/ai/chat"); } catch (e) { console.warn("Clear chat failed:", e.message); }
  }

  function onLogout() {
    // Clear JWT if running in full-stack mode
    localStorage.removeItem("sp_token");
    localStorage.removeItem("sp_user");
    setUser(null);
    setAppState(emptyData());
    appStateRef.current = emptyData();
    setPage("dashboard");
    // Redirect to login if react-router is available
    try {
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    } catch {}
  }

  const unread = appState.notifications.filter((n) => !n.read).length;

  // Apply theme from settings
  const theme = appState.settings.theme || "deep";
  const themeVars =
    {
      deep: {
        bg: "#080C10",
        surface: "#0D1219",
        card: "#0F1620",
        teal: "#00D4AA",
        tealDim: "#009A7A",
      },
      midnight: {
        bg: "#060818",
        surface: "#0A0F22",
        card: "#0D1328",
        teal: "#5A9EFF",
        tealDim: "#3A7ADF",
      },
      amoled: {
        bg: "#000000",
        surface: "#080808",
        card: "#0D0D0D",
        teal: "#00E5C4",
        tealDim: "#00B89C",
      },
    }[theme] || {};

  const ctxVal = {
    state: appState,
    dispatch: appDispatch,
    user,
    pushNotif,
    logAI,
    clearChatHistory,
  };
  if (!user) return <AuthScreen onLogin={onLogin} />;

  const pages = {
    dashboard: <Dashboard setPage={setPage} />,
    subjects: <Subjects />,
    tasks: <Tasks />,
    attendance: <Attendance />,
    timetable: <Timetable />,
    calendar: <Calendar />,
    pomodoro: <Pomodoro />,
    report: <Report />,
    notifications: <Notifications />,
    profile: <ProfilePage user={user} />,
  };

  return (
    <AppCtx.Provider value={ctxVal}>
      <style>{`
        :root {
          --bg: ${themeVars.bg || T.bg};
          --surface: ${themeVars.surface || T.surface};
          --card: ${themeVars.card || T.card};
          --teal: ${themeVars.teal || T.teal};
          --tealDim: ${themeVars.tealDim || T.tealDim};
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: var(--bg); color: ${T.bone}; font-family: ${T.fontBody}; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: ${T.surface}; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: ${T.borderHover}; }
        input[type=date]::-webkit-calendar-picker-indicator { filter: invert(0.6); }
        select option { background: ${T.surface}; color: ${T.bone}; }
        @keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes pulse { 0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }
        @keyframes dropIn { from { opacity: 0; transform: translateY(-8px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes chatUp { from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
      <ToastContainer toasts={toasts} />
      <Sidebar
        page={page}
        setPage={setPage}
        unread={unread}
        firstName={user.name.split(" ")[0]}
        onLogout={onLogout}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      <TopBar
        user={user}
        unread={unread}
        onNavigate={setPage}
        onLogout={onLogout}
        state={appState}
        dispatch={appDispatch}
        pushNotif={pushNotif}
      />
      <FloatingChatbot />
      <div
        style={{
          marginLeft: sidebarCollapsed ? 64 : 220,
          padding: "72px 36px 36px",
          minHeight: "100vh",
          transition: "margin-left 0.22s cubic-bezier(0.4,0,0.2,1)",
        }}
      >
        {pages[page] || <div style={{ color: T.boneDim }}>Page not found</div>}
      </div>
    </AppCtx.Provider>
  );
}