import express from "express";
import { authUser } from "../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../middleware/workspace.middleware.js";
import { requireProjectAccess } from "../middleware/project.middleware.js";
import {
    validateIdParams,
    validateRequest,
} from "../middleware/validate.middleware.js";
import { getTaskActivitiesController } from "../controllers/activity.controller.js";
import {
    projectActivitiesController,
    workspaceActivitiesController,
} from "../controllers/insight.controller.js";
import { paginationValidator } from "../validators/workspace.validator.js";

const activityRouter = express.Router();

validateIdParams(activityRouter, "workspaceId", "projectId", "taskId");

activityRouter.get(
    "/:workspaceId/activities",
    authUser,
    requireWorkspaceMember,
    paginationValidator,
    validateRequest,
    workspaceActivitiesController,
);

activityRouter.get(
    "/:workspaceId/projects/:projectId/activities",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess(),
    paginationValidator,
    validateRequest,
    projectActivitiesController,
);

activityRouter.get(
    "/:workspaceId/projects/:projectId/tasks/:taskId/activities",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess(),
    getTaskActivitiesController,
);

export default activityRouter;
