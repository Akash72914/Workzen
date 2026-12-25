import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiBell, FiLogOut, FiMenu, FiSettings } from "react-icons/fi";
import { useToast } from "@/components/providers/ToastProvider";
import { NotificationList } from "@/components/inbox/NotificationList";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { SearchField } from "@/components/ui/SearchField";
import { ThemeSwitch } from "@/components/ui/ThemeSwitch";
import { TASK_STATUS, PROJECT_STATUS } from "@/constants/options";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import { searchWorkspace } from "@/services/workspace.service";
import { useDashboardShell } from "./DashboardShell";
import { isCurrentRoute, PRIMARY_NAVIGATION, WORKSPACE_NAVIGATION } from "./navigation";
import styles from "./styles/TopBar.module.css";

const SEARCH_DELAY = 250;

function useWorkspaceSearch(workspaceId, text) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, loading } = useApi(query ? `search:${workspaceId}:${query}` : null, () =>
    searchWorkspace(workspaceId, query),
  );

  const results = data
    ? [
        ...data.projects.map((project) => ({
          id: project.id,
          type: "Project",
          title: project.name,
          detail: PROJECT_STATUS[project.status].label,
          href: `/projects/${project.id}`,
        })),
        ...data.tasks.map((task) => ({
          id: task.id,
          type: "Task",
          title: task.title,
          detail: `${task.project.name} · ${TASK_STATUS[task.status].label}`,
          href: `/projects/${task.project.id}?task=${task.id}`,
        })),
      ]
    : [];

  return { loading: loading || query !== text.trim(), results };
}

export function TopBar({ isMenuOpen, menuButtonRef, onMenuClick, pathname, workspace }) {
  const [openPanel, setOpenPanel] = useState(null);
  const [search, setSearch] = useState("");
  const panelRef = useRef(null);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const router = useRouter();
  const toast = useToast();
  const { logout, user } = useAuth();
  const { unreadCount } = useDashboardShell();
  const { loading, results } = useWorkspaceSearch(workspace.id, search);

  useEffect(() => {
    if (!openPanel) return undefined;
    function closePanel(event) {
      if (event.key === "Escape") {
        setOpenPanel(null);
        (openPanel === "notifications" ? notificationRef : profileRef).current?.focus();
      }
      if (event.type === "pointerdown" && !panelRef.current?.contains(event.target)) {
        if (!notificationRef.current?.contains(event.target) && !profileRef.current?.contains(event.target)) {
          setOpenPanel(null);
        }
      }
    }
    document.addEventListener("keydown", closePanel);
    document.addEventListener("pointerdown", closePanel);
    return () => {
      document.removeEventListener("keydown", closePanel);
      document.removeEventListener("pointerdown", closePanel);
    };
  }, [openPanel]);

  const section = [...PRIMARY_NAVIGATION, ...WORKSPACE_NAVIGATION].find((item) => isCurrentRoute(pathname, item.href));
  const toggle = (panel) => setOpenPanel((current) => (current === panel ? null : panel));

  return (
    <header className={`glass-strong ${styles.topbar}`}>
      <div className={styles.mobileBrand}>
        <Button
          aria-controls="primary-navigation"
          aria-expanded={isMenuOpen}
          aria-label="Open navigation menu"
          onClick={onMenuClick}
          ref={menuButtonRef}
          size="icon"
          variant="ghost"
        >
          <FiMenu aria-hidden="true" />
        </Button>
        <span className={styles.mobileWorkspace}>{workspace.name}</span>
      </div>
      <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
        <Link href="/">{workspace.name}</Link>
        <span aria-hidden="true">/</span>
        <span>{section?.label}</span>
      </nav>
      <SearchField
        className={styles.search}
        loading={loading}
        onChange={setSearch}
        onResultSelect={(result) => {
          setSearch("");
          router.push(result.href);
        }}
        results={results}
        value={search}
      />
      <div className={styles.actions}>
        <ThemeSwitch />
        <Button
          aria-expanded={openPanel === "notifications"}
          aria-label={`Notifications, ${unreadCount} unread`}
          className={styles.iconButton}
          onClick={() => toggle("notifications")}
          ref={notificationRef}
          size="icon"
          variant="ghost"
        >
          <FiBell aria-hidden="true" />
          {unreadCount > 0 && <span aria-hidden="true" className={styles.notificationDot} />}
        </Button>
        <button
          aria-expanded={openPanel === "profile"}
          className={styles.profile}
          onClick={() => toggle("profile")}
          ref={profileRef}
          type="button"
        >
          <Avatar name={user.name} />
          <span className="sr-only">Account menu for {user.name}</span>
        </button>

        {openPanel === "notifications" && (
          <section aria-label="Notifications" className={styles.popover} ref={panelRef}>
            <div className={styles.popoverHeader}>
              <h2>Notifications</h2>
              <Link href="/inbox" onClick={() => setOpenPanel(null)}>Open inbox</Link>
            </div>
            <div className={styles.popoverBody}>
              <NotificationList limit={5} />
            </div>
          </section>
        )}
        {openPanel === "profile" && (
          <section aria-label="Account" className={styles.popover} ref={panelRef}>
            <div className={styles.profileSummary}>
              <Avatar name={user.name} size="large" />
              <span><strong>{user.name}</strong><small>{user.email}</small></span>
            </div>
            <div className={styles.menu}>
              <Link href="/settings" onClick={() => setOpenPanel(null)}>
                <FiSettings aria-hidden="true" /> Account settings
              </Link>
              <button onClick={() => logout().catch(toast.error)} type="button">
                <FiLogOut aria-hidden="true" /> Sign out
              </button>
            </div>
          </section>
        )}
      </div>
    </header>
  );
}
