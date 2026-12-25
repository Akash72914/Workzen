import prisma from "../config/prisma.js";
import { accessibleProjects } from "../utils/access.js";

const activitySelect = {
    id: true,
    userId: true,
    action: true,
    entityId: true,
    entityType: true,
    metadata: true,
    createdAt: true,
    user: {
        select: {
            id: true,
            name: true,
        },
    },
};

export const createActivity = async ({
    userId,
    action,
    entityId,
    entityType,
    metadata = undefined,
    db = prisma,
}) => {
    return db.activity.create({
        data: {
            userId,
            action,
            entityId,
            entityType,
            metadata,
        },
    });
};

// Activities only store IDs, so names are looked up in bulk for display.
const withTargets = async (activities) => {
    const idsOf = (type) =>
        activities
            .filter((activity) => activity.entityType === type)
            .map((activity) => activity.entityId);

    const assigneeIds = activities
        .map((activity) => activity.metadata?.newAssigneeId)
        .filter(Boolean);

    const [tasks, projects, workspaces, assignees] = await Promise.all([
        prisma.task.findMany({
            where: { id: { in: idsOf("TASK") } },
            select: { id: true, title: true, projectId: true },
        }),
        prisma.project.findMany({
            where: { id: { in: idsOf("PROJECT") } },
            select: { id: true, name: true },
        }),
        prisma.workspace.findMany({
            where: { id: { in: idsOf("WORKSPACE") } },
            select: { id: true, name: true },
        }),
        prisma.user.findMany({
            where: { id: { in: assigneeIds } },
            select: { id: true, name: true },
        }),
    ]);

    const targets = new Map([
        ...tasks.map((task) => [
            task.id,
            { name: task.title, projectId: task.projectId },
        ]),
        ...projects.map((project) => [
            project.id,
            { name: project.name, projectId: project.id },
        ]),
        ...workspaces.map((workspace) => [
            workspace.id,
            { name: workspace.name, projectId: null },
        ]),
    ]);

    const assigneeNames = new Map(assignees.map((user) => [user.id, user.name]));

    return activities.map((activity) => ({
        ...activity,
        target: targets.get(activity.entityId) ?? null,
        assigneeName: assigneeNames.get(activity.metadata?.newAssigneeId) ?? null,
    }));
};

export const getTaskActivities = async ({ workspaceId, projectId, taskId }) => {
    const project = await prisma.project.findFirst({
        where: {
            id: projectId,
            workspaceId,
        },
        select: {
            id: true,
        },
    });

    if (!project) {
        throw new Error("Project not found");
    }

    const task = await prisma.task.findFirst({
        where: {
            id: taskId,
            projectId,
        },
        select: {
            id: true,
        },
    });

    if (!task) {
        throw new Error("Task not found");
    }

    const activities = await prisma.activity.findMany({
        where: {
            entityId: taskId,
            entityType: "TASK",
        },
        select: activitySelect,
        orderBy: {
            createdAt: "desc",
        },
    });

    return withTargets(activities);
};

// Lists activity for a set of projects, newest first. With includeWorkspace the
// workspace's own events (members joining, deleted projects) are part of it.
const listActivities = async ({
    projectIds,
    workspaceId,
    includeWorkspace,
    page = 1,
    limit = 20,
}) => {
    // Activity has no foreign key to tasks, so the join is written by hand to
    // avoid loading every task ID into memory. All values are bound parameters.
    const rows = await prisma.$queryRaw`
        SELECT a."id"
        FROM "Activity" a
        LEFT JOIN "Task" t ON a."entityType" = 'TASK' AND t."id" = a."entityId"
        WHERE (a."entityType" = 'TASK' AND t."projectId" = ANY(${projectIds}))
           OR (a."entityType" = 'PROJECT' AND a."entityId" = ANY(${projectIds}))
           OR (${includeWorkspace} AND a."entityType" = 'WORKSPACE' AND a."entityId" = ${workspaceId})
        ORDER BY a."createdAt" DESC, a."id"
        LIMIT ${limit + 1} OFFSET ${(page - 1) * limit}
    `;

    const activities = await prisma.activity.findMany({
        where: { id: { in: rows.slice(0, limit).map((row) => row.id) } },
        select: activitySelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });

    return {
        activities: await withTargets(activities),
        pagination: { page, limit, hasMore: rows.length > limit },
    };
};

export const getProjectActivities = ({ projectId, workspaceId, page, limit }) =>
    listActivities({
        projectIds: [projectId],
        workspaceId,
        includeWorkspace: false,
        page,
        limit,
    });

export const getWorkspaceActivities = async ({
    workspaceId,
    userId,
    workspaceRole,
    page,
    limit,
}) => {
    const projects = await prisma.project.findMany({
        where: accessibleProjects({ workspaceId, userId, workspaceRole }),
        select: { id: true },
    });

    return listActivities({
        projectIds: projects.map((project) => project.id),
        workspaceId,
        includeWorkspace: true,
        page,
        limit,
    });
};
