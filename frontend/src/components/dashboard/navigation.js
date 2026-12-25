import {
  FiBarChart2,
  FiCalendar,
  FiCheckSquare,
  FiFolder,
  FiGrid,
  FiInbox,
  FiSettings,
  FiUsers,
} from "react-icons/fi";

export const PRIMARY_NAVIGATION = [
  { label: "Overview", short: "Overview", icon: FiGrid, href: "/", mobile: true },
  { label: "Projects", short: "Projects", icon: FiFolder, href: "/projects", mobile: true },
  { label: "My tasks", short: "Tasks", icon: FiCheckSquare, href: "/tasks", mobile: true },
  { label: "Calendar", short: "Calendar", icon: FiCalendar, href: "/calendar" },
  { label: "Inbox", short: "Inbox", icon: FiInbox, href: "/inbox", mobile: true },
];

export const WORKSPACE_NAVIGATION = [
  { label: "Members", icon: FiUsers, href: "/members" },
  { label: "Reports", icon: FiBarChart2, href: "/reports" },
  { label: "Settings", icon: FiSettings, href: "/settings" },
];

export function isCurrentRoute(pathname, href) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
