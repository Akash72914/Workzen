"use client";

import { useState } from "react";
import Link from "next/link";
import { FiActivity } from "react-icons/fi";
import { LoadError } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { readApiCache, useApi } from "@/hooks/useApi";
import { describeActivity, timeAgo } from "@/utils/format";
import styles from "./styles/ActivityList.module.css";

export function ActivityItems({ activities, linked = true }) {
  return (
    <ul className={styles.list}>
      {activities.map((activity) => {
        const { target, text } = describeActivity(activity);
        const projectId = activity.target?.projectId;
        const href =
          activity.entityType === "TASK"
            ? `/projects/${projectId}?task=${activity.entityId}`
            : `/projects/${projectId}`;

        return (
          <li key={activity.id}>
            <Avatar name={activity.user.name} size="small" />
            <p>
              <strong>{activity.user.name}</strong> {text}{" "}
              {linked && projectId ? <Link href={href}>{target}</Link> : <strong>{target}</strong>}
            </p>
            <time dateTime={activity.createdAt} title={new Date(activity.createdAt).toLocaleString()}>
              {timeAgo(activity.createdAt)}
            </time>
          </li>
        );
      })}
    </ul>
  );
}

// fetchPage(page) resolves to { activities, pagination: { hasMore } }.
export function ActivityList({ cacheKey, fetchPage }) {
  // Coming back to a list that was extended shows all of it again.
  const [pages, setPages] = useState(() => readApiCache(cacheKey)?.pages ?? 1);
  const { data, error, loading, reload } = useApi(cacheKey, async () => {
    const results = [];
    for (let page = 1; page <= pages; page += 1) results.push(await fetchPage(page));

    return {
      activities: results.flatMap((result) => result.activities),
      hasMore: results.at(-1).pagination.hasMore,
      pages,
    };
  });

  if (loading) return <Loading label="Loading activity" />;
  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (data.activities.length === 0) {
    return (
      <EmptyState icon={FiActivity} title="No activity yet">
        Changes to projects, tasks and members will show up here.
      </EmptyState>
    );
  }

  return (
    <>
      <ActivityItems activities={data.activities} />
      {data.hasMore && (
        <div className={styles.more}>
          <Button
            onClick={() => {
              setPages(pages + 1);
              reload();
            }}
            size="small"
            variant="secondary"
          >
            Show more
          </Button>
        </div>
      )}
    </>
  );
}
