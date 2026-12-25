import { useState } from "react";
import { FiArrowUpRight, FiCheck, FiCheckCircle } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { TaskPanel } from "@/components/tasks/TaskPanel";
import { LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getWorkspaceTasks, updateTask } from "@/services/task.service";
import { describeDue } from "@/utils/format";
import styles from "./styles/MyTasks.module.css";

// The next open tasks assigned to the signed-in user, by due date.
export function MyTasks({ onChanged }) {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const [openTask, setOpenTask] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const { data, error, loading, reload } = useApi(`my-next-tasks:${workspace.id}`, () =>
    getWorkspaceTasks(workspace.id, { assignee: "me", sort: "dueDate", limit: 50 }),
  );
  const tasks = (data?.tasks || []).filter((task) => task.status !== "DONE").slice(0, 6);

  function refresh() {
    reload();
    onChanged();
  }

  async function complete(task) {
    setSavingId(task.id);

    try {
      await updateTask(workspace.id, task.project.id, task.id, { status: "DONE" });
      toast.success(`“${task.title}” is done.`);
      refresh();
    } catch (failure) {
      toast.error(failure);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <Card aria-labelledby="my-tasks-heading">
      <CardHeader
        action={
          <Button href="/tasks" size="small" variant="ghost">
            View all <FiArrowUpRight aria-hidden="true" />
          </Button>
        }
        description="Your next steps, by due date."
        title="My tasks"
        titleId="my-tasks-heading"
      />
      {loading && <Loading label="Loading your tasks" />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && tasks.length === 0 && (
        <EmptyState icon={FiCheckCircle} title="You are all caught up">
          Open tasks assigned to you will appear here.
        </EmptyState>
      )}
      <ul className={styles.list}>
        {tasks.map((task) => {
          const due = describeDue(task);

          return (
            <li key={task.id}>
              <button
                aria-label={`Mark “${task.title}” as done`}
                className={styles.check}
                disabled={savingId === task.id}
                onClick={() => complete(task)}
                type="button"
              >
                <FiCheck aria-hidden="true" />
              </button>
              <button className={styles.open} onClick={() => setOpenTask(task)} type="button">
                <strong>{task.title}</strong>
                <small>{task.project.name}</small>
              </button>
              <span className={`${styles.due} ${styles[due.tone]}`}>{due.label}</span>
            </li>
          );
        })}
      </ul>
      {openTask && (
        <TaskPanel
          onChanged={refresh}
          onClose={() => setOpenTask(null)}
          projectId={openTask.project.id}
          taskId={openTask.id}
        />
      )}
    </Card>
  );
}
