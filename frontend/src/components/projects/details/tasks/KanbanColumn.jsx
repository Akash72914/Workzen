import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { KanbanCard } from "./KanbanCard";
import styles from "./styles/Kanban.module.css";

export function KanbanColumn({ canWrite, column, onOpen, onStatusChange, tasks }) {
  const [isTarget, setIsTarget] = useState(false);

  const dropHandlers = canWrite && {
    onDragOver: (event) => {
      event.preventDefault();
      setIsTarget(true);
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setIsTarget(false);
    },
    onDrop: (event) => {
      event.preventDefault();
      setIsTarget(false);
      onStatusChange(event.dataTransfer.getData("text/plain"), column.value);
    },
  };

  return (
    <section
      aria-label={`${column.label}, ${tasks.length} tasks`}
      className={`glass-well ${styles.column} ${isTarget ? styles.target : ""}`}
      {...dropHandlers}
    >
      <header className={styles.columnHeader}>
        <Badge dot tone={column.tone}>{column.label}</Badge>
        <span className={`tabular ${styles.count}`}>{tasks.length}</span>
      </header>
      {tasks.map((task) => (
        <KanbanCard
          canWrite={canWrite}
          key={task.id}
          onOpen={onOpen}
          onStatusChange={onStatusChange}
          task={task}
        />
      ))}
      {tasks.length === 0 && (
        <p className={styles.empty}>{canWrite ? "Drop a task here" : "No tasks"}</p>
      )}
    </section>
  );
}
