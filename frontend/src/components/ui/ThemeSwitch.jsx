"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import { useTheme } from "@/components/providers/ThemeProvider";
import styles from "./styles/ThemeSwitch.module.css";

export function ThemeSwitch() {
  const { setTheme, theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      aria-checked={isDark}
      aria-label="Dark theme"
      className={styles.switch}
      onClick={(event) => setTheme(isDark ? "light" : "dark", event.currentTarget)}
      role="switch"
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      type="button"
    >
      <FiSun aria-hidden="true" />
      <FiMoon aria-hidden="true" />
      <span aria-hidden="true" className={styles.thumb}>{isDark ? <FiMoon /> : <FiSun />}</span>
    </button>
  );
}
