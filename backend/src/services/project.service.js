import prisma from "../config/prisma.js";
import { accessibleProjects, isWorkspaceManager } from "../utils/access.js";
import { remember } from "../utils/cache.js";
import { assertDateOrder, toDate } from "../utils/dates.js";
import { createActivity } from "./activity.service.js";
import {
    invalidateWorkspace,
    projectDetailsCache,
    workspaceProjectsCache,
} from "./cache.service.js";

const projectSelect = {
    id: true,
    name: true,
    description: true,
    status: true,
    priority: true,
    startDate: true,
    dueDate: true,
    workspaceId: true,
    createdAt: true,
    updatedAt: true,
    members: {
        select: {
            id: true,
            role: true,
            user: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
        orderBy: {
            createdAt: "asc",
        },
    },
    _count: {
        select: {
            tasks: true,
        },
    },
};

const withProgress = async (projects) => {
    const completed = await prisma.task.groupBy({
        by: ["projectId"],
        where: {
            projectId: { in: projects.map((project) => project.id) },
            status: "DONE",
        },
        _count: true,
    });

    const completedByProject = new Map(
        completed.map((group) => [group.projectId, group._count]),
    );

    return projects.map(({ _count, ...project }) => {
        const totalTasks = _count.tasks;
        const completedTasks = completedByProject.get(project.id) ?? 0;

        return {
            ...project,
            totalTasks,
            completedTasks,
            progress: totalTasks
                ? Math.round((completedTasks / totalTasks) * 100)
                : 0,
        };
    });
};

export const createProject = async ({
    workspaceId,
    userId,
    name,
    description,
    status,
    priority,
    startDate,
    dueDate,
}) => {
    const start = toDate(startDate);
    const due = toDate(dueDate);

    assertDateOrder(start, due);

    const project = await prisma.$transaction(async (tx) => {
        const created = await tx.project.create({
            data: {
                workspaceId,
                name,
                description,
                status,
                priority,
                startDate: start,
                dueDate: due,
                // Tasks can only be assigned to project members, so the creator
                // joins straight away instead of starting with an empty team.
                members: {
                    create: { userId, role: "MANAGER" },
                },
            },
            select: projectSelect,
        });

        await createActivity({
            userId,
            action: "CREATED",
            entityId: created.id,
            entityType: "PROJECT",
            metadata: { name: created.name },
            db: tx,
        });

        return created;
    });

    await invalidateWorkspace(workspaceId);

    const [result] = await withProgress([project]);

    return result;
};

// The projects a member may see, or null for owners and admins, who see them all.
// Never cached: this decides which cached data the member gets.
export const getAccessibleProjectIds = async ({
    workspaceId,
    userId,
    workspaceRole,
}) => {
    if (isWorkspaceManager(workspaceRole)) return null;

    const projects = await prisma.project.findMany({
        where: accessibleProjects({ workspaceId, userId, workspaceRole }),
        select: { id: true },
    });

    return projects.map((project) => project.id);
};

export const getWorkspaceProjects = async ({
    workspaceId,
    userId,
    workspaceRole,
}) => {
    const projectIds = await getAccessibleProjectIds({
        workspaceId,
        userId,
        workspaceRole,
    });

    return remember({
        ...workspaceProjectsCache({ workspaceId, projectIds }),
        load: async () => {
            const projects = await prisma.project.findMany({
                where: {
                    workspaceId,
                    ...(projectIds && { id: { in: projectIds } }),
                },
                select: projectSelect,
                orderBy: {
                    createdAt: "desc",
                },
            });

            return withProgress(projects);
        },
    });
};

export const getProjectById = async ({ projectId, workspaceId }) => {
    const project = await remember({
        ...projectDetailsCache(projectId),
        load: async () => {
            const found = await prisma.project.findFirst({
                where: {
                    id: projectId,
                    workspaceId,
                },
                select: projectSelect,
            });

            if (!found) {
                return null;
            }

            const [result] = await withProgress([found]);

            return result;
        },
    });

    // The cache key only holds the project, so the workspace is checked here too.
    return project?.workspaceId === workspaceId ? project : null;
};

export const updateProject = async ({
    projectId,
    workspaceId,
    userId,
    name,
    description,
    status,
    priority,
    startDate,
    dueDate,
}) => {
    const project = await prisma.project.findFirst({
        where: {
            id: projectId,
            workspaceId,
        },
    });

    if (!project) {
        return null;
    }

    const data = {};

    if (name !== undefined) {
        data.name = name;
    }

    if (description !== undefined) {
        data.description = description;
    }

    if (status !== undefined) {
        data.status = status;
    }

    if (priority !== undefined) {
        data.priority = priority;
    }

    if (startDate !== undefined) {
        data.startDate = toDate(startDate);
    }

    if (dueDate !== undefined) {
        data.dueDate = toDate(dueDate);
    }

    assertDateOrder(
        data.startDate === undefined ? project.startDate : data.startDate,
        data.dueDate === undefined ? project.dueDate : data.dueDate,
    );

    const updatedProject = await prisma.$transaction(async (tx) => {
        const updated = await tx.project.update({
            where: {
                id: projectId,
            },
            data,
            select: projectSelect,
        });

        const statusChanged = project.status !== updated.status;
        const fields = Object.keys(data).filter(
            (field) =>
                field !== "status" &&
                String(project[field] ?? "") !== String(updated[field] ?? ""),
        );

        if (statusChanged) {
            await createActivity({
                userId,
                action: "STATUS_CHANGED",
                entityId: projectId,
                entityType: "PROJECT",
                metadata: { oldValue: project.status, newValue: updated.status },
                db: tx,
            });
        }

        if (fields.length > 0) {
            await createActivity({
                userId,
                action: "UPDATED",
                entityId: projectId,
                entityType: "PROJECT",
                metadata: { fields },
                db: tx,
            });
        }

        return updated;
    });

    await invalidateWorkspace(workspaceId, [projectId]);

    const [result] = await withProgress([updatedProject]);

    return result;
};

export const deleteProject = async ({ projectId, workspaceId, userId }) => {
    const project = await prisma.project.findFirst({
        where: {
            id: projectId,
            workspaceId,
        },
    });

    if (!project) {
        return null;
    }

    const deleted = await prisma.$transaction(async (tx) => {
        const deletedProject = await tx.project.delete({
            where: {
                id: projectId,
            },
        });

        // Recorded on the workspace, because the project itself is gone.
        await createActivity({
            userId,
            action: "DELETED",
            entityId: workspaceId,
            entityType: "WORKSPACE",
            metadata: { projectName: project.name },
            db: tx,
        });

        return deletedProject;
    });

    await invalidateWorkspace(workspaceId, [projectId]);

    return deleted;
};
