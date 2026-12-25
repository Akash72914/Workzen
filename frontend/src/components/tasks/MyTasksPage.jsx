"use client";

import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiClock, FiList } from "react-icons/fi";
import { TaskList } from "@/components/projects/details/tasks/TaskList";
import { useToast } from "@/components/providers/ToastProvider";
import { LoadError } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { FilterChips } from "@/components/ui/Segmented";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { Toolbar } from "@/components/ui/Toolbar";
import { PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getWorkspaceTasks, updateTask } from "@/services/task.service";
import { getDashboard } from "@/services/workspace.service";
import { today } from "@/utils/format";
import { TaskPanel } from "./TaskPanel";

const PAGE_SIZE = 20;
const SEARCH_DELAY = 300;
const DEFAULT_FILTERS = { search: "", status: "", priority: "", sort: "dueDate" };
const SORT_OPTIONS = [
  { label: "Due date", value: "dueDate" },
  { label: "Priority", value: "priority" },
  { label: "Recently created", value: "recent" },
];

export function MyTasksPage() {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [openTask, setOpenTask] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(filters.search.trim()), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const params = {
    assignee: "me",
    page,
    limit: PAGE_SIZE,
    sort: filters.sort,
    search: search || undefined,
    status: filters.status || undefined,
    priority: filters.priority || undefined,
  };
  const { data, error, loading, reload } = useApi(`my-tasks:${workspace.id}:${JSON.stringify(params)}`, () =>
    getWorkspaceTasks(workspace.id, params),
  );
  const { data: dashboard, reload: reloadSummary } = useApi(`my-summary:${workspace.id}`, () =>
    getDashboard(workspace.id, today()),
  );

  const counts = dashboard?.mine.byStatus || {};
  const hasFilters = Object.keys(DEFAULT_FILTERS).some((key) => filters[key] !== DEFAULT_FILTERS[key]);

  function changeFilters(changes) {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  }

  function refresh() {
    reload();
    reloadSummary();
  }

  async function changeStatus(taskId, status) {
    const task = data?.tasks.find((item) => item.id === taskId);

    try {
      await updateTask(workspace.id, task.project.id, taskId, { status });
    } catch (failure) {
      toast.error(failure);
    }
    refresh();
  }

  return (
    <div className="stack">
      <PageHeader description="The work assigned to you across all projects in this workspace." title="My tasks" />

      <StatGrid label="Task summary">
        <StatCard icon={FiList} label="Assigned to me" value={dashboard?.mine.total ?? 0} />
        <StatCard icon={FiClock} label="In progress" tone="accent" value={counts.IN_PROGRESS ?? 0} />
        <StatCard icon={FiAlertCircle} label="In review" tone="warning" value={counts.REVIEW ?? 0} />
        <StatCard icon={FiCheckCircle} label="Completed" tone="success" value={counts.DONE ?? 0} />
      </StatGrid>

      <Toolbar
        onClear={hasFilters ? () => changeFilters(DEFAULT_FILTERS) : null}
        onSearchChange={(value) => changeFilters({ search: value })}
        search={filters.search}
        searchLabel="Search tasks or projects"
        selects={[
          {
            label: "Filter by priority",
            value: filters.priority,
            options: [{ label: "All priorities", value: "" }, ...PRIORITY_OPTIONS],
            onChange: (priority) => changeFilters({ priority }),
          },
          {
            label: "Sort tasks",
            value: filters.sort,
            options: SORT_OPTIONS,
            onChange: (sort) => changeFilters({ sort }),
          },
        ]}
      />
      <FilterChips
        label="Filter by status"
        onChange={(status) => changeFilters({ status })}
        options={[{ label: "All", value: "" }, ...TASK_STATUS_OPTIONS]}
        value={filters.status}
      />

      {loading && <Loading label="Loading your tasks" rows={4} />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data?.tasks.length === 0 && (
        <Card>
          <EmptyState icon={FiCheckCircle} title={hasFilters ? "No tasks found" : "Nothing assigned to you"}>
            {hasFilters ? "Try changing your filters." : "Tasks appear here as soon as someone assigns one to you."}
          </EmptyState>
        </Card>
      )}
      {data?.tasks.length > 0 && (
        <>
          <TaskList canWrite onOpen={setOpenTask} onStatusChange={changeStatus} showProject tasks={data.tasks} />
          <Pagination onChange={setPage} page={page} totalPages={data.pagination.totalPages} />
        </>
      )}

      {openTask && (
        <TaskPanel
          onChanged={refresh}
          onClose={() => setOpenTask(null)}
          projectId={openTask.project.id}
          taskId={openTask.id}
        />
      )}
    </div>
  );
}
