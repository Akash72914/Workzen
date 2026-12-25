export const isWorkspaceManager = (role) => role === "OWNER" || role === "ADMIN";

// Prisma filter for the projects a workspace member is allowed to see.
export const accessibleProjects = ({ workspaceId, userId, workspaceRole }) => ({
    workspaceId,
    ...(isWorkspaceManager(workspaceRole)
        ? {}
        : { members: { some: { userId } } }),
});
