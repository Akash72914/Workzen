"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api";
import { register } from "@/services/auth.service";
import { FullPageState } from "./FullPageState";
import styles from "./styles/Auth.module.css";

// Only paths on this site are followed, so a crafted link cannot send a person
// who just signed in to another website.
function safePath(next) {
  return /^\/(?![/\\])/.test(next || "") ? next : "/";
}

export function AuthForm({ mode, next }) {
  const isRegister = mode === "register";
  const { login, retry, status, user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const target = safePath(next);

  useEffect(() => {
    if (user) router.replace(target);
  }, [router, target, user]);

  if (status === "error") return <FullPageState onRetry={retry} />;
  if (status === "loading" || user) return <FullPageState loading />;

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      if (isRegister) await register(form);
      await login({ email: form.email, password: form.password });
    } catch (failure) {
      setError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  const query = next ? `?next=${encodeURIComponent(target)}` : "";

  return (
    <main className={styles.page}>
      <section className={`glass-dark ${styles.stage}`}>
        <span className={styles.brand}>
          <span aria-hidden="true" className={`bg-brand-gradient ${styles.mark}`}>W</span>
          Workzen
        </span>
        <div>
          <p className={styles.headline}>A calmer way to move your team’s work forward.</p>
          <p>Plan projects, share the work and see what is due next, all in one place.</p>
        </div>
      </section>

      <section className={`glass ${styles.card} page-enter`}>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className={styles.subtitle}>
          {isRegister ? "It takes less than a minute." : "Sign in to continue to your workspace."}
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error && <Alert>{error}</Alert>}
          {isRegister && (
            <Input autoComplete="name" label="Full name" maxLength={100} name="name" onChange={update} required value={form.name} />
          )}
          <Input autoComplete="email" label="Email" name="email" onChange={update} required type="email" value={form.email} />
          <Input
            autoComplete={isRegister ? "new-password" : "current-password"}
            hint={isRegister ? "Use at least 8 characters." : undefined}
            label="Password"
            minLength={isRegister ? 8 : undefined}
            name="password"
            onChange={update}
            required
            type="password"
            value={form.password}
          />
          <Button busy={busy} type="submit">
            {isRegister ? "Create account" : "Sign in"}
          </Button>
        </form>

        <p className={styles.switch}>
          {isRegister ? "Already have an account?" : "New to Workzen?"}{" "}
          <Link href={isRegister ? `/login${query}` : `/register${query}`}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
