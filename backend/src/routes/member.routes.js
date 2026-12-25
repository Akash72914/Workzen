import express from "express";
import { authUser } from "../middleware/auth.middleware.js";
import {
    requireWorkspaceMember,
    requireWorkspaceRole,
} from "../middleware/workspace.middleware.js";
import {
    addMemberController,
    getMembersController,
    removeMemberController,
    updateMemberRoleController,
    leaveWorkspaceController,
} from "../controllers/member.controller.js";
import {
    addMemberValidator,
    updateMemberRoleValidator,
} from "../validators/member.validator.js";
import { validateIdParams, validateRequest } from "../middleware/validate.middleware.js";
import { requireMemberRolePermission } from "../middleware/member.middleware.js";

const memberRouter = express.Router();

validateIdParams(memberRouter, "workspaceId", "memberId");

memberRouter.post(
    "/:workspaceId/members",
    authUser,
    requireWorkspaceRole("OWNER", "ADMIN"),
    addMemberValidator,
    validateRequest,
    requireMemberRolePermission,
    addMemberController,
);
memberRouter.get(
    "/:workspaceId/members",
    authUser,
    requireWorkspaceMember,
    getMembersController,
);
memberRouter.patch(
    "/:workspaceId/members/:memberId",
    authUser,
    requireWorkspaceRole("OWNER"),
    updateMemberRoleValidator,
    validateRequest,
    requireMemberRolePermission,
    updateMemberRoleController,
);
memberRouter.delete(
    "/:workspaceId/members/me",
    authUser,
    requireWorkspaceMember,
    leaveWorkspaceController,
);
memberRouter.delete(
    "/:workspaceId/members/:memberId",
    authUser,
    requireWorkspaceRole("OWNER"),
    removeMemberController,
);

export default memberRouter;
