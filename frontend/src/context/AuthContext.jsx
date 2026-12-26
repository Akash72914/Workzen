"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { clearApiCache } from "@/hooks/useApi";
import { setSessionExpiredHandler } from "@/services/api";
import * as authService from "@/services/auth.service";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status: loading | ready | error. A null user with "ready" means signed out.
  const [state, setState] = useState({ status: "loading", user: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearApiCache();
      setState({ status: "ready", user: null });
    });

    let active = true;

    authService.getProfile().then(
      (user) => active && setState({ status: "ready", user }),
      (error) =>
        active &&
        setState({
          status: error.response?.status === 401 ? "ready" : "error",
          user: null,
        }),
    );

    return () => {
      active = false;
    };
  }, [attempt]);

  const setUser = (user) => setState({ status: "ready", user });

  const value = {
    ...state,
    setUser,
    retry: () => {
      setState({ status: "loading", user: null });
      setAttempt((current) => current + 1);
    },
    login: async (credentials) => {
      const user = await authService.login(credentials);
      clearApiCache();
      setUser(user);
    },
    logout: async () => {
      await authService.logout();
      clearApiCache();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) throw new Error("useAuth must be used inside AuthProvider");

  return context;
}
