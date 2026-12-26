import prisma from "../config/prisma.js";
import { createActivity } from "./activity.service.js";
import { invalidateWorkspace, projectTasksCache } from "./cache.service.js";
import { createNotification } from "./notification.service.js";
import { accessibleProjects } from "../utils/access.js";
import { remember } from "../utils/cache.js";
import { assertDateOrder, toDate } from "../utils/dates.js";

const taskSelect = {
    id: true,
    title: true,
    description: true,
    status: true,
    priority: true,
    startDate: true,
    dueDate: true,
    projectId: true,
    assigneeId: true,
    createdAt: true,
    updatedAt: true,
    assignee: {
        select: {
            id: true,
            name: true,
            email: true,
        },
    },
    labels: {
        select: {
            label: {
                select: {
                    id: true,
                    name: true,
                    color: true,
                },
            },
        },
    },
    _count: {
        select: {
            comments: true,
        },
    },
};

const formatTask = ({ labels, _count, ...task }) => ({
    ...task,
    labels: labels
        .map(({ label }) => label)
        .sort((a, b) => a.name.localeCompare(b.name)),
    commentCount: _count.comments,
});

// Named after the design tokens the frontend maps them to.
const LABEL_COLORS = ["indigo", "teal", "amber", "violet"];

const labelColor = (name) =>
    LABEL_COLORS[
        [...name].reduce((total, letter) => total + letter.codePointAt(0), 0) %
            LABEL_COLORS.length
    ];

// Replaces the labels of a task, creating project labels that do not exist yet.
const setTaskLabels = async (tx, { projectId, taskId, names }) => {
    await tx.label.createMany({
        data: names.map((name) => ({ projectId, name, color: labelColor(name) })),
        skipDuplicates: true,
    });

    const labels = await tx.label.findMany({
        where: { projectId, name: { in: names } },
        select: { id: true },
    });

    await tx.taskLabel.deleteMany({ where: { taskId } });
    await tx.taskLabel.createMany({
        data: labels.map((label) => ({ taskId, labelId: label.id })),
    });
};

const notifyAssignee = (tx, task) =>
    createNotification({
        userId: task.assigneeId,
        type: "TASK_ASSIGNED",
        title: "Task Assigned",
        message: `You have been assigned to the task "${task.title}".`,
        db: tx,
    });

export const createTask = async ({
    workspaceId,
    projectId,
    userId,
    title,
    description,
    status,
    priority,
    assigneeId,
    startDate,
    dueDate,
    labels = [],
}) => {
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

    if (assigneeId) {
        const assignee = await prisma.projectMember.findFirst({
            where: {
                userId: assigneeId,
                projectId,
            },
            select: {
                id: true,
            },
        });

        if (!assignee) {
            throw new Error("Assignee is not a member of this project");
        }
    }

    const start = toDate(startDate);
    const due = toDate(dueDate);

    assertDateOrder(start, due);

    const createdTask = await prisma.$transaction(async (tx) => {
        const { id } = await tx.task.create({
            data: {
                title,
                description,
                status,
                priority,
                startDate: start,
                dueDate: due,
                projectId,
                assigneeId: assigneeId || null,
            },
            select: {
                id: true,
            },
        });

        if (labels.length > 0) {
            await setTaskLabels(tx, { projectId, taskId: id, names: labels });
        }

        const task = formatTask(
            await tx.task.findUnique({ where: { id }, select: taskSelect }),
        );

        await createActivity({
            userId,
            action: "CREATED",
            entityId: task.id,
            entityType: "TASK",
            metadata: {
                title: task.title,
            },
            db: tx,
        });

        if (task.assigneeId && task.assigneeId !== userId) {
            await notifyAssignee(tx, task);
        }

        return task;
    });

    await invalidateWorkspace(workspaceId, [projectId]);

    return createdTask;
};

export const getProjectTasks = async ({ workspaceId, projectId }) => {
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

    return remember({
        ...projectTasksCache(projectId),
        load: async () => {
            const tasks = await prisma.task.findMany({
                where: {
                    projectId,
                },
                select: taskSelect,
                orderBy: {
                    createdAt: "desc",
                },
            });

            return tasks.map(formatTask);
        },
    });
};

const TASK_ORDER = {
    dueDate: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    priority: [{ priority: "desc" }, { createdAt: "desc" }],
    recent: [{ createdAt: "desc" }],
};

