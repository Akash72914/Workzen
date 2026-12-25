"use client";

import { useState } from "react";
import { ActivityList } from "@/components/activity/ActivityList";
import { useDashboardShell } from "@/components/dashboard/DashboardShell";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getWorkspaceActivities } from "@/services/workspace.service";
import { NotificationList } from "./NotificationList";

export function InboxPage() {
  const { unreadCount } = useDashboardShell();
  const { workspace } = useWorkspace();
  const [view, setView] = useState("all");

  return (
    <div className="stack">
      <PageHeader description="Notifications for you, and everything that changed around you." title="Inbox" />
      <div>
        <Segmented
          label="Inbox view"
          onChange={setView}
          options={[
            { label: "All", value: "all" },
            { label: "Unread", value: "unread", count: unreadCount },
            { label: "Activity", value: "activity" },
          ]}
          value={view}
        />
      </div>
      <Card>
        {view === "activity" ? (
          <ActivityList
            cacheKey={`inbox-activity:${workspace.id}`}
            fetchPage={(page) => getWorkspaceActivities(workspace.id, { page, limit: 25 })}
          />
        ) : (
          <NotificationList key={view} paginated unreadOnly={view === "unread"} />
        )}
      </Card>
    </div>
  );
}
