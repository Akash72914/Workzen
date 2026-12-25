import { FiGrid, FiList } from "react-icons/fi";
import { FilterChips, Segmented } from "@/components/ui/Segmented";
import { Toolbar } from "@/components/ui/Toolbar";
import { PRIORITY_OPTIONS, PROJECT_STATUS_OPTIONS } from "@/constants/options";

const SORT_OPTIONS = [
  { label: "Recently created", value: "recent" },
  { label: "Oldest created", value: "oldest" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
  { label: "Highest progress", value: "progress-high" },
  { label: "Lowest progress", value: "progress-low" },
  { label: "Due date", value: "due-date" },
  { label: "Priority", value: "priority" },
];

export function ProjectToolbar({ filters, onChange, onClear, onViewChange, view }) {
  return (
    <div className="stack" style={{ gap: 12 }}>
      <Toolbar
        onClear={onClear}
        onSearchChange={(search) => onChange({ search })}
        search={filters.search}
        searchLabel="Search projects"
        selects={[
          {
            label: "Filter by priority",
            value: filters.priority,
            options: [{ label: "All priorities", value: "" }, ...PRIORITY_OPTIONS],
            onChange: (priority) => onChange({ priority }),
          },
          {
            label: "Sort projects",
            value: filters.sortBy,
            options: SORT_OPTIONS,
            onChange: (sortBy) => onChange({ sortBy }),
          },
        ]}
      >
        <Segmented
          label="Project view"
          onChange={onViewChange}
          options={[
            { label: "Grid", value: "grid", icon: FiGrid },
            { label: "List", value: "list", icon: FiList },
          ]}
          value={view}
        />
      </Toolbar>
      <FilterChips
        label="Filter by status"
        onChange={(status) => onChange({ status })}
        options={[{ label: "All open", value: "" }, ...PROJECT_STATUS_OPTIONS]}
        value={filters.status}
      />
    </div>
  );
}
