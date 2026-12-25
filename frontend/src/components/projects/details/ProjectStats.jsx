import { FiCheckCircle, FiClipboard, FiTrendingUp, FiUsers } from "react-icons/fi";
import { StatCard, StatGrid } from "@/components/ui/StatCard";

export function ProjectStats({ project }) {
  return (
    <StatGrid label="Project statistics">
      <StatCard icon={FiClipboard} label="Total tasks" value={project.totalTasks} />
      <StatCard icon={FiCheckCircle} label="Completed tasks" tone="success" value={project.completedTasks} />
      <StatCard icon={FiTrendingUp} label="Progress" suffix="%" tone="accent" value={project.progress} />
      <StatCard icon={FiUsers} label="Team members" value={project.members.length} />
    </StatGrid>
  );
}
