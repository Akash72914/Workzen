"use client";

import { startTransition, useEffect, useOptimistic } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AuthForm } from "./AuthForm";
import { FullPageState } from "./FullPageState";
import styles from "./styles/Auth.module.css";

// Only paths on this site are followed, so a crafted link cannot send a person
// who just signed in to another website.
function safePath(next) {
  return /^\/(?![/\\])/.test(next || "") ? next : "/";
}

// Sign-up is on the left, sign-in on the right. The Workzen card covers the one
// that is not in use and slides across when people switch.
export function AuthScreen() {
  const { retry, status, user } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get("next");
  // Optimistic, so that the card moves at once and does not wait for the route.
  const [mode, setMode] = useOptimistic(usePathname() === "/register" ? "register" : "login");
  const target = safePath(next);
  const query = next ? `?next=${encodeURIComponent(target)}` : "";

  useEffect(() => {
    if (user) router.replace(target);
  }, [router, target, user]);

  if (status === "error") return <FullPageState onRetry={retry} />;
  if (status === "loading" || user) return <FullPageState loading />;

  function switchTo(nextMode) {
    startTransition(() => {
      setMode(nextMode);
      router.push(`/${nextMode}${query}`);
    });
  }

  return (
    <main className={styles.page}>
      <section className={`glass-dark ${styles.stage} ${mode === "register" ? styles.stageRight : ""}`}>
        <span className={styles.brand}>
          <span aria-hidden="true" className={`bg-brand-gradient ${styles.mark}`}>W</span>
          Workzen
        </span>
        <div>
          <p className={styles.headline}>A calmer way to move your team’s work forward.</p>
          <p>Plan projects, share the work and see what is due next, all in one place.</p>
        </div>
      </section>

      <AuthForm active={mode === "register"} mode="register" onSwitch={switchTo} query={query} />
      <AuthForm active={mode === "login"} mode="login" onSwitch={switchTo} query={query} />
    </main>
  );
}
