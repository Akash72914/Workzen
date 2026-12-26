import prisma from "../config/prisma.js";
import { createActivity } from "./activity.service.js";
import { invalidateWorkspace } from "./cache.service.js";
import { createNotification } from "./notification.service.js";
import { isUniqueViolation } from "../utils/errors.js";

export const addProjectMember = async ({
    workspaceId,
    projectId,
    userId,
    role,
    actorId,
}) => {
    const project = await prisma.project.findFirst({
        where: {
            id: projectId,
            workspaceId,
        },
        select: {
            id: true,
            name: true,
        },
    });

    if (!project) {
        throw new Error("Project not found");
    }

    const workspaceMember = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId,
                workspaceId,
            },
        },
        select: {
            id: true,
            user: { select: { name: true } },
        },
    });

    if (!workspaceMember) {
        throw new Error("User is not a member of this workspace");
    }

    const existingMember = await prisma.projectMember.findUnique({
        where: {
            userId_projectId: {
                userId,
                projectId,
            },
        },
    });

    if (existingMember) {
        throw new Error("User is already a member of this project");
    }

    const addMember = async (tx) => {
        const member = await tx.projectMember.create({
            data: {
                userId,
                projectId,
                role,
            },
            select: {
                id: true,
                role: true,
                createdAt: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });

        await createActivity({
            userId: actorId,
            action: "MEMBER_ADDED",
            entityId: projectId,
            entityType: "PROJECT",
            metadata: {
                memberId: userId,
                memberName: workspaceMember.user.name,
                role,
            },
            db: tx,
        });

        await createNotification({
            userId,
            type: "MEMBER_ADDED",
            title: "Added to Project",
            message: `You have been added to the project "${project.name}".`,
            db: tx,
        });

        return member;
    };

    try {
        const member = await prisma.$transaction(addMember);
        await invalidateWorkspace(workspaceId, [projectId]);

        return member;
    } catch (error) {
        // Two simultaneous requests can both pass the check above.
        if (isUniqueViolation(error)) {
            throw new Error("User is already a member of this project");
        }

        throw error;
    }
};

export const getProjectMembers = async ({ projectId, workspaceId }) => {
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

    const members = await prisma.projectMember.findMany({
        where: {
            projectId,
        },
        select: {
            id: true,
            role: true,
            createdAt: true,
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                },
            },
        },
        orderBy: {
            createdAt: "asc",
        },
    });

    return members;
};

export const updateProjectMemberRole = async ({
    workspaceId,
    projectId,
    memberId,
    role,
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

    const member = await prisma.projectMember.findFirst({
        where: {
            id: memberId,
            projectId,
        },
        select: {
            id: true,
        },
    });

    if (!member) {
        throw new Error("Project member not found");
    }

    const updatedMember = await prisma.projectMember.update({
        where: {
            id: memberId,
        },
        data: {
            role,
        },
        select: {
            id: true,
            role: true,
            createdAt: true,
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                },
            },
        },
    });

    await invalidateWorkspace(workspaceId, [projectId]);

    return updatedMember;
};

export const removeProjectMember = async ({
    workspaceId,
    projectId,
    memberId,
    actorId,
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

    const member = await prisma.projectMember.findFirst({
        where: {
            id: memberId,
            projectId,
        },
        select: {
            id: true,
        },
    });

    if (!member) {
        throw new Error("Project member not found");
    }

    const removedMember = await prisma.$transaction(async (tx) => {
        const deletedMember = await tx.projectMember.delete({
            where: {
                id: memberId,
            },
            select: {
                id: true,
                role: true,
                createdAt: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });

        // Only project members can hold tasks, so open work goes back to the pool.
        await tx.task.updateMany({
            where: {
                projectId,
                assigneeId: deletedMember.user.id,
                status: { not: "DONE" },
            },
            data: {
                assigneeId: null,
            },
        });

        await createActivity({
            userId: actorId,
            action: "MEMBER_REMOVED",
            entityId: projectId,
            entityType: "PROJECT",
            metadata: {
                memberId: deletedMember.user.id,
                memberName: deletedMember.user.name,
            },
            db: tx,
        });

        return deletedMember;
    });

    await invalidateWorkspace(workspaceId, [projectId]);

    return removedMember;
};
