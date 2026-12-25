"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api";
import { register } from "@/services/auth.service";
import styles from "./styles/Auth.module.css";

export function AuthForm({ active, mode, onSwitch, query }) {
  const isRegister = mode === "register";
  const otherMode = isRegister ? "login" : "register";
  const { login } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef(null);
  const wasActive = useRef(active);

  // The link that was clicked is covered now, so move the focus to the new form.
  useEffect(() => {
    if (active && !wasActive.current) headingRef.current.focus({ preventScroll: true });
    wasActive.current = active;
  }, [active]);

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

  return (
    <section className={`glass page-enter ${styles.card} ${active ? "" : styles.covered}`} inert={!active}>
      <h1 ref={headingRef} tabIndex={-1}>{isRegister ? "Create your account" : "Welcome back"}</h1>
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
        <Link
          href={`/${otherMode}${query}`}
          onNavigate={(event) => {
            event.preventDefault();
            setError(null);
            onSwitch(otherMode);
          }}
        >
          {isRegister ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
