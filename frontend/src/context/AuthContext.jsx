import { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from "../services/api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(() => JSON.parse(localStorage.getItem("sp_user") || "null"));
  const [token,   setToken]   = useState(() => localStorage.getItem("sp_token") || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      authAPI.me()
        .then(u => setUser(u))
        .catch(() => logout())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  function login(tokenVal, userVal) {
    localStorage.setItem("sp_token", tokenVal);
    localStorage.setItem("sp_user",  JSON.stringify(userVal));
    setToken(tokenVal);
    setUser(userVal);
  }

  function logout() {
    localStorage.removeItem("sp_token");
    localStorage.removeItem("sp_user");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthCtx.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  return useContext(AuthCtx);
}
