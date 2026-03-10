import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 30000,
});

// Attach JWT from localStorage
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem("sp_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Auto-logout on 401
api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem("sp_token");
      localStorage.removeItem("sp_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: d  => api.post("/auth/register", d).then(r => r.data),
  login:    d  => api.post("/auth/login",    d).then(r => r.data),
  me:       () => api.get("/auth/me").then(r => r.data),
};

// ── Subjects ──────────────────────────────────────────────────────────────────
export const subjectsAPI = {
  list:   ()  => api.get("/subjects").then(r => r.data),
  create: d   => api.post("/subjects", d).then(r => r.data),
  update: (id,d) => api.patch(`/subjects/${id}`, d).then(r => r.data),
  remove: id  => api.delete(`/subjects/${id}`).then(r => r.data),
  attendanceSummary: () => api.get("/attendance/summary").then(r => r.data),
};

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const tasksAPI = {
  list:    params => api.get("/tasks", { params }).then(r => r.data),
  create:  d      => api.post("/tasks", d).then(r => r.data),
  update:  (id,d) => api.patch(`/tasks/${id}`, d).then(r => r.data),
  remove:  id     => api.delete(`/tasks/${id}`).then(r => r.data),
  subtasks: id    => api.get(`/tasks/${id}/subtasks`).then(r => r.data),
  updateSubtask: (taskId,subId,d) => api.patch(`/tasks/${taskId}/subtasks/${subId}`, d).then(r => r.data),
};

// ── Attendance ────────────────────────────────────────────────────────────────
export const attendanceAPI = {
  list:    () => api.get("/attendance").then(r => r.data),
  mark:    d  => api.post("/attendance", d).then(r => r.data),
  summary: () => api.get("/attendance/summary").then(r => r.data),
};

// ── Pomodoro ──────────────────────────────────────────────────────────────────
export const pomodoroAPI = {
  list:   ()  => api.get("/pomodoro").then(r => r.data),
  log:    d   => api.post("/pomodoro", d).then(r => r.data),
  stats:  ()  => api.get("/pomodoro/stats").then(r => r.data),
};

// ── Timetable ─────────────────────────────────────────────────────────────────
export const timetableAPI = {
  get:      date => api.get("/timetable", { params: { date } }).then(r => r.data),
  generate: ()   => api.post("/ai/timetable").then(r => r.data),
  clear:    date => api.delete("/timetable", { params: { date } }).then(r => r.data),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notifAPI = {
  list:        params => api.get("/notifications", { params }).then(r => r.data),
  markRead:    id     => api.patch(`/notifications/${id}/read`).then(r => r.data),
  markAllRead: ()     => api.patch("/notifications/read-all").then(r => r.data),
  snooze:      (id,until) => api.patch(`/notifications/${id}/snooze`, { until }).then(r => r.data),
  remove:      id     => api.delete(`/notifications/${id}`).then(r => r.data),
  bulkDelete:  body   => api.delete("/notifications", { data: body }).then(r => r.data),
};

// ── Chat ──────────────────────────────────────────────────────────────────────
export const chatAPI = {
  history:    ()       => api.get("/chat/history").then(r => r.data),
  send:       (message,history) => api.post("/chat/message", { message, history }).then(r => r.data),
  clearHistory: ()     => api.delete("/chat/history").then(r => r.data),
};

// ── AI ────────────────────────────────────────────────────────────────────────
export const aiAPI = {
  generateTimetable: ()     => api.post("/ai/timetable").then(r => r.data),
  generateStudyPlan: body   => api.post("/ai/study-plan", body).then(r => r.data),
  studyPlans:        ()     => api.get("/ai/study-plans").then(r => r.data),
  log:               ()     => api.get("/ai/log").then(r => r.data),
};

// ── Users / Settings ─────────────────────────────────────────────────────────
export const usersAPI = {
  profile:        ()  => api.get("/users/profile").then(r => r.data),
  settings:       ()  => api.get("/users/settings").then(r => r.data),
  updateSettings: d   => api.patch("/users/settings", d).then(r => r.data),
};

// ── Reports ───────────────────────────────────────────────────────────────────
export const reportsAPI = {
  weekly: () => api.get("/reports/weekly").then(r => r.data),
};

export default api;
