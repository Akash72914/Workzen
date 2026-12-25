import prisma from "../config/prisma.js";
import { isWorkspaceManager } from "../utils/access.js";

// Must run after a workspace middleware, which sets req.workspaceRole.
// Workspace owners and admins can open every project. Members can only open
// projects they belong to, and project VIEWERs cannot change anything.
export const requireProjectAccess = ({ write = false } = {}) => {
    return async (req, res, next) => {
        try {
            const { workspaceId, projectId } = req.params;

            const project = await prisma.project.findFirst({
                where: {
                    id: projectId,
                    workspaceId,
                },
                select: {
                    members: {
                        where: { userId: req.user.id },
                        select: { role: true },
                    },
                },
            });

            if (!project) {
                return res
                    .status(404)
                    .json({ success: false, message: "Project not found" });
            }

            if (isWorkspaceManager(req.workspaceRole)) return next();

            const projectRole = project.members[0]?.role;

            if (!projectRole) {
                return res.status(403).json({
                    success: false,
                    message: "You do not have access to this project",
                });
            }

            if (write && projectRole === "VIEWER") {
                return res.status(403).json({
                    success: false,
                    message: "Viewers have read-only access to this project",
                });
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};
