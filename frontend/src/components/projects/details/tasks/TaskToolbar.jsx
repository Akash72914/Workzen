import { Toolbar } from "@/components/ui/Toolbar";
import { PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from "@/constants/options";

const SORT_OPTIONS = [
  { label: "Recently created", value: "recent" },
  { label: "Oldest created", value: "oldest" },
  { label: "Due date", value: "due-date" },
  { label: "Priority", value: "priority" },
];

export function TaskToolbar({ filters, members, onChange, onClear, showStatus }) {
  const select = (name, label, options) => ({
    label,
    options,
    value: filters[name],
    onChange: (value) => onChange({ [name]: value }),
  });

  return (
    <Toolbar
      onClear={onClear}
      onSearchChange={(search) => onChange({ search })}
      search={filters.search}
      searchLabel="Search tasks"
      selects={[
        ...(showStatus
          ? [select("status", "Filter by status", [{ label: "All statuses", value: "" }, ...TASK_STATUS_OPTIONS])]
          : []),
        select("priority", "Filter by priority", [{ label: "All priorities", value: "" }, ...PRIORITY_OPTIONS]),
        select("assignee", "Filter by assignee", [
          { label: "Everyone", value: "" },
          { label: "Unassigned", value: "none" },
          ...members.map(({ user }) => ({ label: user.name, value: user.id })),
        ]),
        select("sortBy", "Sort tasks", SORT_OPTIONS),
      ]}
    />
  );
}
