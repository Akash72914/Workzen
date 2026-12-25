import { Card, CardHeader } from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Progress";
import { formatDay } from "@/utils/format";
import styles from "./styles/ProjectDetailsPage.module.css";

export function ProjectOverview({ project }) {
  const managers = project.members.filter((member) => member.role === "MANAGER");
  const details = [
    [managers.length > 1 ? "Managers" : "Manager", managers.map((member) => member.user.name).join(", ") || "Not set"],
    ["Start date", formatDay(project.startDate)],
    ["Due date", formatDay(project.dueDate)],
    ["Created", formatDay(project.createdAt)],
  ];

  return (
    <Card>
      <CardHeader description="Basic information about this project." title="Project overview" />
      <div className={styles.progress}>
        <ProgressRing label="Overall project progress" value={project.progress} />
        <p>
          {project.totalTasks
            ? `${project.completedTasks} of ${project.totalTasks} tasks completed`
            : "Progress appears once the project has tasks."}
        </p>
      </div>
      <dl className={styles.details}>
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
