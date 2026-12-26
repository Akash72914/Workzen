"use client";

import { useState } from "react";
import { FiAtSign, FiBell, FiCheckSquare, FiMessageSquare, FiRefreshCw, FiUserPlus } from "react-icons/fi";
import { useDashboardShell } from "@/components/dashboard/DashboardShell";
import { useToast } from "@/components/providers/ToastProvider";
import { LoadError } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState, Loading } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { useApi } from "@/hooks/useApi";
import { getNotifications, markAllAsRead, markAsRead } from "@/services/notification.service";
import { timeAgo } from "@/utils/format";
import styles from "./styles/NotificationList.module.css";

const ICONS = {
  TASK_ASSIGNED: FiCheckSquare,
  TASK_STATUS_CHANGED: FiRefreshCw,
  COMMENT_ADDED: FiMessageSquare,
  PROJECT_INVITE: FiUserPlus,
  MEMBER_ADDED: FiUserPlus,
  MENTION: FiAtSign,
};

export function NotificationList({ limit = 20, paginated = false, unreadOnly = false }) {
  const { refreshUnread, unreadCount } = useDashboardShell();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi(`notifications:${limit}:${unreadOnly}:${page}`, () =>
    getNotifications({ page, limit, unread: unreadOnly || undefined }),
  );

  async function run(action) {
    try {
      await action();
      reload();
      refreshUnread();
    } catch (failure) {
      toast.error(failure);
    }
  }

  if (loading) return <Loading label="Loading notifications" />;
  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (data.notifications.length === 0) {
    return (
      <EmptyState icon={FiBell} title={unreadOnly ? "Nothing unread" : "No notifications yet"}>
        You will hear about assignments, comments and status changes here.
      </EmptyState>
    );
  }

  return (
    <div className={styles.wrapper}>
      {unreadCount > 0 && (
        <div className={styles.toolbar}>
          <Button onClick={() => run(markAllAsRead)} size="small" variant="ghost">
            Mark all as read
          </Button>
        </div>
      )}
      <ul className={styles.list}>
        {data.notifications.map((notification) => {
          const Icon = ICONS[notification.type] || FiBell;

          return (
            <li className={notification.isRead ? "" : styles.unread} key={notification.id}>
              <span aria-hidden="true" className={styles.icon}><Icon /></span>
              <div>
                <strong>
                  {!notification.isRead && <span className="sr-only">Unread: </span>}
                  {notification.title}
                </strong>
                <p>{notification.message}</p>
                <time dateTime={notification.createdAt}>{timeAgo(notification.createdAt)}</time>
              </div>
              {!notification.isRead && (
                <button
                  aria-label={`Mark “${notification.title}” as read`}
                  className={styles.mark}
                  onClick={() => run(() => markAsRead(notification.id))}
                  title="Mark as read"
                  type="button"
                />
              )}
            </li>
          );
        })}
      </ul>
      {paginated && (
        <Pagination onChange={setPage} page={page} totalPages={data.pagination.totalPages} />
      )}
    </div>
  );
}
