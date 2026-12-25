"use client";

import { FiAlertCircle, FiCheckCircle, FiList, FiUsers } from "react-icons/fi";
import { LoadError } from "@/components/ui/Alert";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { BarList } from "@/components/ui/Progress";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { PRIORITY_OPTIONS, PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS } from "@/constants/options";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getProjects } from "@/services/project.service";
import { getDashboard } from "@/services/workspace.service";
import { today } from "@/utils/format";
import styles from "./styles/ReportsPage.module.css";

const toRows = (options, counts) =>
  options.map(({ label, value }) => ({ key: value, label, value: counts[value] ?? 0 }));

export function ReportsPage() {
  const { workspace } = useWorkspace();
  const { data, error, loading, reload } = useApi(`reports:${workspace.id}`, async () => {
    const [report, projects] = await Promise.all([
      getDashboard(workspace.id, today()),
      getProjects(workspace.id),
    ]);

    return { ...report, projectList: projects.filter((project) => project.status !== "ARCHIVED") };
  });

  return (
    <div className="stack">
      <PageHeader
        description="Based on the projects you can open. Task figures leave out archived projects."
        title="Reports"
      />
      {loading && <Loading label="Loading reports" rows={5} />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && (
        <>
          <StatGrid label="Summary">
            <StatCard icon={FiList} label="Total tasks" value={data.tasks.total} />
            <StatCard
              icon={FiCheckCircle}
              label="Completion"
              suffix="%"
              tone="success"
              value={data.tasks.total ? Math.round((data.tasks.completed / data.tasks.total) * 100) : 0}
            />
            <StatCard
              icon={FiAlertCircle}
              label="Overdue"
              tone={data.tasks.overdue ? "danger" : "success"}
              value={data.tasks.overdue}
            />
            <StatCard icon={FiUsers} label="Members" tone="accent" value={data.memberCount} />
          </StatGrid>

          <div className={styles.grid}>
            <Card>
              <CardHeader description="Where work currently stands." title="Tasks by status" />
              <BarList label="Tasks by status" rows={toRows(TASK_STATUS_OPTIONS, data.tasks.byStatus)} />
            </Card>
            <Card>
              <CardHeader description="Tasks that are not done yet." title="Open tasks by priority" />
              <BarList
                label="Open tasks by priority"
                rows={toRows([...PRIORITY_OPTIONS].reverse(), data.tasks.openByPriority)}
              />
            </Card>
            <Card>
              <CardHeader description="Every project you can open." title="Projects by status" />
              <BarList
                label="Projects by status"
                rows={toRows(PROJECT_STATUS_OPTIONS, data.projects.byStatus)}
              />
            </Card>
            <Card>
              <CardHeader description="Open tasks per person." title="Workload" />
              {data.workload.length ? (
                <BarList
                  label="Open tasks per person"
                  rows={data.workload.map((person) => ({
                    key: person.userId ?? "unassigned",
                    label: person.name,
                    value: person.open,
                    note: `${person.done} done`,
                  }))}
                />
              ) : (
                <EmptyState title="No tasks yet" />
              )}
            </Card>
            <Card className={styles.wide}>
              <CardHeader description="Share of tasks completed, in percent." title="Project progress" />
              {data.projectList.length ? (
                <BarList
                  label="Project progress in percent"
                  max={100}
                  rows={data.projectList.map((project) => ({
                    key: project.id,
                    label: project.name,
                    value: project.progress,
                    note: `${project.completedTasks} of ${project.totalTasks}`,
                  }))}
                />
              ) : (
                <EmptyState title="No projects yet" />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
