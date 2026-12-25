"use client";

import { useState } from "react";
import Link from "next/link";
import { FiArrowLeft, FiEdit2, FiFolder } from "react-icons/fi";
import { ActivityList } from "@/components/activity/ActivityList";
import { LoadError } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { PRIORITY, PROJECT_STATUS } from "@/constants/options";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getProject, getProjectActivities } from "@/services/project.service";
import { getProjectRole } from "@/utils/permissions";
import { CreateProjectDialog } from "../CreateProjectDialog";
import { ProjectOverview } from "./ProjectOverview";
import { ProjectStats } from "./ProjectStats";
import { ProjectTeam } from "./ProjectTeam";
import { ProjectTasks } from "./tasks/ProjectTasks";
import styles from "./styles/ProjectDetailsPage.module.css";

const UNAVAILABLE = {
  400: ["Project not found", "The link is incomplete or no longer valid."],
  403: ["You do not have access to this project", "Ask an owner or admin of the workspace to add you."],
  404: ["Project not found", "It may have been deleted, or it belongs to another workspace."],
};

export function ProjectDetailsPage({ initialTaskId, projectId }) {
  const { user } = useAuth();
  const { canManage, workspace } = useWorkspace();
  const [tab, setTab] = useState(initialTaskId ? "tasks" : "overview");
  const [editing, setEditing] = useState(false);
  const { data: project, error, loading, reload } = useApi(`project:${workspace.id}:${projectId}`, () =>
    getProject(workspace.id, projectId),
  );

  if (loading) return <Loading label="Loading project" rows={4} />;

  const unavailable = UNAVAILABLE[error?.response?.status];

  if (unavailable) {
    return (
      <Card>
        <EmptyState
          action={<Button href="/projects">Back to projects</Button>}
          icon={FiFolder}
          headingLevel={1}
          title={unavailable[0]}
        >
          {unavailable[1]}
        </EmptyState>
      </Card>
    );
  }

  if (!project) return <LoadError error={error} onRetry={reload} />;

  const { canWrite } = getProjectRole({ canManage, project, user });

  return (
    <div className="stack">
      <div className={styles.top}>
        <Link className={styles.back} href="/projects">
          <FiArrowLeft aria-hidden="true" /> Back to projects
        </Link>
        <div className={styles.badges}>
          <Badge dot tone={PROJECT_STATUS[project.status].tone}>{PROJECT_STATUS[project.status].label}</Badge>
          <Badge tone={PRIORITY[project.priority].tone}>{PRIORITY[project.priority].label} priority</Badge>
          {!canWrite && <Badge>View only</Badge>}
        </div>
      </div>

      <PageHeader
        actions={
          canManage && (
            <Button onClick={() => setEditing(true)} variant="secondary">
              <FiEdit2 aria-hidden="true" /> Edit project
            </Button>
          )
        }
        description={project.description || "No description yet."}
        title={project.name}
      />

      <ProjectStats project={project} />

      <div>
        <Segmented
          label="Project sections"
          onChange={setTab}
          options={[
            { label: "Overview", value: "overview" },
            { label: "Tasks", value: "tasks", count: project.totalTasks },
            { label: "Activity", value: "activity" },
          ]}
          value={tab}
        />
      </div>

      {tab === "overview" && (
        <div className={styles.grid}>
          <ProjectOverview project={project} />
          <ProjectTeam onChanged={reload} project={project} />
        </div>
      )}
      {tab === "tasks" && (
        <ProjectTasks canWrite={canWrite} initialTaskId={initialTaskId} onChanged={reload} project={project} />
      )}
      {tab === "activity" && (
        <Card>
          <CardHeader description="Everything that changed in this project." title="Activity history" />
          <ActivityList
            cacheKey={`project-activity:${project.id}`}
            fetchPage={(page) => getProjectActivities(workspace.id, project.id, { page, limit: 20 })}
          />
        </Card>
      )}

      {editing && (
        <CreateProjectDialog initialProject={project} onClose={() => setEditing(false)} onSaved={reload} />
      )}
    </div>
  );
}
