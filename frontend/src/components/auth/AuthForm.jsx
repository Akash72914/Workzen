"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input, PasswordInput } from "@/components/ui/Field";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api";
import { register } from "@/services/auth.service";
import styles from "./styles/Auth.module.css";

const EMPTY = { name: "", email: "", password: "" };

function validate(form, isRegister, emailInput) {
  const errors = {};

  if (isRegister && !form.name.trim()) errors.name = "Enter your full name.";
  if (!form.email) errors.email = "Enter your email address.";
  else if (emailInput.validity.typeMismatch) errors.email = "Enter a valid email address, like you@company.com.";
  if (!form.password) errors.password = isRegister ? "Choose a password." : "Enter your password.";
  else if (isRegister && form.password.length < 8) errors.password = "Use at least 8 characters.";

  return errors;
}

export function AuthForm({ active, mode, onSwitch, query }) {
  const isRegister = mode === "register";
  const otherMode = isRegister ? "login" : "register";
  const { login } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef(null);
  const wasActive = useRef(active);

  // The link that was clicked is covered now, so move the focus to the new form.
  useEffect(() => {
    if (active && !wasActive.current) headingRef.current.focus({ preventScroll: true });
    wasActive.current = active;
  }, [active]);

  function update({ target: { name, value } }) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  function clearMessages() {
    setError(null);
    setFieldErrors({});
    setShowResetHelp(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearMessages();

    const { elements } = event.currentTarget;
    const invalid = validate(form, isRegister, elements.email);
    const [firstInvalid] = Object.keys(invalid);

    if (firstInvalid) {
      setFieldErrors(invalid);
      elements[firstInvalid].focus();
      return;
    }

    setBusy(true);

    try {
      if (isRegister) await register(form);
      await login({ email: form.email, password: form.password });
    } catch (failure) {
      setError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <section className={`glass-strong page-enter ${styles.card} ${active ? "" : styles.covered}`} inert={!active}>
      <h1 ref={headingRef} tabIndex={-1}>{isRegister ? "Create your account" : "Welcome back"}</h1>
      <p className={styles.subtitle}>
        {isRegister ? "It takes less than a minute." : "Sign in to continue to your workspace."}
      </p>

      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        {error && <Alert>{error}</Alert>}
        {isRegister && (
          <Input
            aria-required="true"
            autoComplete="name"
            error={fieldErrors.name}
            label="Full name"
            maxLength={100}
            name="name"
            onChange={update}
            value={form.name}
          />
        )}
        <Input
          aria-required="true"
          autoComplete="email"
          error={fieldErrors.email}
          label="Email address"
          name="email"
          onChange={update}
          placeholder="you@company.com"
          type="email"
          value={form.email}
        />
        <PasswordInput
          action={
            !isRegister && (
              <button
                aria-expanded={showResetHelp}
                className={styles.forgot}
                onClick={() => setShowResetHelp(!showResetHelp)}
                type="button"
              >
                Forgot password?
              </button>
            )
          }
          aria-required="true"
          autoComplete={isRegister ? "new-password" : "current-password"}
          error={fieldErrors.password}
          hint={isRegister ? "Use at least 8 characters." : undefined}
          label="Password"
          name="password"
          onChange={update}
          value={form.password}
        />
        {/* There is no reset route yet: it needs a mail service on the server. */}
        {showResetHelp && (
          <Alert tone="info">
            Resetting a password online isn’t available yet. Please contact the person who manages Workzen for your team.
          </Alert>
        )}
        <Button busy={busy} className={styles.submit} type="submit">
          {isRegister ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className={styles.switch}>
        {isRegister ? "Already have an account?" : "New to Workzen?"}{" "}
        <Link
          href={`/${otherMode}${query}`}
          onNavigate={(event) => {
            event.preventDefault();
            clearMessages();
            onSwitch(otherMode);
          }}
        >
          {isRegister ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
