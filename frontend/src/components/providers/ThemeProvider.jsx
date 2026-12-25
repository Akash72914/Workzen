"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { paintFrom } from "@/utils/paintTransition";

const ThemeContext = createContext(null);
const STORAGE_KEY = "workzen-theme";
const listeners = new Set();

// The inline script in layout.js sets data-theme before the first paint.
const getSnapshot = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const getServerSnapshot = () => "light";

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  listeners.forEach((listener) => listener());
}

// The new theme spreads from `origin`, by default the control that was just used.
function setTheme(theme, origin = document.activeElement || document.body) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The selected theme still applies in this tab when storage is unavailable.
  }
  if (theme !== getSnapshot()) paintFrom(origin, () => flushSync(() => applyTheme(theme)));
}

function subscribe(listener) {
  // Keeps other open tabs in step.
  const handleStorage = (event) => {
    if (event.key === STORAGE_KEY && ["light", "dark"].includes(event.newValue)) applyTheme(event.newValue);
  };

  listeners.add(listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo(() => ({ setTheme, theme }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