// Tasks across every project the member can open. Archived projects are left
// out, because nobody is expected to work on them.
export const getWorkspaceTasks = async ({
    workspaceId,
    userId,
    workspaceRole,
    assigneeId,
    status,
    priority,
    search,
    dueFrom,
    dueTo,
    sort = "dueDate",
    page,
    limit,
}) => {
    const contains = { contains: search, mode: "insensitive" };

    const where = {
        project: {
            ...accessibleProjects({ workspaceId, userId, workspaceRole }),
            status: { not: "ARCHIVED" },
        },
        ...(assigneeId && { assigneeId }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...((dueFrom || dueTo) && {
            dueDate: {
                ...(dueFrom && { gte: new Date(dueFrom) }),
                ...(dueTo && { lte: new Date(`${dueTo}T23:59:59.999Z`) }),
            },
        }),
        ...(search && {
            OR: [
                { title: contains },
                { description: contains },
                { project: { name: contains } },
            ],
        }),
    };

    const [tasks, total] = await prisma.$transaction([
        prisma.task.findMany({
            where,
            select: {
                ...taskSelect,
                project: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: [...TASK_ORDER[sort], { id: "asc" }],
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.task.count({ where }),
    ]);

    return {
        tasks: tasks.map(formatTask),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

export const getTaskById = async ({ workspaceId, projectId, taskId }) => {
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
        select: taskSelect,
    });

    if (!task) {
        throw new Error("Task not found");
    }

    return formatTask(task);
};

export const updateTask = async ({
    workspaceId,
    projectId,
    taskId,
    userId,
    title,
    description,
    status,
    priority,
    assigneeId,
    startDate,
    dueDate,
    labels,
}) => {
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
            title: true,
            description: true,
            status: true,
            priority: true,
            assigneeId: true,
            startDate: true,
            dueDate: true,
        },
    });

    if (!task) {
        throw new Error("Task not found");
    }

    if (assigneeId && assigneeId !== task.assigneeId) {
        const assignee = await prisma.projectMember.findFirst({
            where: {
                userId: assigneeId,
                projectId,
            },
            select: {
                id: true,
            },
        });

        if (!assignee) {
            throw new Error("Assignee is not a member of this project");
        }
    }

    const data = {};

    if (title !== undefined) {
        data.title = title;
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
    if (assigneeId !== undefined) {
        data.assigneeId = assigneeId;
    }
    if (startDate !== undefined) {
        data.startDate = toDate(startDate);
    }
    if (dueDate !== undefined) {
        data.dueDate = toDate(dueDate);
    }

    assertDateOrder(
        data.startDate === undefined ? task.startDate : data.startDate,
        data.dueDate === undefined ? task.dueDate : data.dueDate,
    );

    const savedTask = await prisma.$transaction(async (tx) => {
        if (labels !== undefined) {
            await setTaskLabels(tx, { projectId, taskId, names: labels });
        }

        const updatedTask = formatTask(
            await tx.task.update({
                where: {
                    id: taskId,
                },
                data,
                select: taskSelect,
            }),
        );

        const activities = [];

        if (task.status !== updatedTask.status) {
            activities.push({
                action: "STATUS_CHANGED",
                metadata: {
                    oldValue: task.status,
                    newValue: updatedTask.status,
                },
            });
        }

        if (task.title !== updatedTask.title) {
            activities.push({
                action: "UPDATED",
                metadata: {
                    field: "title",
                    oldValue: task.title,
                    newValue: updatedTask.title,
                },
            });
        }

        if (task.description !== updatedTask.description) {
            activities.push({
                action: "UPDATED",
                metadata: {
                    field: "description",
                    oldValue: task.description,
                    newValue: updatedTask.description,
                },
            });
        }

        if (task.priority !== updatedTask.priority) {
            activities.push({
                action: "UPDATED",
                metadata: {
                    field: "priority",
                    oldValue: task.priority,
                    newValue: updatedTask.priority,
                },
            });
        }

        for (const field of ["startDate", "dueDate"]) {
            const oldValue = task[field]?.toISOString() ?? null;
            const newValue = updatedTask[field]?.toISOString() ?? null;

            if (oldValue !== newValue) {
                activities.push({
                    action: "UPDATED",
                    metadata: { field, oldValue, newValue },
                });
            }
        }

        if (task.assigneeId !== updatedTask.assigneeId) {
            activities.push({
                action: updatedTask.assigneeId ? "ASSIGNED" : "UNASSIGNED",
                metadata: {
                    oldAssigneeId: task.assigneeId,
                    newAssigneeId: updatedTask.assigneeId,
                },
            });
        }

        for (const activity of activities) {
            await createActivity({
                userId,
                action: activity.action,
                entityId: taskId,
                entityType: "TASK",
                metadata: activity.metadata,
                db: tx,
            });
        }

        if (
            task.assigneeId !== updatedTask.assigneeId &&
            updatedTask.assigneeId !== null &&
            updatedTask.assigneeId !== userId
        ) {
            await notifyAssignee(tx, updatedTask);
        }

        if (
            task.status !== updatedTask.status &&
            updatedTask.assigneeId !== null &&
            updatedTask.assigneeId !== userId
        ) {
            await createNotification({
                userId: updatedTask.assigneeId,
                type: "TASK_STATUS_CHANGED",
                title: "Task Status Updated",
                message: `"${updatedTask.title}" moved from ${task.status} to ${updatedTask.status}.`,
                db: tx,
            });
        }

        return updatedTask;
    });

    await invalidateWorkspace(workspaceId, [projectId]);

    return savedTask;
};

export const deleteTask = async ({
    workspaceId,
    projectId,
    taskId,
    userId,
}) => {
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

    const removedTask = await prisma.$transaction(async (tx) => {
        const deletedTask = await tx.task.delete({
            where: {
                id: taskId,
            },
        });

        // Recorded on the project, because the task itself is gone.
        await createActivity({
            userId,
            action: "DELETED",
            entityId: projectId,
            entityType: "PROJECT",
            metadata: { taskTitle: deletedTask.title },
            db: tx,
        });

        return deletedTask;
    });

    await invalidateWorkspace(workspaceId, [projectId]);

    return removedTask;
};
