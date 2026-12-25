"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiFolder, FiPlus } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { PRIORITY_RANK } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { deleteProject, getProjects, updateProject } from "@/services/project.service";
import { CreateProjectDialog } from "./CreateProjectDialog";
import { ProjectGrid } from "./ProjectGrid";
import { ProjectList } from "./ProjectList";
import { ProjectToolbar } from "./ProjectToolbar";

const PAGE_SIZE = 12;
const DEFAULT_FILTERS = { search: "", status: "", priority: "", sortBy: "recent" };

const SORTERS = {
  recent: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  "name-asc": (a, b) => a.name.localeCompare(b.name),
  "name-desc": (a, b) => b.name.localeCompare(a.name),
  "progress-high": (a, b) => b.progress - a.progress,
  "progress-low": (a, b) => a.progress - b.progress,
  "due-date": (a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"),
  priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
};

export function ProjectsPage() {
  const { canManage, workspace } = useWorkspace();
  const router = useRouter();
  const toast = useToast();
  const { data, error, loading, reload } = useApi(`projects:${workspace.id}`, () =>
    getProjects(workspace.id),
  );
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [view, setView] = useState("grid");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const projects = data || [];
  const query = filters.search.trim().toLowerCase();
  const filtered = projects
    .filter(
      (project) =>
        (!query ||
          project.name.toLowerCase().includes(query) ||
          (project.description || "").toLowerCase().includes(query)) &&
        // Archived projects only show when they are asked for.
        (filters.status ? project.status === filters.status : project.status !== "ARCHIVED") &&
        (!filters.priority || project.priority === filters.priority),
    )
    .sort(SORTERS[filters.sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = Object.keys(DEFAULT_FILTERS).some((key) => filters[key] !== DEFAULT_FILTERS[key]);

  function changeFilters(changes) {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  }

  async function toggleArchived(project) {
    const isArchived = project.status === "ARCHIVED";

    try {
      await updateProject(workspace.id, project.id, { status: isArchived ? "ACTIVE" : "ARCHIVED" });
      toast.success(`${project.name} was ${isArchived ? "restored" : "archived"}.`);
      reload();
    } catch (failure) {
      toast.error(failure);
    }
  }

  const actions = {
    canManage,
    onOpen: (project) => router.push(`/projects/${project.id}`),
    onEdit: (project) => setEditing(project),
    onArchive: toggleArchived,
    onDelete: (project) => setDeleting(project),
  };
  const createButton = canManage && (
    <Button onClick={() => setEditing({})}>
      <FiPlus aria-hidden="true" /> Create project
    </Button>
  );

  return (
    <div className="stack">
      <PageHeader
        actions={createButton}
        description={`Manage and track all projects in ${workspace.name}.`}
        title="Projects"
      />

      {loading && <Loading label="Loading projects" rows={4} />}
      {error && <LoadError error={error} onRetry={reload} />}

      {data && projects.length === 0 && (
        <Card>
          <EmptyState action={createButton} icon={FiFolder} title="No projects yet">
            {canManage
              ? "Create the first project to start planning work."
              : "Projects appear here once an owner or admin adds you to one."}
          </EmptyState>
        </Card>
      )}

      {projects.length > 0 && (
        <>
          <ProjectToolbar
            filters={filters}
            onChange={changeFilters}
            onClear={hasFilters ? () => changeFilters(DEFAULT_FILTERS) : null}
            onViewChange={setView}
            view={view}
          />
          <p aria-live="polite" className="sr-only">{filtered.length} projects found</p>
          {visible.length === 0 ? (
            <Card>
              <EmptyState icon={FiFolder} title="No projects found">
                Try adjusting your search or filters.
              </EmptyState>
            </Card>
          ) : view === "grid" ? (
            <ProjectGrid actions={actions} projects={visible} />
          ) : (
            <ProjectList actions={actions} projects={visible} />
          )}
          <Pagination onChange={setPage} page={currentPage} totalPages={totalPages} />
        </>
      )}

      {editing && (
        <CreateProjectDialog
          initialProject={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
      {deleting && (
        <ConfirmDialog
          confirmLabel="Delete project"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteProject(workspace.id, deleting.id);
            toast.success(`${deleting.name} was deleted.`);
            reload();
          }}
          title={`Delete ${deleting.name}?`}
        >
          Its {deleting.totalTasks} tasks and all comments are deleted too. This cannot be undone. Archive the project
          instead if you may need it later.
        </ConfirmDialog>
      )}
    </div>
  );
}
