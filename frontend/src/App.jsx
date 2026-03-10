import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import SmartPlanApp from "./pages/SmartPlanApp.jsx";
import Login    from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{
      minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center",
      background:"#080C10", color:"#00D4AA", fontFamily:"'IBM Plex Mono',monospace", fontSize:13,
      flexDirection:"column", gap:16
    }}>
      <div style={{ fontFamily:"'Fraunces',serif", fontSize:28, fontWeight:700, letterSpacing:-1 }}>SmartPlan</div>
      <div style={{ width:36, height:36, border:"3px solid #1A2535", borderTop:"3px solid #00D4AA", borderRadius:"50%", animation:"spin 0.9s linear infinite" }}/>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login"    element={user ? <Navigate to="/" replace /> : <Login />}    />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route path="/*" element={
        <ProtectedRoute>
          <SmartPlanApp />
        </ProtectedRoute>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
