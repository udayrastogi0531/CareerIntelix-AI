import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api } from "../api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("career_copilot_token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("career_copilot_user");
    if (!saved) {
      return null;
    }
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem("career_copilot_user");
      return null;
    }
  });

  const setSession = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem("career_copilot_token", nextToken);
    localStorage.setItem("career_copilot_user", JSON.stringify(nextUser));
  }, []);

  const login = useCallback(async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    setSession(data.user, data.token);
  }, [setSession]);

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/auth/signup", payload);
    if (data.token && data.user) {
      setSession(data.user, data.token);
    }
    return data;
  }, [setSession]);

  const logout = useCallback(() => {
    setToken("");
    setUser(null);
    localStorage.removeItem("career_copilot_token");
    localStorage.removeItem("career_copilot_user");
  }, []);

  const checkVerificationStatus = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await api.get("/profile");
      if (data.profile) {
        let verified = data.profile.isVerified;
        setUser((prev) => {
          const updatedUser = { ...(prev || {}), isVerified: verified };
          localStorage.setItem("career_copilot_user", JSON.stringify(updatedUser));
          return updatedUser;
        });
        return verified;
      }
    } catch (err) {
      console.error("Failed to check verification status", err);
    }
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout,
      setSession,
      checkVerificationStatus
    }),
    [token, user, login, register, logout, setSession, checkVerificationStatus]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};

export const useOptionalAuth = () => useContext(AuthContext) || { user: null, isAuthenticated: false };
