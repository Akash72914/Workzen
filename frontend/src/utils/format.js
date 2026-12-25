import { PROJECT_STATUS, TASK_STATUS } from "@/constants/options";

const pad = (number) => String(number).padStart(2, "0");

// Calendar days are handled as "YYYY-MM-DD" text, so that no time zone can
// shift a due date to the day before.
export function toDay(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);

  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

export const today = () => toDay(new Date());

export function addDays(day, amount) {
  const date = new Date(`${day}T00:00:00`);
  date.setDate(date.getDate() + amount);

  return toDay(date);
}

export function formatDay(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  const day = toDay(value);

  return day
    ? new Intl.DateTimeFormat("en", options).format(new Date(`${day}T00:00:00`))
    : "Not set";
}

export function describeDue(task) {
  const day = toDay(task.dueDate);

  if (!day) return { label: "No due date", tone: "none" };

  const now = today();
  const isDone = task.status === "DONE";

  if (day === now) return { label: "Today", tone: isDone ? "none" : "soon" };
  if (day === addDays(now, 1)) return { label: "Tomorrow", tone: "none" };

  return {
    label: formatDay(
      day,
      day.slice(0, 4) === now.slice(0, 4)
        ? { day: "numeric", month: "short" }
        : undefined,
    ),
    tone: day < now && !isDone ? "overdue" : "none",
  };
}

const UNITS = [
  ["year", 31536000],
  ["month", 2592000],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

export function timeAgo(value) {
  const seconds = (Date.now() - new Date(value).getTime()) / 1000;
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  for (const [unit, size] of UNITS) {
    if (seconds >= size) return formatter.format(-Math.floor(seconds / size), unit);
  }

  return "just now";
}

export function getInitials(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words.at(-1)] : words;

  return letters.map((word) => [...word][0].toUpperCase()).join("") || "?";
}

const FIELD_NAMES = { dueDate: "due date", startDate: "start date" };
const fieldName = (field) => FIELD_NAMES[field] || field;

// Turns a stored activity into the text that follows the person's name.
export function describeActivity({ action, entityType, metadata, target, assigneeName }) {
  const data = metadata || {};
  const statuses = entityType === "PROJECT" ? PROJECT_STATUS : TASK_STATUS;
  const status = (value) => statuses[value]?.label || value;
  const name = target?.name || data.title || data.name || "a removed item";

  switch (action) {
    case "CREATED":
      return { text: `created the ${entityType.toLowerCase()}`, target: name };
    case "UPDATED":
      return {
        text: `updated the ${(data.fields || [data.field]).filter(Boolean).map(fieldName).join(", ") || "details"} of`,
        target: name,
      };
    case "DELETED":
      return data.projectName
        ? { text: "deleted the project", target: data.projectName }
        : { text: "deleted the task", target: data.taskTitle || name };
    case "STATUS_CHANGED":
      return {
        text: `moved from ${status(data.oldValue)} to ${status(data.newValue)}:`,
        target: name,
      };
    case "ASSIGNED":
      return { text: `assigned ${assigneeName || "someone"} to`, target: name };
    case "UNASSIGNED":
      return { text: "removed the assignee from", target: name };
    case "COMMENTED":
      return { text: "commented on", target: name };
    case "MEMBER_ADDED":
      return { text: `added ${data.memberName || "a member"} to`, target: name };
    case "MEMBER_REMOVED":
      return { text: `removed ${data.memberName || "a member"} from`, target: name };
    default:
      return { text: "updated", target: name };
  }
}
