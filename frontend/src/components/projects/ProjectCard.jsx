import Link from "next/link";
import { FiCalendar, FiCheckCircle } from "react-icons/fi";
import { AvatarStack } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Progress";
import { PRIORITY, PROJECT_STATUS } from "@/constants/options";
import { formatDay } from "@/utils/format";
import { ProjectActions } from "./ProjectActions";
import styles from "./styles/ProjectCard.module.css";

export function ProjectCard({ actions, project }) {
  const status = PROJECT_STATUS[project.status];
  const priority = PRIORITY[project.priority];

  return (
    <Card as="article" className={styles.card} interactive>
      <div className={styles.top}>
        <div className={styles.badges}>
          <Badge dot tone={status.tone}>{status.label}</Badge>
          <Badge tone={priority.tone}>{priority.label}</Badge>
        </div>
        <ProjectActions actions={actions} project={project} />
      </div>

      <div className={styles.body}>
        <div className={styles.info}>
          <h2>
            <Link href={`/projects/${project.id}`}>{project.name}</Link>
          </h2>
          <p>{project.description || "No description yet."}</p>
        </div>
        <ProgressRing label={`${project.name} progress`} size={64} value={project.progress} />
      </div>

      <div className={styles.footer}>
        <span>
          <FiCheckCircle aria-hidden="true" /> {project.completedTasks}/{project.totalTasks} tasks
        </span>
        {project.dueDate && (
          <span>
            <FiCalendar aria-hidden="true" /> {formatDay(project.dueDate)}
          </span>
        )}
        <AvatarStack label="Project members" names={project.members.map((member) => member.user.name)} />
      </div>
    </Card>
  );
}
