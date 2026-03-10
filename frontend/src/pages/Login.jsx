import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [err, setErr]         = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const { token, user } = await authAPI.login({ email, password });
      login(token, user);
      navigate("/");
    } catch (e) {
      setErr(e.response?.data?.error || "Login failed. Please try again.");
    }
    setLoading(false);
  }

  const T = { teal:"#00D4AA", bone:"#E8DDD0", boneDim:"#A89F94", surface:"#0D1219", card:"#0F1620", border:"#1A2535" };

  return (
    <div style={{ minHeight:"100vh", background:"#080C10", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Plus Jakarta Sans',sans-serif",
      backgroundImage:"radial-gradient(ellipse at 20% 50%,rgba(0,212,170,0.04) 0%,transparent 60%)" }}>
      <div style={{ width:420, background:T.card, border:"1px solid "+T.border, borderRadius:20, padding:"44px 40px", boxShadow:"0 20px 60px rgba(0,0,0,0.4)" }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div style={{ fontFamily:"'Fraunces',serif", fontSize:34, color:T.teal, fontWeight:700, letterSpacing:-1 }}>SmartPlan</div>
          <div style={{ fontSize:13, color:T.boneDim, marginTop:6 }}>AI-powered academic productivity</div>
        </div>
        {err && <div style={{ background:"rgba(255,90,90,0.08)", border:"1px solid #FF5A5A", borderRadius:10, padding:"12px 16px", color:"#FF5A5A", fontSize:13, marginBottom:18 }}>{err}</div>}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom:16 }}>
            <label style={{ fontSize:12, color:T.boneDim, fontWeight:600, display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:0.6 }}>Email</label>
            <input type="email" value={email} placeholder="you@gmail.com" onChange={e=>setEmail(e.target.value)} required
              style={{ width:"100%", background:T.surface, border:"1px solid "+T.border, borderRadius:10, padding:"11px 14px", color:T.bone, fontSize:13, outline:"none" }}
              onFocus={e=>e.target.style.borderColor=T.teal} onBlur={e=>e.target.style.borderColor=T.border} />
          </div>
          <div style={{ marginBottom:24, position:"relative" }}>
            <label style={{ fontSize:12, color:T.boneDim, fontWeight:600, display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:0.6 }}>Password</label>
            <input type={showPwd?"text":"password"} value={password} placeholder="Enter Password"onChange={e=>setPassword(e.target.value)} required
              style={{ width:"100%", background:T.surface, border:"1px solid "+T.border, borderRadius:10, padding:"11px 44px 11px 14px", color:T.bone, fontSize:13, outline:"none" }}
              onFocus={e=>e.target.style.borderColor=T.teal} onBlur={e=>e.target.style.borderColor=T.border} />
            <div onClick={()=>setShowPwd(v=>!v)} style={{ position:"absolute", right:12, top:34, cursor:"pointer", color:T.boneDim }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {showPwd ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></> : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>}
              </svg>
            </div>
          </div>
          <button type="submit" disabled={loading} style={{
            width:"100%", padding:"13px", borderRadius:12, border:"none", cursor: loading ? "not-allowed" : "pointer",
            background: loading ? "#1A2535" : "linear-gradient(135deg,#00D4AA,#009A7A)",
            color:"#080C10", fontWeight:700, fontSize:14, fontFamily:"'Fraunces',serif", transition:"all 0.2s",
          }}>
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>
        <div style={{ textAlign:"center", marginTop:24, fontSize:13, color:T.boneDim }}>
          Don't have an account? <Link to="/register" style={{ color:T.teal, textDecoration:"none", fontWeight:600 }}>Create one</Link>
        </div>
      </div>
    </div>
  );
}
