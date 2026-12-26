import prisma from "../config/prisma.js";
import { createActivity } from "./activity.service.js";
import { invalidateWorkspace } from "./cache.service.js";
import { createNotification } from "./notification.service.js";
import { isUniqueViolation } from "../utils/errors.js";

// Leaving a workspace also ends every project membership inside it. Without
// this, someone who is added back later would silently regain their old
// projects, and open tasks would stay assigned to a person who cannot see them.
const removeMembership = async ({ member, workspaceId, actorId }) => {
    // Their teams and task lists change as well.
    const projects = await prisma.project.findMany({
        where: {
            workspaceId,
            OR: [
                { members: { some: { userId: member.userId } } },
                { tasks: { some: { assigneeId: member.userId } } },
            ],
        },
        select: { id: true },
    });

    const removed = await prisma.$transaction(async (tx) => {
        await tx.projectMember.deleteMany({
            where: {
                userId: member.userId,
                project: { workspaceId },
            },
        });

        await tx.task.updateMany({
            where: {
                assigneeId: member.userId,
                status: { not: "DONE" },
                project: { workspaceId },
            },
            data: {
                assigneeId: null,
            },
        });

        const removedMember = await tx.workspaceMember.delete({
            where: {
                id: member.id,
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
            action: "MEMBER_REMOVED",
            entityId: workspaceId,
            entityType: "WORKSPACE",
            metadata: {
                memberId: member.userId,
                memberName: removedMember.user.name,
            },
            db: tx,
        });

        return removedMember;
    });

    await invalidateWorkspace(
        workspaceId,
        projects.map((project) => project.id),
    );

    return removed;
};

export const addWorkspaceMember = async ({
    workspaceId,
    email,
    role,
    actorId,
}) => {
    const user = await prisma.user.findUnique({
        where: {
            email,
        },
        select: {
            id: true,
            name: true,
            email: true,
        },
    });

    if (!user) {
        throw new Error("User not found");
    }

    const userId = user.id;

    const workspace = await prisma.workspace.findUnique({
        where: {
            id: workspaceId,
        },
        select: {
            id: true,
            name: true,
        },
    });

    if (!workspace) {
        throw new Error("Workspace not found");
    }

    const existingMember = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId,
                workspaceId,
            },
        },
    });

    if (existingMember) {
        throw new Error("User is already a member");
    }

    const addMember = async (tx) => {
        const member = await tx.workspaceMember.create({
            data: {
                userId,
                workspaceId,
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
            entityId: workspaceId,
            entityType: "WORKSPACE",
            metadata: {
                memberId: userId,
                memberName: user.name,
                memberEmail: user.email,
                role,
            },
            db: tx,
        });

        await createNotification({
            userId,
            type: "MEMBER_ADDED",
            title: "Added to Workspace",
            message: `You have been added to the workspace "${workspace.name}".`,
            db: tx,
        });

        return member;
    };

    try {
        const member = await prisma.$transaction(addMember);
        await invalidateWorkspace(workspaceId);

        return member;
    } catch (error) {
        // Two simultaneous requests can both pass the check above.
        if (isUniqueViolation(error)) {
            throw new Error("User is already a member");
        }

        throw error;
    }
};

export const getWorkspaceMembers = async ({ workspaceId }) => {
    const members = await prisma.workspaceMember.findMany({
        where: {
            workspaceId,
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

export const updateMemberRole = async ({ workspaceId, memberId, role }) => {
    const workspaceMember = await prisma.workspaceMember.findUnique({
        where: {
            id: memberId,
        },
        select: {
            id: true,
            role: true,
            userId: true,
            workspaceId: true,
            workspace: {
                select: { ownerId: true },
            },
            user: {
                select: { id: true, name: true, email: true },
            },
        },
    });

    if (!workspaceMember) {
        throw new Error("Workspace member not found");
    }

    if (workspaceMember.workspaceId !== workspaceId) {
        throw new Error("Workspace member does not belong to this workspace");
    }

    if (workspaceMember.userId === workspaceMember.workspace.ownerId) {
        throw new Error("Cannot change the workspace owner's role");
    }

    const updatedMember = await prisma.workspaceMember.update({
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

    await invalidateWorkspace(workspaceId);

    return updatedMember;
};

export const removeWorkspaceMember = async ({
    workspaceId,
    memberId,
    actorId,
}) => {
    const workspaceMember = await prisma.workspaceMember.findUnique({
        where: {
            id: memberId,
        },
        select: {
            id: true,
            workspaceId: true,
            userId: true,
            workspace: {
                select: { ownerId: true },
            },
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                },
            },
        },
    });

    if (!workspaceMember) {
        throw new Error("Workspace member not found");
    }

    if (workspaceMember.workspaceId !== workspaceId) {
        throw new Error("Workspace member does not belong to this workspace");
    }

    if (workspaceMember.userId === workspaceMember.workspace.ownerId) {
        throw new Error("Cannot remove the workspace owner");
    }

    return removeMembership({ member: workspaceMember, workspaceId, actorId });
};

export const leaveWorkspace = async ({ workspaceId, userId }) => {
    const workspaceMember = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId,
                workspaceId,
            },
        },
        select: {
            id: true,
            userId: true,
            workspace: {
                select: {
                    ownerId: true,
                },
            },
        },
    });

    if (!workspaceMember) {
        throw new Error("You are not a member of this workspace");
    }

    if (userId === workspaceMember.workspace.ownerId) {
        throw new Error("Workspace owner cannot leave the workspace");
    }

    return removeMembership({
        member: workspaceMember,
        workspaceId,
        actorId: userId,
    });
};
