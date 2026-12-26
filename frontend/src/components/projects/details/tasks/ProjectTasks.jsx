"use client";

import { useRef, useState } from "react";
import { FiColumns, FiList, FiPlus } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { TaskPanel } from "@/components/tasks/TaskPanel";
import { LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Segmented } from "@/components/ui/Segmented";
import { PRIORITY_RANK } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getProjectTasks, updateTask } from "@/services/task.service";
import { KanbanBoard } from "./KanbanBoard";
import { TaskList } from "./TaskList";
import { TaskToolbar } from "./TaskToolbar";

const PAGE_SIZE = 25;
const DEFAULT_FILTERS = { search: "", status: "", priority: "", assignee: "", sortBy: "recent" };

const SORTERS = {
  recent: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  "due-date": (a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"),
  priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
};

export function ProjectTasks({ canWrite, initialTaskId, onChanged, project }) {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [view, setView] = useState("board");
  const savesInProgress = useRef(0);
  // null: closed, { id: null }: new task, { id }: existing task
  const [panel, setPanel] = useState(initialTaskId ? { id: initialTaskId } : null);
  const { data, error, loading, reload, setData } = useApi(`tasks:${project.id}`, () =>
    getProjectTasks(workspace.id, project.id),
  );

  const tasks = data || [];
  const query = filters.search.trim().toLowerCase();
  const filtered = tasks
    .filter(
      (task) =>
        (!query ||
          [task.title, task.description || "", ...task.labels.map((label) => label.name)].some((text) =>
            text.toLowerCase().includes(query),
          )) &&
        (!filters.status || task.status === filters.status) &&
        (!filters.priority || task.priority === filters.priority) &&
        (!filters.assignee || (task.assigneeId ?? "none") === filters.assignee),
    )
    .sort(SORTERS[filters.sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const hasFilters = Object.keys(DEFAULT_FILTERS).some((key) => filters[key] !== DEFAULT_FILTERS[key]);

  function changeFilters(changes) {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  }

  function refresh() {
    reload();
    onChanged();
  }

  async function changeStatus(taskId, status) {
    const previous = tasks.find((task) => task.id === taskId);

    if (!previous || previous.status === status) return;

    const setStatus = (value) =>
      setData((current) => current.map((task) => (task.id === taskId ? { ...task, status: value } : task)));

    // Move the card right away, and back again if the server refuses.
    setStatus(status);
    savesInProgress.current += 1;

    try {
      await updateTask(workspace.id, project.id, taskId, { status });
    } catch (failure) {
      setStatus(previous.status);
      toast.error(failure);
    }

    // Reloading while another card is being saved would move that card back.
    savesInProgress.current -= 1;
    if (savesInProgress.current === 0) refresh();
  }

  const listProps = {
    canWrite,
    onOpen: (task) => setPanel({ id: task.id }),
    onStatusChange: changeStatus,
  };
  const addButton = canWrite && (
    <Button onClick={() => setPanel({ id: null })}>
      <FiPlus aria-hidden="true" /> Add task
    </Button>
  );

  return (
    <div className="stack" style={{ gap: 14 }}>
      <TaskToolbar
        filters={filters}
        members={project.members}
        onChange={changeFilters}
        onClear={hasFilters ? () => changeFilters(DEFAULT_FILTERS) : null}
        showStatus={view === "list"}
      />
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
        <Segmented
          label="Task view"
          onChange={(next) => {
            setView(next);
            // The board already shows every status as a column.
            if (next === "board") changeFilters({ status: "" });
          }}
          options={[
            { label: "Board", value: "board", icon: FiColumns },
            { label: "List", value: "list", icon: FiList },
          ]}
          value={view}
        />
        {addButton}
      </div>

      {loading && <Loading label="Loading tasks" rows={4} />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && (
        <p aria-live="polite" className="sr-only">
          Showing {filtered.length} of {tasks.length} tasks
        </p>
      )}

      {data && view === "board" && <KanbanBoard tasks={filtered} {...listProps} />}
      {data && view === "list" && filtered.length === 0 && (
        <Card>
          <EmptyState icon={FiList} title={tasks.length ? "No tasks found" : "No tasks yet"}>
            {tasks.length ? "Try changing your filters." : "Tasks added to this project appear here."}
          </EmptyState>
        </Card>
      )}
      {data && view === "list" && filtered.length > 0 && (
        <>
          <TaskList
            tasks={filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)}
            {...listProps}
          />
          <Pagination onChange={setPage} page={currentPage} totalPages={totalPages} />
        </>
      )}

      {panel && (
        <TaskPanel
          onChanged={refresh}
          onClose={() => setPanel(null)}
          projectId={project.id}
          taskId={panel.id}
        />
      )}
    </div>
  );
}
