import { TASK_STATUS_OPTIONS } from "@/constants/options";
import { KanbanColumn } from "./KanbanColumn";
import styles from "./styles/Kanban.module.css";

export function KanbanBoard({ canWrite, onOpen, onStatusChange, tasks }) {
  return (
    <div aria-label="Task board" className={styles.board} role="region" tabIndex={0}>
      {TASK_STATUS_OPTIONS.map((column) => (
        <KanbanColumn
          canWrite={canWrite}
          column={column}
          key={column.value}
          onOpen={onOpen}
          onStatusChange={onStatusChange}
          tasks={tasks.filter((task) => task.status === column.value)}
        />
      ))}
    </div>
  );
}
