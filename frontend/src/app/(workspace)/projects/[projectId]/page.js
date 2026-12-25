import { ProjectDetailsPage } from "@/components/projects/details/ProjectDetailsPage";

export const metadata = { title: "Project" };

export default async function ProjectDetailsRoute({ params, searchParams }) {
    const { projectId } = await params;
    const { task } = await searchParams;
    const taskId = typeof task === "string" ? task : null;

    return (
        <ProjectDetailsPage
            initialTaskId={taskId}
            key={`${projectId}:${taskId}`}
            projectId={projectId}
        />
    );
}
