import express from "express";
import { authUser } from "../middleware/auth.middleware.js";
import {
    deleteWorkspaceController,
    getWorkspaceController,
    getWorkspacesController,
    ownershipTransferController,
    updateWorkspaceController,
    workspaceController,
} from "../controllers/workspace.controller.js";
import {
    dashboardController,
    searchController,
    workspaceTasksController,
} from "../controllers/insight.controller.js";
import {
    requireWorkspaceMember,
    requireWorkspaceRole,
} from "../middleware/workspace.middleware.js";
import {
    createWorkspaceValidator,
    dashboardValidator,
    searchValidator,
    transferOwnershipValidator,
    updateWorkspaceValidator,
    workspaceTasksValidator,
} from "../validators/workspace.validator.js";
import { validateIdParams, validateRequest } from "../middleware/validate.middleware.js";

const workspaceRouter = express.Router();

validateIdParams(workspaceRouter, "workspaceId");

workspaceRouter.post(
    "/",
    authUser,
    createWorkspaceValidator,
    validateRequest,
    workspaceController,
);
workspaceRouter.get("/", authUser, getWorkspacesController);
workspaceRouter.get("/:workspaceId", authUser, getWorkspaceController);
workspaceRouter.patch(
    "/:workspaceId",
    authUser,
    requireWorkspaceRole("OWNER", "ADMIN"),
    updateWorkspaceValidator,
    validateRequest,
    updateWorkspaceController,
);
workspaceRouter.delete(
    "/:workspaceId",
    authUser,
    requireWorkspaceRole("OWNER"),
    deleteWorkspaceController,
);
workspaceRouter.patch(
    "/:workspaceId/owner",
    authUser,
    requireWorkspaceRole("OWNER"),
    transferOwnershipValidator,
    validateRequest,
    ownershipTransferController,
);

workspaceRouter.get(
    "/:workspaceId/dashboard",
    authUser,
    requireWorkspaceMember,
    dashboardValidator,
    validateRequest,
    dashboardController,
);
workspaceRouter.get(
    "/:workspaceId/search",
    authUser,
    requireWorkspaceMember,
    searchValidator,
    validateRequest,
    searchController,
);
workspaceRouter.get(
    "/:workspaceId/tasks",
    authUser,
    requireWorkspaceMember,
    workspaceTasksValidator,
    validateRequest,
    workspaceTasksController,
);

export default workspaceRouter;
