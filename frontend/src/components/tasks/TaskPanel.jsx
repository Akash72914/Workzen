"use client";

import { useState } from "react";
import { FiTrash2 } from "react-icons/fi";
import { ActivityItems } from "@/components/activity/ActivityList";
import { useToast } from "@/components/providers/ToastProvider";
import { Alert, LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Loading } from "@/components/ui/EmptyState";
import { FormRow, Input, Select, Textarea } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { SlideOver, SlideOverBody, SlideOverFooter } from "@/components/ui/SlideOver";
import { PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from "@/constants/options";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getErrorMessage } from "@/services/api";
import { getProject } from "@/services/project.service";
import { createTask, deleteTask, getTask, getTaskActivities, updateTask } from "@/services/task.service";
import { toDay } from "@/utils/format";
import { getProjectRole } from "@/utils/permissions";
import { TaskComments } from "./TaskComments";

// Shows, edits or creates (taskId = null) a task. It loads what it needs, so any
// page can open it with just the two IDs.
export function TaskPanel({ onChanged, onClose, projectId, taskId }) {
  const { user } = useAuth();
  const { canManage, workspace } = useWorkspace();
  const [tab, setTab] = useState("details");
  const { data, error, loading, reload } = useApi(`panel:${projectId}:${taskId}`, async () => {
    const [project, task] = await Promise.all([
      getProject(workspace.id, projectId),
      taskId ? getTask(workspace.id, projectId, taskId) : null,
    ]);

    return { project, task };
  }, { cached: false });

  const canWrite = data ? getProjectRole({ canManage, project: data.project, user }).canWrite : false;
  const task = data?.task;

  return (
    <SlideOver
      description={data?.project.name}
      onClose={onClose}
      title={taskId ? task?.title || "Task" : "New task"}
    >
      {!data && (
        <SlideOverBody>
          {loading ? <Loading label="Loading task" rows={5} /> : <LoadError error={error} onRetry={reload} />}
        </SlideOverBody>
      )}
      {data && task && (
        <div style={{ padding: "0 22px 14px" }}>
          <Segmented
            label="Task sections"
            onChange={setTab}
            options={[
              { label: "Details", value: "details" },
              { label: "Comments", value: "comments", count: task.commentCount },
              { label: "History", value: "history" },
            ]}
            value={tab}
          />
        </div>
      )}
      {data && (
        // Hidden instead of removed, so that unsaved edits survive a look at the comments.
        <div hidden={tab !== "details"} style={tab === "details" ? { display: "contents" } : undefined}>
          <TaskForm
            canWrite={canWrite}
            onChanged={onChanged}
            onClose={onClose}
            project={data.project}
            task={task}
          />
        </div>
      )}
      {tab === "comments" && (
        <TaskComments
          canWrite={canWrite}
          onChanged={() => {
            reload();
            onChanged();
          }}
          projectId={projectId}
          taskId={taskId}
        />
      )}
      {tab === "history" && <TaskHistory projectId={projectId} taskId={taskId} />}
    </SlideOver>
  );
}

function TaskForm({ canWrite, onChanged, onClose, project, task }) {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const [initial] = useState({
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || "TODO",
    priority: task?.priority || "MEDIUM",
    assigneeId: task?.assigneeId || "",
    startDate: toDay(task?.startDate),
    dueDate: toDay(task?.dueDate),
    labels: (task?.labels || []).map((label) => label.name).join(", "),
  });
  const [form, setForm] = useState(initial);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const members = project.members.map((member) => member.user);
  // Finished tasks keep their assignee, even after that person left the project.
  if (task?.assignee && !members.some((member) => member.id === task.assigneeId)) {
    members.push(task.assignee);
  }

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();

    const details = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      status: form.status,
      priority: form.priority,
      assigneeId: form.assigneeId || null,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
      labels: form.labels.split(",").map((label) => label.trim()).filter(Boolean),
    };
    // Send only what was edited, so that a colleague's change is not undone.
    const changes = Object.fromEntries(
      Object.entries(details).filter(([field]) => form[field] !== initial[field]),
    );

    if (task && Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    setBusy(true);
    setError(null);

    try {
      if (task) {
        await updateTask(workspace.id, project.id, task.id, changes);
      } else {
        await createTask(workspace.id, project.id, {
          ...details,
          description: details.description ?? undefined,
        });
      }
      toast.success(task ? "Task updated." : "Task created.");
      onChanged();
      onClose();
    } catch (failure) {
      setError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <SlideOverBody>
        {error && <Alert>{error}</Alert>}
        {!canWrite && <Alert tone="info">You can view this task, but not change it.</Alert>}
        <fieldset className="stack" disabled={!canWrite} style={{ gap: 16, margin: 0, padding: 0, border: 0 }}>
          <Input
            label="Title"
            maxLength={150}
            minLength={3}
            name="title"
            onChange={update}
            placeholder="e.g. Write the release notes"
            required
            value={form.title}
          />
          <Textarea label="Description" maxLength={1000} name="description" onChange={update} rows={5} value={form.description} />
          <FormRow>
            <Select label="Status" name="status" onChange={update} options={TASK_STATUS_OPTIONS} value={form.status} />
            <Select label="Priority" name="priority" onChange={update} options={PRIORITY_OPTIONS} value={form.priority} />
          </FormRow>
          <Select
            hint="Only members of this project can be assigned."
            label="Assignee"
            name="assigneeId"
            onChange={update}
            options={[
              { label: "Unassigned", value: "" },
              ...members.map((member) => ({ label: member.name, value: member.id })),
            ]}
            value={form.assigneeId}
          />
          <FormRow>
            <Input label="Start date" name="startDate" onChange={update} type="date" value={form.startDate} />
            <Input label="Due date" min={form.startDate || undefined} name="dueDate" onChange={update} type="date" value={form.dueDate} />
          </FormRow>
          <Input
            hint="Separate labels with commas."
            label="Labels"
            name="labels"
            onChange={update}
            placeholder="frontend, bug"
            value={form.labels}
          />
        </fieldset>
      </SlideOverBody>
      {canWrite && (
        <SlideOverFooter>
          {task && (
            <Button onClick={() => setDeleting(true)} style={{ marginRight: "auto" }} variant="danger">
              <FiTrash2 aria-hidden="true" /> Delete
            </Button>
          )}
          <Button onClick={onClose} variant="secondary">Cancel</Button>
          <Button busy={busy} type="submit">{task ? "Save changes" : "Create task"}</Button>
        </SlideOverFooter>
      )}
      {deleting && (
        <ConfirmDialog
          confirmLabel="Delete task"
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteTask(workspace.id, project.id, task.id);
            toast.success("Task deleted.");
            onChanged();
            onClose();
          }}
          title="Delete this task?"
        >
          “{task.title}” and its comments are deleted. This cannot be undone.
        </ConfirmDialog>
      )}
    </form>
  );
}

function TaskHistory({ projectId, taskId }) {
  const { workspace } = useWorkspace();
  const { data, error, loading, reload } = useApi(`history:${taskId}`, () =>
    getTaskActivities(workspace.id, projectId, taskId),
  );

  return (
    <SlideOverBody>
      {loading && <Loading label="Loading history" />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && <ActivityItems activities={data} linked={false} />}
    </SlideOverBody>
  );
}
