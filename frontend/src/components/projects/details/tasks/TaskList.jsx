import { Avatar } from "@/components/ui/Avatar";
import { Badge, LabelChips } from "@/components/ui/Badge";
import { CompactSelect } from "@/components/ui/Field";
import { Table, Td, Th, THead, Tr } from "@/components/ui/Table";
import { PRIORITY, TASK_STATUS, TASK_STATUS_OPTIONS } from "@/constants/options";
import { describeDue } from "@/utils/format";
import styles from "./styles/TaskList.module.css";

// With showProject the project name replaces the assignee column.
export function TaskList({ canWrite, onOpen, onStatusChange, showProject = false, tasks }) {
  return (
    <Table label="Tasks">
      <THead>
        <Th>Task</Th>
        <Th>Status</Th>
        <Th>Priority</Th>
        <Th>{showProject ? "Project" : "Assignee"}</Th>
        <Th>Due date</Th>
      </THead>
      <tbody>
        {tasks.map((task) => {
          const due = describeDue(task);

          return (
            <Tr key={task.id}>
              <Td className={styles.task}>
                <button className={styles.title} onClick={() => onOpen(task)} type="button">
                  {task.title}
                </button>
                <LabelChips labels={task.labels} />
              </Td>
              <Td label="Status">
                {canWrite ? (
                  <CompactSelect
                    label={`Status of ${task.title}`}
                    onChange={(event) => onStatusChange(task.id, event.target.value)}
                    options={TASK_STATUS_OPTIONS}
                    value={task.status}
                  />
                ) : (
                  <Badge dot tone={TASK_STATUS[task.status].tone}>{TASK_STATUS[task.status].label}</Badge>
                )}
              </Td>
              <Td label="Priority">
                <Badge tone={PRIORITY[task.priority].tone}>{PRIORITY[task.priority].label}</Badge>
              </Td>
              <Td label={showProject ? "Project" : "Assignee"}>
                {showProject ? (
                  task.project.name
                ) : task.assignee ? (
                  <span className={styles.assignee}>
                    <Avatar name={task.assignee.name} size="small" /> {task.assignee.name}
                  </span>
                ) : (
                  <span className={styles.muted}>Unassigned</span>
                )}
              </Td>
              <Td label="Due date">
                <span className={styles[due.tone]}>{due.label}</span>
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}
