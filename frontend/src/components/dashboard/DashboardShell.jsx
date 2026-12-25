"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FullPageState } from "@/components/auth/FullPageState";
import { WorkspaceDialog } from "@/components/workspace/WorkspaceDialog";
import { WorkspaceWelcome } from "@/components/workspace/WorkspaceWelcome";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useApi } from "@/hooks/useApi";
import { getUnreadCount } from "@/services/notification.service";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import styles from "./styles/DashboardShell.module.css";

const DashboardShellContext = createContext(null);
const REFRESH_INTERVAL = 60_000;

export function useDashboardShell() {
  const context = useContext(DashboardShellContext);

  if (!context) {
    throw new Error("useDashboardShell must be used inside DashboardShell");
  }

  return context;
}

export function DashboardShell({ children }) {
  const { error, loading, reload, selectWorkspace, workspace, workspaces } = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const menuButtonRef = useRef(null);
  const pathname = usePathname() || "/";
  const router = useRouter();

  // The API has no push channel, so the counter refreshes on every navigation,
  // when the tab is focused again, and once a minute.
  const [tick, setTick] = useState(0);
  const { data: unreadCount, reload: refreshUnread } = useApi("unread", getUnreadCount);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setTick((current) => current + 1);
    };
    const timer = setInterval(refresh, REFRESH_INTERVAL);
    window.addEventListener("focus", refresh);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const [lastRefresh, setLastRefresh] = useState(`${pathname}:${tick}`);
  if (lastRefresh !== `${pathname}:${tick}`) {
    setLastRefresh(`${pathname}:${tick}`);
    refreshUnread();
  }

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    document.querySelector("#primary-navigation button")?.focus();

    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  if (loading) return <FullPageState loading />;
  if (error && !workspace) return <FullPageState onRetry={reload} />;
  if (!workspace) return <WorkspaceWelcome />;

  function handleNavigation() {
    if (!sidebarOpen) return;

    setSidebarOpen(false);
    window.requestAnimationFrame(() => document.getElementById("main-content")?.focus());
  }

  function handleWorkspaceChange(workspaceId) {
    selectWorkspace(workspaceId);
    // A project page belongs to the workspace that was just left.
    if (pathname.startsWith("/projects/")) router.push("/projects");
  }

  function closeSidebar() {
    setSidebarOpen(false);
    menuButtonRef.current?.focus();
  }

  return (
    <DashboardShellContext.Provider value={{ refreshUnread, unreadCount: unreadCount ?? 0 }}>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>
      <div className={styles.shell}>
        <Sidebar
          isMobileOpen={sidebarOpen}
          onClose={closeSidebar}
          onCreateWorkspace={() => setCreatingWorkspace(true)}
          onNavigate={handleNavigation}
          onWorkspaceChange={handleWorkspaceChange}
          pathname={pathname}
          unreadCount={unreadCount ?? 0}
          workspace={workspace}
          workspaces={workspaces}
        />

        <div className={styles.workspace}>
          <TopBar
            isMenuOpen={sidebarOpen}
            key={workspace.id}
            menuButtonRef={menuButtonRef}
            onMenuClick={() => setSidebarOpen((isOpen) => !isOpen)}
            pathname={pathname}
            workspace={workspace}
          />

          <main className={styles.main} id="main-content" tabIndex={-1}>
            <div className="page-enter" key={`${workspace.id}:${pathname}`}>
              {children}
            </div>
          </main>
        </div>

        {sidebarOpen && (
          <button
            aria-label="Close navigation menu"
            className={styles.scrim}
            onClick={closeSidebar}
            type="button"
          />
        )}
      </div>

      {creatingWorkspace && <WorkspaceDialog onClose={() => setCreatingWorkspace(false)} />}
    </DashboardShellContext.Provider>
  );
}
