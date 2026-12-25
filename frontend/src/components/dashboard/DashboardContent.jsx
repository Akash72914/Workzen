"use client";

import { useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiClock, FiFolder, FiPlus } from "react-icons/fi";
import { CreateProjectDialog } from "@/components/projects/CreateProjectDialog";
import { LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Loading } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { BarList, ProgressRing } from "@/components/ui/Progress";
import { StatCard, StatGrid } from "@/components/ui/StatCard";
import { TASK_STATUS_OPTIONS } from "@/constants/options";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getDashboard } from "@/services/workspace.service";
import { today } from "@/utils/format";
import { ActivityFeed } from "./ActivityFeed";
import { MyTasks } from "./MyTasks";
import { RecentProjects } from "./RecentProjects";
import styles from "./styles/DashboardContent.module.css";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}

export function DashboardContent() {
  const { user } = useAuth();
  const { canManage, workspace } = useWorkspace();
  const [creating, setCreating] = useState(false);
  const { data, error, reload } = useApi(`dashboard:${workspace.id}`, () =>
    getDashboard(workspace.id, today()),
  );

  const tasks = data?.tasks;
  const completion = tasks?.total ? Math.round((tasks.completed / tasks.total) * 100) : 0;

  return (
    <div className="stack">
      <PageHeader
        actions={
          canManage && (
            <Button onClick={() => setCreating(true)}>
              <FiPlus aria-hidden="true" /> New project
            </Button>
          )
        }
        description={`Here is what is happening in ${workspace.name}.`}
        title={`${getGreeting()}, ${user.name.split(" ")[0]}`}
      />

      {error && <LoadError error={error} onRetry={reload} />}
      {!data && !error && <Loading label="Loading overview" rows={2} />}

      {data && (
        <StatGrid label="Workspace statistics">
          <StatCard
            icon={FiFolder}
            label="Active projects"
            note={`${data.projects.total} in total`}
            value={data.projects.byStatus.ACTIVE ?? 0}
          />
          <StatCard
            icon={FiCheckCircle}
            label="Tasks completed"
            note={`of ${tasks.total}`}
            tone="success"
            value={tasks.completed}
          />
          <StatCard
            icon={FiClock}
            label="Due in 7 days"
            note={`${tasks.dueToday} due today`}
            tone="warning"
            value={tasks.dueThisWeek}
          />
          <StatCard
            icon={FiAlertCircle}
            label="Overdue"
            note={tasks.overdue ? "Need attention" : "All on track"}
            tone={tasks.overdue ? "danger" : "success"}
            value={tasks.overdue}
          />
        </StatGrid>
      )}

      <div className={styles.grid}>
        <div className={styles.column}>
          <RecentProjects onCreate={canManage ? () => setCreating(true) : null} />
          <ActivityFeed />
        </div>
        <div className={styles.column}>
          {data && (
            <Card>
              <CardHeader description="Across all open projects." title="Task progress" />
              <div className={styles.progress}>
                <ProgressRing label="Completed tasks" size={112} value={completion} />
                <BarList
                  label="Tasks by status"
                  rows={TASK_STATUS_OPTIONS.map(({ label, value }) => ({
                    key: value,
                    label,
                    value: tasks.byStatus[value] ?? 0,
                  }))}
                />
              </div>
            </Card>
          )}
          <MyTasks onChanged={reload} />
        </div>
      </div>

      {creating && <CreateProjectDialog onClose={() => setCreating(false)} />}
    </div>
  );
}
