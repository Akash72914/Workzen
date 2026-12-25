"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { SlideOverBody, SlideOverFooter } from "@/components/ui/SlideOver";
import { getErrorMessage } from "@/services/api";

export function WorkspaceForm({ inDialog = false, onSubmit, readOnly = false, submitLabel, workspace }) {
  const [form, setForm] = useState({
    name: workspace?.name || "",
    description: workspace?.description || "",
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await onSubmit({ name: form.name.trim(), description: form.description.trim() || null });
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  const fields = (
    <>
      {error && <Alert>{error}</Alert>}
      <Input
        label="Workspace name"
        maxLength={100}
        minLength={2}
        name="name"
        onChange={update}
        placeholder="e.g. Product team"
        readOnly={readOnly}
        required
        value={form.name}
      />
      <Textarea
        label="Description"
        maxLength={500}
        name="description"
        onChange={update}
        readOnly={readOnly}
        rows={3}
        value={form.description}
      />
    </>
  );
  const submit = !readOnly && (
    <Button busy={busy} type="submit">
      {submitLabel}
    </Button>
  );

  return (
    <form className={inDialog ? "" : "stack"} onSubmit={handleSubmit}>
      {inDialog ? (
        <>
          <SlideOverBody>{fields}</SlideOverBody>
          <SlideOverFooter>{submit}</SlideOverFooter>
        </>
      ) : (
        <>
          {fields}
          <div>{submit}</div>
        </>
      )}
    </form>
  );
}
