import { Reveal } from "@/components/ui/Reveal";
import { ProjectCard } from "./ProjectCard";
import styles from "./styles/ProjectCard.module.css";

export function ProjectGrid({ actions, projects }) {
  return (
    <div className={styles.grid}>
      {projects.map((project, index) => (
        <Reveal index={index} key={project.id}>
          <ProjectCard actions={actions} project={project} />
        </Reveal>
      ))}
    </div>
  );
}
