"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/providers/ToastProvider";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormRow, Input, Select, Textarea } from "@/components/ui/Field";
import { SlideOver, SlideOverBody, SlideOverFooter } from "@/components/ui/SlideOver";
import { PRIORITY_OPTIONS, PROJECT_STATUS_OPTIONS } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getErrorMessage } from "@/services/api";
import { createProject, updateProject } from "@/services/project.service";
import { toDay } from "@/utils/format";

// Creates a project, or edits the one passed as initialProject.
export function CreateProjectDialog({ initialProject = null, onClose, onSaved }) {
  const isEditing = Boolean(initialProject);
  const { workspace } = useWorkspace();
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({
    name: initialProject?.name || "",
    description: initialProject?.description || "",
    status: initialProject?.status || "PLANNING",
    priority: initialProject?.priority || "MEDIUM",
    startDate: toDay(initialProject?.startDate),
    dueDate: toDay(initialProject?.dueDate),
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const details = {
      ...form,
      description: form.description.trim() || null,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
    };

    try {
      if (isEditing) {
        await updateProject(workspace.id, initialProject.id, details);
        toast.success("Project updated.");
        onSaved?.();
        onClose();
      } else {
        const project = await createProject(workspace.id, details);
        toast.success(`${project.name} was created.`);
        onClose();
        router.push(`/projects/${project.id}`);
      }
    } catch (failure) {
      setError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <SlideOver
      description={isEditing ? "Update your project information." : `Set up a new project in ${workspace.name}.`}
      onClose={onClose}
      title={isEditing ? "Edit project" : "Create project"}
    >
      <form onSubmit={handleSubmit}>
        <SlideOverBody>
          {error && <Alert>{error}</Alert>}
          <Input
            label="Project name"
            maxLength={100}
            minLength={3}
            name="name"
            onChange={update}
            placeholder="e.g. Website redesign"
            required
            value={form.name}
          />
          <Textarea
            label="Description"
            maxLength={500}
            name="description"
            onChange={update}
            placeholder="What is this project about?"
            value={form.description}
          />
          <FormRow>
            <Select label="Status" name="status" onChange={update} options={PROJECT_STATUS_OPTIONS} value={form.status} />
            <Select label="Priority" name="priority" onChange={update} options={PRIORITY_OPTIONS} value={form.priority} />
          </FormRow>
          <FormRow>
            <Input label="Start date" name="startDate" onChange={update} type="date" value={form.startDate} />
            <Input label="Due date" min={form.startDate || undefined} name="dueDate" onChange={update} type="date" value={form.dueDate} />
          </FormRow>
          {!isEditing && (
            <Alert tone="info">You become the project manager. Add teammates from the project page.</Alert>
          )}
        </SlideOverBody>
        <SlideOverFooter>
          <Button onClick={onClose} variant="secondary">Cancel</Button>
          <Button busy={busy} type="submit">{isEditing ? "Save changes" : "Create project"}</Button>
        </SlideOverFooter>
      </form>
    </SlideOver>
  );
}
