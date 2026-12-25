import { ActivityList } from "@/components/activity/ActivityList";
import { Card, CardHeader } from "@/components/ui/Card";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getWorkspaceActivities } from "@/services/workspace.service";

export function ActivityFeed({ limit = 8 }) {
  const { workspace } = useWorkspace();

  return (
    <Card aria-labelledby="activity-heading">
      <CardHeader
        description="Latest updates from your workspace."
        title="Recent activity"
        titleId="activity-heading"
      />
      <ActivityList
        cacheKey={`activity:${workspace.id}`}
        fetchPage={(page) => getWorkspaceActivities(workspace.id, { page, limit })}
      />
    </Card>
  );
}
