export const PROJECT_STATUS_OPTIONS = [
  { label: "Planning", value: "PLANNING", tone: "neutral" },
  { label: "Active", value: "ACTIVE", tone: "brand" },
  { label: "On hold", value: "ON_HOLD", tone: "warning" },
  { label: "Completed", value: "COMPLETED", tone: "success" },
  { label: "Archived", value: "ARCHIVED", tone: "neutral" },
];

export const TASK_STATUS_OPTIONS = [
  { label: "To do", value: "TODO", tone: "neutral" },
  { label: "In progress", value: "IN_PROGRESS", tone: "brand" },
  { label: "In review", value: "REVIEW", tone: "warning" },
  { label: "Done", value: "DONE", tone: "success" },
];

export const PRIORITY_OPTIONS = [
  { label: "Low", value: "LOW", tone: "neutral" },
  { label: "Medium", value: "MEDIUM", tone: "brand" },
  { label: "High", value: "HIGH", tone: "warning" },
  { label: "Urgent", value: "URGENT", tone: "danger" },
];

export const PROJECT_ROLE_OPTIONS = [
  { label: "Manager", value: "MANAGER", tone: "brand" },
  { label: "Member", value: "MEMBER", tone: "neutral" },
  { label: "Viewer", value: "VIEWER", tone: "neutral" },
];

export const WORKSPACE_ROLES = {
  OWNER: { label: "Owner", tone: "brand" },
  ADMIN: { label: "Admin", tone: "accent" },
  MEMBER: { label: "Member", tone: "neutral" },
};

const byValue = (options) =>
  Object.fromEntries(options.map((option) => [option.value, option]));

export const PROJECT_STATUS = byValue(PROJECT_STATUS_OPTIONS);
export const TASK_STATUS = byValue(TASK_STATUS_OPTIONS);
export const PRIORITY = byValue(PRIORITY_OPTIONS);
export const PROJECT_ROLE = byValue(PROJECT_ROLE_OPTIONS);
export const PRIORITY_RANK = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
