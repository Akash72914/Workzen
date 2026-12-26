import prisma from "../config/prisma.js";
import { accessibleProjects } from "../utils/access.js";
import { remember } from "../utils/cache.js";
import { dashboardCache } from "./cache.service.js";
import { getAccessibleProjectIds } from "./project.service.js";

const DAY = 24 * 60 * 60 * 1000;

const countBy = (groups, field) =>
    Object.fromEntries(groups.map((group) => [group[field], group._count]));

const sum = (counts) =>
    Object.values(counts).reduce((total, count) => total + count, 0);

export const getWorkspaceDashboard = async ({
    workspaceId,
    userId,
    workspaceRole,
    today = new Date().toISOString().slice(0, 10),
}) => {
    const projectIds = await getAccessibleProjectIds({
        workspaceId,
        userId,
        workspaceRole,
    });

    return remember({
        ...dashboardCache({ workspaceId, userId, projectIds, today }),
        load: () => loadDashboard({ workspaceId, userId, projectIds, today }),
    });
};

// Archived projects are finished business and would distort every number here.
const loadDashboard = async ({ workspaceId, userId, projectIds, today }) => {
    const projectScope = {
        workspaceId,
        ...(projectIds && { id: { in: projectIds } }),
    };
    const taskScope = {
        project: { ...projectScope, status: { not: "ARCHIVED" } },
    };
    const open = { status: { not: "DONE" } };
    const start = new Date(today);
    const tomorrow = new Date(start.getTime() + DAY);
    const nextWeek = new Date(start.getTime() + 7 * DAY);

    const [
        projectGroups,
        statusGroups,
        priorityGroups,
        mineGroups,
        workloadGroups,
        overdue,
        dueToday,
        dueThisWeek,
        memberCount,
    ] = await Promise.all([
        prisma.project.groupBy({
            by: ["status"],
            where: projectScope,
            _count: true,
        }),
        prisma.task.groupBy({ by: ["status"], where: taskScope, _count: true }),
        prisma.task.groupBy({
            by: ["priority"],
            where: { ...taskScope, ...open },
            _count: true,
        }),
        prisma.task.groupBy({
            by: ["status"],
            where: { ...taskScope, assigneeId: userId },
            _count: true,
        }),
        prisma.task.groupBy({
            by: ["assigneeId", "status"],
            where: taskScope,
            _count: true,
        }),
        prisma.task.count({
            where: { ...taskScope, ...open, dueDate: { lt: start } },
        }),
        prisma.task.count({
            where: { ...taskScope, ...open, dueDate: { gte: start, lt: tomorrow } },
        }),
        prisma.task.count({
            where: { ...taskScope, ...open, dueDate: { gte: start, lt: nextWeek } },
        }),
        prisma.workspaceMember.count({ where: { workspaceId } }),
    ]);

    const assignees = await prisma.user.findMany({
        where: {
            id: {
                in: workloadGroups
                    .map((group) => group.assigneeId)
                    .filter(Boolean),
            },
        },
        select: { id: true, name: true },
    });

    const names = new Map(assignees.map((user) => [user.id, user.name]));
    const workload = new Map();

    for (const { assigneeId, status, _count } of workloadGroups) {
        const entry = workload.get(assigneeId) ?? {
            userId: assigneeId,
            name: names.get(assigneeId) ?? "Unassigned",
            open: 0,
            done: 0,
        };

        entry[status === "DONE" ? "done" : "open"] += _count;
        workload.set(assigneeId, entry);
    }

    const projectsByStatus = countBy(projectGroups, "status");
    const tasksByStatus = countBy(statusGroups, "status");
    const mine = countBy(mineGroups, "status");

    return {
        projects: { total: sum(projectsByStatus), byStatus: projectsByStatus },
        tasks: {
            total: sum(tasksByStatus),
            completed: tasksByStatus.DONE ?? 0,
            overdue,
            dueToday,
            dueThisWeek,
            byStatus: tasksByStatus,
            openByPriority: countBy(priorityGroups, "priority"),
        },
        mine: { total: sum(mine), byStatus: mine },
        memberCount,
        workload: [...workload.values()].sort((a, b) => b.open - a.open),
    };
};

export const searchWorkspace = async ({
    workspaceId,
    userId,
    workspaceRole,
    text,
}) => {
    const projectScope = accessibleProjects({ workspaceId, userId, workspaceRole });
    const contains = { contains: text, mode: "insensitive" };

    const [projects, tasks] = await Promise.all([
        prisma.project.findMany({
            where: {
                ...projectScope,
                OR: [{ name: contains }, { description: contains }],
            },
            select: { id: true, name: true, status: true },
            orderBy: { updatedAt: "desc" },
            take: 5,
        }),
        prisma.task.findMany({
            where: {
                project: projectScope,
                OR: [{ title: contains }, { description: contains }],
            },
            select: {
                id: true,
                title: true,
                status: true,
                project: { select: { id: true, name: true } },
            },
            orderBy: { updatedAt: "desc" },
            take: 8,
        }),
    ]);

    return { projects, tasks };
};
