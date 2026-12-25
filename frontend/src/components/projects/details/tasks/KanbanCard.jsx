import { FiCalendar, FiMessageSquare } from "react-icons/fi";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, LabelChips } from "@/components/ui/Badge";
import { CompactSelect } from "@/components/ui/Field";
import { PRIORITY, TASK_STATUS_OPTIONS } from "@/constants/options";
import { describeDue } from "@/utils/format";
import styles from "./styles/Kanban.module.css";

export function KanbanCard({ canWrite, onOpen, onStatusChange, task }) {
  const due = describeDue(task);

  return (
    <article
      className={`glass lift ${styles.card}`}
      draggable={canWrite}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", task.id);
      }}
    >
      <div className={styles.row}>
        <Badge tone={PRIORITY[task.priority].tone}>{PRIORITY[task.priority].label}</Badge>
        {task.commentCount > 0 && (
          <span aria-label={`${task.commentCount} comments`} className={styles.meta} role="img">
            <FiMessageSquare aria-hidden="true" /> {task.commentCount}
          </span>
        )}
      </div>

      <h3>
        <button onClick={() => onOpen(task)} type="button">{task.title}</button>
      </h3>
      {task.description && <p className={styles.description}>{task.description}</p>}
      <LabelChips labels={task.labels} />

      <div className={styles.row}>
        <span className={`${styles.meta} ${styles[due.tone]}`}>
          <FiCalendar aria-hidden="true" /> {due.label}
        </span>
        {task.assignee ? (
          <>
            <span className="sr-only">Assigned to {task.assignee.name}</span>
            <Avatar name={task.assignee.name} size="small" />
          </>
        ) : (
          <span className={styles.meta}>Unassigned</span>
        )}
      </div>

      {/* Dragging needs a mouse. This works with touch and the keyboard. */}
      {canWrite && (
        <CompactSelect
          className={styles.move}
          label={`Move ${task.title} to`}
          onChange={(event) => onStatusChange(task.id, event.target.value)}
          options={TASK_STATUS_OPTIONS}
          value={task.status}
        />
      )}
    </article>
  );
}
