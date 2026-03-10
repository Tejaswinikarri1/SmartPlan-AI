import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../services/api";

export default function Register() {
  const navigate = useNavigate();
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [err, setErr]         = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  function strength(p) {
    let s = 0;
    if (p.length >= 8) s++; if (/[A-Z]/.test(p)) s++; if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++; if (p.length >= 12) s++;
    return s;
  }
  const s = strength(password);
  const sColors = ["#5A534C","#FF5A5A","#F5A623","#F5A623","#00D4AA","#4AD66D"];
  const sLabels = ["","Weak","Fair","Good","Strong","Very Strong"];

  async function handleSubmit(e) {
    e.preventDefault();
    setErr("");
    if (password !== confirm) { setErr("Passwords do not match."); return; }
    setLoading(true);
    try {
      await authAPI.register({ name, email, password });
      setSuccess(`Account created! A welcome email has been sent to ${email}. You can now sign in.`);
      setTimeout(() => navigate("/login"), 3000);
    } catch (e) {
      const errs = e.response?.data?.errors;
      setErr(errs ? errs[0].msg : e.response?.data?.error || "Registration failed.");
    }
    setLoading(false);
  }

  const T = { teal:"#00D4AA", bone:"#E8DDD0", boneDim:"#A89F94", surface:"#0D1219", card:"#0F1620", border:"#1A2535" };

  return (
    <div style={{ minHeight:"100vh", background:"#080C10", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
      <div style={{ width:460, background:T.card, border:"1px solid "+T.border, borderRadius:20, padding:"44px 40px", boxShadow:"0 20px 60px rgba(0,0,0,0.4)" }}>
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <div style={{ fontFamily:"'Fraunces',serif", fontSize:34, color:T.teal, fontWeight:700, letterSpacing:-1 }}>SmartPlan</div>
          <div style={{ fontSize:13, color:T.boneDim, marginTop:6 }}>Create your free account</div>
        </div>

        {success && <div style={{ background:"rgba(74,214,109,0.08)", border:"1px solid #4AD66D", borderRadius:10, padding:"12px 16px", color:"#4AD66D", fontSize:13, marginBottom:18 }}>{success}</div>}
        {err    && <div style={{ background:"rgba(255,90,90,0.08)", border:"1px solid #FF5A5A", borderRadius:10, padding:"12px 16px", color:"#FF5A5A", fontSize:13, marginBottom:18 }}>{err}</div>}

        <form onSubmit={handleSubmit}>
          {[
  { label:"Full Name", val:name, set:setName, type:"text", placeholder:"Your full name" },
  { label:"Email", val:email, set:setEmail, type:"email", placeholder:"Enter your mail" },
].map(f => (
  <div key={f.label} style={{ marginBottom:16 }}>
    
    <label
      style={{
        fontSize:12,
        color:T.boneDim,
        fontWeight:600,
        display:"block",
        marginBottom:6,
        textTransform:"uppercase",
        letterSpacing:0.6
      }}
    >
      {f.label}
    </label>

    <input
      type={f.type}
      value={f.val}
      placeholder={f.placeholder}
      onChange={e => f.set(e.target.value)}
      required
      style={{
        width:"100%",
        background:T.surface,
        border:"1px solid "+T.border,
        borderRadius:10,
        padding:"11px 14px",
        color:T.bone,
        fontSize:13,
        outline:"none"
      }}
      onFocus={e=>e.target.style.borderColor=T.teal}
      onBlur={e=>e.target.style.borderColor=T.border}
    />

  </div>
))}

          <div style={{ marginBottom:10, position:"relative" }}>
            <label style={{ fontSize:12, color:T.boneDim, fontWeight:600, display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:0.6 }}>Password</label>
            <input type={showPwd?"text":"password"} value={password} placeholder="Enter Password" onChange={e=>setPassword(e.target.value)} required
              style={{ width:"100%", background:T.surface, border:"1px solid "+T.border, borderRadius:10, padding:"11px 44px 11px 14px", color:T.bone, fontSize:13, outline:"none" }}
              onFocus={e=>e.target.style.borderColor=T.teal} onBlur={e=>e.target.style.borderColor=T.border} />
            <div onClick={()=>setShowPwd(v=>!v)} style={{ position:"absolute", right:12, top:34, cursor:"pointer", color:T.boneDim }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {showPwd ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></> : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>}
              </svg>
            </div>
            {password && (
              <div style={{ marginTop:8 }}>
                <div style={{ display:"flex", gap:4, marginBottom:4 }}>
                  {[1,2,3,4,5].map(i => <div key={i} style={{ flex:1, height:3, borderRadius:2, background: i <= s ? sColors[s] : T.border, transition:"background 0.3s" }} />)}
                </div>
                <div style={{ fontSize:11, color:sColors[s] }}>{sLabels[s]}</div>
              </div>
            )}
          </div>

          <div style={{ marginBottom:24, position:"relative" }}>
            <label style={{ fontSize:12, color:T.boneDim, fontWeight:600, display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:0.6 }}>Confirm Password</label>
            <input type={showConfirm?"text":"password"} value={confirm} placeholder="Re-Enter Password" onChange={e=>setConfirm(e.target.value)} required
              style={{ width:"100%", background:T.surface, border:"1px solid "+(confirm && confirm !== password ? "#FF5A5A" : confirm && confirm === password ? "#4AD66D" : T.border), borderRadius:10, padding:"11px 44px 11px 14px", color:T.bone, fontSize:13, outline:"none" }}
              onFocus={e=>e.target.style.borderColor=T.teal} onBlur={e=>{ if(!confirm)e.target.style.borderColor=T.border }} />
            <div onClick={()=>setShowConfirm(v=>!v)} style={{ position:"absolute", right:12, top:34, cursor:"pointer", color:T.boneDim }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {showConfirm ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></> : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>}
              </svg>
            </div>
            {confirm && <div style={{ fontSize:11, marginTop:5, color: confirm === password ? "#4AD66D" : "#FF5A5A" }}>{confirm === password ? "Passwords match" : "Passwords do not match"}</div>}
          </div>

          <button type="submit" disabled={loading} style={{
            width:"100%", padding:"13px", borderRadius:12, border:"none", cursor: loading ? "not-allowed" : "pointer",
            background: loading ? "#1A2535" : "linear-gradient(135deg,#00D4AA,#009A7A)",
            color:"#080C10", fontWeight:700, fontSize:14, fontFamily:"'Fraunces',serif",
          }}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>
        <div style={{ textAlign:"center", marginTop:20, fontSize:13, color:T.boneDim }}>
          Already have an account? <Link to="/login" style={{ color:T.teal, textDecoration:"none", fontWeight:600 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
