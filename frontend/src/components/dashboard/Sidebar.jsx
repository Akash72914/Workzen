import Link from "next/link";
import { FiChevronDown, FiPlus, FiX } from "react-icons/fi";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { WORKSPACE_ROLES } from "@/constants/options";
import { useAuth } from "@/context/AuthContext";
import { getInitials } from "@/utils/format";
import { isCurrentRoute, PRIMARY_NAVIGATION, WORKSPACE_NAVIGATION } from "./navigation";
import styles from "./styles/Sidebar.module.css";

function NavLink({ count = 0, item, onNavigate, pathname }) {
  const { href, icon: Icon, label } = item;
  const isActive = isCurrentRoute(pathname, href);

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      className={`${styles.navItem} ${isActive ? styles.active : ""}`}
      href={href}
      onClick={onNavigate}
      title={label}
    >
      <Icon aria-hidden="true" className={styles.navIcon} />
      <span className={styles.navLabel}>{label}</span>
      {count > 0 && (
        <span className={`tabular ${styles.navCount}`}>
          {count > 99 ? "99+" : count}
          <span className="sr-only"> unread</span>
        </span>
      )}
    </Link>
  );
}

export function Sidebar({
  isMobileOpen,
  onClose,
  onCreateWorkspace,
  onNavigate,
  onWorkspaceChange,
  pathname,
  unreadCount,
  workspace,
  workspaces,
}) {
  const { user } = useAuth();

  return (
    <>
      <aside
        aria-label="Workspace navigation"
        className={`glass-strong ${styles.sidebar} ${isMobileOpen ? styles.mobileOpen : ""}`}
        id="primary-navigation"
      >
        <div className={styles.brandRow}>
          <Link className={styles.brand} href="/" onClick={onNavigate} title="Workzen overview">
            <span aria-hidden="true" className={`bg-brand-gradient ${styles.brandMark}`}>W</span>
            <span className={styles.brandName}>Workzen</span>
          </Link>
          <Button aria-label="Close navigation" className={styles.closeButton} onClick={onClose} size="icon" variant="ghost">
            <FiX aria-hidden="true" />
          </Button>
        </div>

        <label className={`glass-well ${styles.workspaceSwitch}`}>
          <span aria-hidden="true" className={styles.workspaceMark}>{getInitials(workspace.name)}</span>
          <span aria-hidden="true" className={styles.workspaceText}>
            <span className={styles.workspaceName}>{workspace.name}</span>
            <span className={styles.workspacePlan}>{WORKSPACE_ROLES[workspace.role].label}</span>
          </span>
          <FiChevronDown aria-hidden="true" className={styles.chevron} />
          <select
            aria-label="Select workspace"
            className={styles.workspaceSelect}
            onChange={(event) => onWorkspaceChange(event.target.value)}
            value={workspace.id}
          >
            {workspaces.map((option) => (
              <option key={option.id} value={option.id}>{option.name}</option>
            ))}
          </select>
        </label>

        <nav aria-label="Main" className={styles.primaryNav}>
          {PRIMARY_NAVIGATION.map((item) => (
            <NavLink
              count={item.href === "/inbox" ? unreadCount : 0}
              item={item}
              key={item.href}
              onNavigate={onNavigate}
              pathname={pathname}
            />
          ))}
        </nav>

        <div className={`section-label ${styles.sectionLabel}`}>Workspace</div>
        <nav aria-label="Workspace" className={styles.secondaryNav}>
          {WORKSPACE_NAVIGATION.map((item) => (
            <NavLink item={item} key={item.href} onNavigate={onNavigate} pathname={pathname} />
          ))}
          <button
            className={styles.navItem}
            onClick={onCreateWorkspace}
            title="New workspace"
            type="button"
          >
            <FiPlus aria-hidden="true" className={styles.navIcon} />
            <span className={styles.navLabel}>New workspace</span>
          </button>
        </nav>

        <Link className={styles.account} href="/settings" onClick={onNavigate} title="Account settings">
          <Avatar name={user.name} />
          <span className={styles.accountText}>
            <span className={styles.accountName}>{user.name}</span>
            <span className={styles.accountPlan}>{user.email}</span>
          </span>
        </Link>
      </aside>

      <nav aria-label="Mobile navigation" className={`glass-strong ${styles.mobileNav}`}>
        {PRIMARY_NAVIGATION.filter((item) => item.mobile).map(({ href, icon: Icon, short }) => {
          const isActive = isCurrentRoute(pathname, href);
          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              className={`${styles.mobileNavItem} ${isActive ? styles.mobileNavActive : ""}`}
              href={href}
              key={href}
            >
              <Icon aria-hidden="true" />
              <span>{short}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
