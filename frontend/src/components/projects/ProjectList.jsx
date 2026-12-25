import Link from "next/link";
import { AvatarStack } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/Progress";
import { Table, Td, Th, THead, Tr } from "@/components/ui/Table";
import { PRIORITY, PROJECT_STATUS } from "@/constants/options";
import { formatDay } from "@/utils/format";
import { ProjectActions } from "./ProjectActions";
import styles from "./styles/ProjectList.module.css";

export function ProjectList({ actions, projects }) {
  return (
    <Table label="Projects">
      <THead>
        <Th>Project</Th>
        <Th>Status</Th>
        <Th>Priority</Th>
        <Th>Progress</Th>
        <Th>Due date</Th>
        <Th>Team</Th>
        <Th><span className="sr-only">Actions</span></Th>
      </THead>
      <tbody>
        {projects.map((project) => (
          <Tr key={project.id}>
            <Td className={styles.name}>
              <Link href={`/projects/${project.id}`}>{project.name}</Link>
            </Td>
            <Td label="Status">
              <Badge dot tone={PROJECT_STATUS[project.status].tone}>{PROJECT_STATUS[project.status].label}</Badge>
            </Td>
            <Td label="Priority">
              <Badge tone={PRIORITY[project.priority].tone}>{PRIORITY[project.priority].label}</Badge>
            </Td>
            <Td label="Progress">
              <span className={styles.progress}>
                <ProgressBar label={`${project.name} progress`} value={project.progress} />
                <span className="tabular">{project.progress}%</span>
              </span>
            </Td>
            <Td label="Due date">{formatDay(project.dueDate)}</Td>
            <Td label="Team">
              <AvatarStack label="Project members" names={project.members.map((member) => member.user.name)} />
            </Td>
            <Td className={styles.actions}>
              <ProjectActions actions={actions} project={project} />
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
