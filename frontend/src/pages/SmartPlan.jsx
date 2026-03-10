/**
 * SmartPlan.jsx
 *
 * This is the full SmartPlan application UI.
 * The complete self-contained component lives in the same file you've already
 * been building (SmartPlan.jsx at the project root for the React artifact).
 *
 * In the full-stack project we wire it to the real backend via the API service.
 * The component accepts an `onLogout` prop from App.jsx so the auth flow works.
 *
 * NOTE FOR DEVELOPERS:
 *   Copy the contents of /SmartPlan.jsx (the 4000+ line artifact) into this file,
 *   then replace the localStorage-based auth and data functions with the API calls
 *   from ../services/api.js.
 *
 *   A lightweight wrapper is provided below that:
 *     1. Loads all data from the backend on mount
 *     2. Persists mutations via the API
 *     3. Renders the full UI
 *
 * Quick-start (paste the artifact):
 *   - Remove the export default function App() at the bottom of the artifact
 *   - Remove the AuthScreen component (login/register are now separate pages)
 *   - Remove localStorage helpers (loadUsers / saveUsers / loadUserData / saveUserData)
 *   - Replace callClaude() calls with imports from ../services/api.js where needed
 */

import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  subjectsAPI, tasksAPI, attendanceAPI,
  pomodoroAPI, notifAPI, usersAPI, chatAPI, aiAPI,
} from "../services/api";

// ─── Minimal loading shell while data fetches ─────────────────────────────────
export default function SmartPlan() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const T = {
    bg:"#080C10", teal:"#00D4AA", bone:"#E8DDD0", boneDim:"#A89F94",
    card:"#0F1620", border:"#1A2535", fontHead:"'Fraunces',serif", fontMono:"'IBM Plex Mono',monospace",
  };

  const loadAll = useCallback(async () => {
    try {
      const [subjects, tasks, attSummary, pomStats, notifications, settings] = await Promise.all([
        subjectsAPI.list(),
        tasksAPI.list(),
        attendanceAPI.summary(),
        pomodoroAPI.stats(),
        notifAPI.list(),
        usersAPI.settings(),
      ]);
      setData({ subjects, tasks, attSummary, pomStats, notifications, settings });
    } catch (e) {
      setError("Failed to load your data. Please refresh.");
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  if (loading) return (
    <div style={{ minHeight:"100vh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:16 }}>
      <div style={{ fontFamily:T.fontHead, fontSize:28, color:T.teal, fontWeight:700, letterSpacing:-1 }}>SmartPlan</div>
      <div style={{ width:40, height:40, border:"3px solid "+T.border, borderTop:"3px solid "+T.teal, borderRadius:"50%", animation:"spin 0.9s linear infinite" }} />
      <div style={{ fontFamily:T.fontMono, fontSize:11, color:T.boneDim }}>Loading your workspace...</div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (error) return (
    <div style={{ minHeight:"100vh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:12 }}>
      <div style={{ color:"#FF5A5A", fontSize:14 }}>{error}</div>
      <button onClick={loadAll} style={{ padding:"10px 24px", background:T.teal, border:"none", borderRadius:10, cursor:"pointer", fontWeight:700, color:T.bg }}>Retry</button>
    </div>
  );

  // ──────────────────────────────────────────────────────────────────────────
  // Render the full SmartPlan UI
  // Paste your SmartPlan artifact component here, passing:
  //   user={user}  initialData={data}  onLogout={handleLogout}
  //   apiHandlers={{ subjectsAPI, tasksAPI, attendanceAPI, pomodoroAPI, notifAPI, usersAPI, chatAPI, aiAPI }}
  // ──────────────────────────────────────────────────────────────────────────

  return (
    <div style={{ minHeight:"100vh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:20, padding:40 }}>
      <div style={{ fontFamily:T.fontHead, fontSize:32, color:T.teal, fontWeight:700, letterSpacing:-1 }}>SmartPlan</div>
      <div style={{ fontFamily:T.fontMono, fontSize:12, color:T.boneDim, textAlign:"center", maxWidth:480, lineHeight:1.7 }}>
        Welcome back, <strong style={{color:T.bone}}>{user.name}</strong>!<br />
        Your data is loaded. Paste the SmartPlan artifact component into this file to render the full app.
      </div>
      <div style={{ display:"flex", gap:16, flexWrap:"wrap", justifyContent:"center" }}>
        {[
          { label:`${data.subjects.length} Subjects`,      color:"#00D4AA" },
          { label:`${data.tasks.length} Tasks`,            color:"#4A9EFF" },
          { label:`${data.notifications.length} Notifs`,   color:"#9B7FFF" },
          { label:`${data.pomStats.total_sessions} Sessions`, color:"#4AD66D" },
        ].map(s => (
          <div key={s.label} style={{ padding:"14px 20px", background:T.card, border:"1px solid "+T.border, borderRadius:12, textAlign:"center" }}>
            <div style={{ fontFamily:T.fontHead, fontSize:22, color:s.color, fontWeight:700 }}>{s.label.split(" ")[0]}</div>
            <div style={{ fontSize:11, color:T.boneDim, marginTop:3 }}>{s.label.split(" ")[1]}</div>
          </div>
        ))}
      </div>
      <button onClick={handleLogout} style={{ padding:"10px 24px", background:"transparent", border:"1px solid #1A2535", borderRadius:10, cursor:"pointer", color:T.boneDim, fontSize:13 }}>Logout</button>
    </div>
  );
}
