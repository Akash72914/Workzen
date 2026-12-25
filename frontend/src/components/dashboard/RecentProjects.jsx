import Link from "next/link";
import { FiArrowUpRight, FiFolder, FiPlus } from "react-icons/fi";
import { LoadError } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/Progress";
import { PROJECT_STATUS } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getProjects } from "@/services/project.service";
import { getInitials } from "@/utils/format";
import styles from "./styles/RecentProjects.module.css";

export function RecentProjects({ onCreate }) {
  const { workspace } = useWorkspace();
  const { data, error, loading, reload } = useApi(`projects:${workspace.id}`, () =>
    getProjects(workspace.id),
  );
  const projects = (data || [])
    .filter((project) => project.status !== "ARCHIVED")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  return (
    <Card aria-labelledby="recent-projects-heading">
      <CardHeader
        action={
          <Button href="/projects" size="small" variant="ghost">
            View all <FiArrowUpRight aria-hidden="true" />
          </Button>
        }
        description="Keep an eye on your team’s work."
        title="Recent projects"
        titleId="recent-projects-heading"
      />
      {loading && <Loading label="Loading projects" />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && projects.length === 0 && (
        <EmptyState
          action={
            onCreate && (
              <Button onClick={onCreate}>
                <FiPlus aria-hidden="true" /> Create project
              </Button>
            )
          }
          icon={FiFolder}
          title="No projects yet"
        >
          {onCreate
            ? "Create the first project to start planning work."
            : "Projects appear here once you are added to one."}
        </EmptyState>
      )}
      <div className={styles.list}>
        {projects.map((project) => (
          <Link className={styles.row} href={`/projects/${project.id}`} key={project.id}>
            <span aria-hidden="true" className={`bg-brand-gradient-soft ${styles.mark}`}>
              {getInitials(project.name)}
            </span>
            <span className={styles.info}>
              <strong>{project.name}</strong>
              <small>
                {project.completedTasks} of {project.totalTasks} tasks done
              </small>
            </span>
            <span className={styles.progress}>
              <ProgressBar label={`${project.name} progress`} value={project.progress} />
              <small className="tabular">{project.progress}%</small>
            </span>
            <Badge tone={PROJECT_STATUS[project.status].tone}>
              {PROJECT_STATUS[project.status].label}
            </Badge>
          </Link>
        ))}
      </div>
    </Card>
  );
}
