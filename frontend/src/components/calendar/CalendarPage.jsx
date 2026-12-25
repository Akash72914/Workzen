"use client";

import { useState } from "react";
import Link from "next/link";
import { FiChevronLeft, FiChevronRight, FiFolder } from "react-icons/fi";
import { TaskPanel } from "@/components/tasks/TaskPanel";
import { LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getProjects } from "@/services/project.service";
import { getWorkspaceTasks } from "@/services/task.service";
import { addDays, formatDay, toDay, today } from "@/utils/format";
import styles from "./styles/CalendarPage.module.css";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PAGE_SIZE = 200;

// Whole weeks, starting on Monday, that cover the month of "YYYY-MM".
function getMonthDays(month) {
  const first = `${month}-01`;
  const offset = (new Date(`${first}T00:00:00`).getDay() + 6) % 7;
  const start = addDays(first, -offset);
  const [year, number] = month.split("-").map(Number);
  const length = new Date(year, number, 0).getDate();
  const weeks = Math.ceil((offset + length) / 7);

  return Array.from({ length: weeks * 7 }, (_, index) => addDays(start, index));
}

function shiftMonth(month, amount) {
  const [year, number] = month.split("-").map(Number);
  return toDay(new Date(year, number - 1 + amount, 1)).slice(0, 7);
}

async function getAllTasks(workspaceId, params) {
  const tasks = [];
  let page = 1;
  let totalPages;

  do {
    const result = await getWorkspaceTasks(workspaceId, { ...params, page, limit: PAGE_SIZE });
    tasks.push(...result.tasks);
    totalPages = result.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);

  return tasks;
}

export function CalendarPage() {
  const { workspace } = useWorkspace();
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [scope, setScope] = useState("all");
  const [openTask, setOpenTask] = useState(null);
  const days = getMonthDays(month);
  const now = today();

  const { data, error, loading, reload } = useApi(
    `calendar:${workspace.id}:${month}:${scope}`,
    async () => {
      const [tasks, projects] = await Promise.all([
        getAllTasks(workspace.id, {
          dueFrom: days[0],
          dueTo: days.at(-1),
          assignee: scope === "mine" ? "me" : undefined,
        }),
        getProjects(workspace.id),
      ]);

      return { tasks, projects: projects.filter((project) => project.status !== "ARCHIVED") };
    },
  );

  const itemsOn = (day) => ({
    projects: (data?.projects || []).filter((project) => toDay(project.dueDate) === day),
    tasks: (data?.tasks || []).filter((task) => toDay(task.dueDate) === day),
  });

  return (
    <div className="stack">
      <PageHeader description="Task and project deadlines from your workspace." title="Calendar" />

      <div className={styles.toolbar}>
        <div className={styles.month}>
          <Button aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))} size="icon" variant="secondary">
            <FiChevronLeft aria-hidden="true" />
          </Button>
          <h2 aria-live="polite">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</h2>
          <Button aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))} size="icon" variant="secondary">
            <FiChevronRight aria-hidden="true" />
          </Button>
          <Button onClick={() => setMonth(now.slice(0, 7))} size="small" variant="ghost">Today</Button>
        </div>
        <Segmented
          label="Whose tasks"
          onChange={setScope}
          options={[{ label: "Everyone", value: "all" }, { label: "Mine", value: "mine" }]}
          value={scope}
        />
      </div>

      {error && <LoadError error={error} onRetry={reload} />}

      <div aria-busy={loading} className={`glass ${styles.calendar}`}>
        <div aria-hidden="true" className={styles.weekdays}>
          {WEEKDAYS.map((weekday) => <span className="section-label" key={weekday}>{weekday}</span>)}
        </div>
        <ol className={styles.days}>
          {days.map((day) => {
            const { projects, tasks } = itemsOn(day);
            const isEmpty = projects.length + tasks.length === 0;

            return (
              <li
                aria-current={day === now ? "date" : undefined}
                className={`${styles.day} ${day.startsWith(month) ? "" : styles.outside} ${isEmpty ? styles.emptyDay : ""} ${day === now ? styles.today : ""}`}
                key={day}
              >
                <time dateTime={day}>
                  <span className={styles.number}>{Number(day.slice(8))}</span>
                  <span className={styles.longDate}>{formatDay(day, { weekday: "long", day: "numeric", month: "long" })}</span>
                </time>
                {projects.map((project) => (
                  <Link className={`${styles.item} ${styles.project}`} href={`/projects/${project.id}`} key={project.id} title={`Project due: ${project.name}`}>
                    <FiFolder aria-hidden="true" />
                    <span><span className="sr-only">Project due: </span>{project.name}</span>
                  </Link>
                ))}
                {tasks.map((task) => (
                  <button
                    className={`${styles.item} ${task.status === "DONE" ? styles.done : ""} ${day < now && task.status !== "DONE" ? styles.overdue : ""}`}
                    key={task.id}
                    onClick={() => setOpenTask(task)}
                    title={`${task.title} · ${task.project.name}`}
                    type="button"
                  >
                    <span>{task.title}</span>
                  </button>
                ))}
              </li>
            );
          })}
        </ol>
        {data && data.tasks.length + data.projects.filter((project) => days.includes(toDay(project.dueDate))).length === 0 && (
          <p className={styles.nothing} role="status">Nothing is due in this period.</p>
        )}
      </div>

      {openTask && (
        <TaskPanel
          onChanged={reload}
          onClose={() => setOpenTask(null)}
          projectId={openTask.project.id}
          taskId={openTask.id}
        />
      )}
    </div>
  );
}
