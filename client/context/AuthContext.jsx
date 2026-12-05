"use client";

import { createContext, useContext, useEffect, useState } from "react";
import api from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const token = window.localStorage.getItem("token");
      const savedUser = window.localStorage.getItem("user");

      if (savedUser) {
        try {
          if (active) setUser(JSON.parse(savedUser));
        } catch {
          window.localStorage.removeItem("user");
        }
      }

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");
        if (active) {
          setUser(data.user);
          window.localStorage.setItem("user", JSON.stringify(data.user));
        }
      } catch (error) {
        if (error.response?.status === 401) {
          window.localStorage.removeItem("token");
          window.localStorage.removeItem("user");
          if (active) setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, []);

  function saveSession(token, nextUser) {
    window.localStorage.setItem("token", token);
    window.localStorage.setItem("user", JSON.stringify(nextUser));
    setUser(nextUser);
  }

  async function login(credentials) {
    const { data } = await api.post("/auth/login", credentials);
    saveSession(data.token, data.user);
    return data.user;
  }

  async function register(details) {
    const { data } = await api.post("/auth/register", details);
    saveSession(data.token, data.user);
    return data.user;
  }

  function logout() {
    window.localStorage.removeItem("token");
    window.localStorage.removeItem("user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
