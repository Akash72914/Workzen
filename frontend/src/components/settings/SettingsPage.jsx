"use client";

import { useState } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api";
import { changePassword, updateProfile } from "@/services/auth.service";
import { formatDay } from "@/utils/format";
import { WorkspaceSettings } from "./WorkspaceSettings";
import styles from "./styles/SettingsPage.module.css";

export function SettingsPage() {
  const [tab, setTab] = useState("account");

  return (
    <div className="stack">
      <PageHeader description="Your account, preferences and this workspace." title="Settings" />
      <div>
        <Segmented
          label="Settings section"
          onChange={setTab}
          options={[
            { label: "Account", value: "account" },
            { label: "Preferences", value: "preferences" },
            { label: "Workspace", value: "workspace" },
          ]}
          value={tab}
        />
      </div>
      <div className={styles.content}>
        {tab === "account" && (
          <>
            <ProfileCard />
            <PasswordCard />
          </>
        )}
        {tab === "preferences" && <PreferencesCard />}
        {tab === "workspace" && <WorkspaceSettings />}
      </div>
    </div>
  );
}

function ProfileCard() {
  const { setUser, user } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      setUser(await updateProfile({ name }));
      toast.success("Profile updated.");
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader description={`Member since ${formatDay(user.createdAt)}.`} title="Profile" />
      <form className="stack" onSubmit={handleSubmit}>
        {error && <Alert>{error}</Alert>}
        <Input
          autoComplete="name"
          label="Full name"
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          required
          value={name}
        />
        <Input hint="Your email address is how you sign in and cannot be changed." label="Email" readOnly value={user.email} />
        <div>
          <Button busy={busy} disabled={!name.trim() || name === user.name} type="submit">Save profile</Button>
        </div>
      </form>
    </Card>
  );
}

const EMPTY_PASSWORDS = { currentPassword: "", newPassword: "", confirmation: "" };

function PasswordCard() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.newPassword !== form.confirmation) {
      setError("The new passwords do not match.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm(EMPTY_PASSWORDS);
      toast.success("Password changed. Other devices were signed out.");
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader description="Changing it signs you out on every other device." title="Password" />
      <form className="stack" onSubmit={handleSubmit}>
        {error && <Alert>{error}</Alert>}
        <Input autoComplete="current-password" label="Current password" name="currentPassword" onChange={update} required type="password" value={form.currentPassword} />
        <Input autoComplete="new-password" hint="Use at least 8 characters." label="New password" minLength={8} name="newPassword" onChange={update} required type="password" value={form.newPassword} />
        <Input autoComplete="new-password" label="Repeat new password" name="confirmation" onChange={update} required type="password" value={form.confirmation} />
        <div>
          <Button busy={busy} type="submit">Change password</Button>
        </div>
      </form>
    </Card>
  );
}

function PreferencesCard() {
  const { setTheme, theme } = useTheme();

  return (
    <Card>
      <CardHeader description="Saved in this browser." title="Theme" />
      <Segmented
        label="Theme"
        onChange={(next) => setTheme(next)}
        options={[
          { label: "Light", value: "light" },
          { label: "Dark", value: "dark" },
        ]}
        value={theme}
      />
    </Card>
  );
}
