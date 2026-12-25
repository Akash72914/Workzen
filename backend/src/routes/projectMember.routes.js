import express from "express";
import { authUser } from "../middleware/auth.middleware.js";
import {
    requireWorkspaceMember,
    requireWorkspaceRole,
} from "../middleware/workspace.middleware.js";
import { requireProjectAccess } from "../middleware/project.middleware.js";
import { validateIdParams, validateRequest } from "../middleware/validate.middleware.js";
import {
    addProjectMemberValidator,
    updateProjectMemberRoleValidator,
} from "../validators/projectMember.validator.js";
import {
    addProjectMemberController,
    projectMembersController,
    removeProjectMemberController,
    updateProjectMemberRoleController,
} from "../controllers/projectMember.controller.js";

const projectMemberRouter = express.Router();

validateIdParams(projectMemberRouter, "workspaceId", "projectId", "memberId");

projectMemberRouter.post(
    "/:workspaceId/projects/:projectId/members",
    authUser,
    requireWorkspaceRole("OWNER", "ADMIN"),
    addProjectMemberValidator,
    validateRequest,
    addProjectMemberController,
);

projectMemberRouter.get(
    "/:workspaceId/projects/:projectId/members",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess(),
    projectMembersController,
);

projectMemberRouter.patch(
    "/:workspaceId/projects/:projectId/members/:memberId",
    authUser,
    requireWorkspaceRole("OWNER", "ADMIN"),
    updateProjectMemberRoleValidator,
    validateRequest,
    updateProjectMemberRoleController,
);

projectMemberRouter.delete(
    "/:workspaceId/projects/:projectId/members/:memberId",
    authUser,
    requireWorkspaceRole("OWNER", "ADMIN"),
    removeProjectMemberController,
);

export default projectMemberRouter;
