import express from "express";
import { authUser } from "../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../middleware/workspace.middleware.js";
import { requireProjectAccess } from "../middleware/project.middleware.js";
import { validateIdParams, validateRequest } from "../middleware/validate.middleware.js";
import {
    createTaskController,
    deleteTaskController,
    getProjectTasksController,
    getTaskByIdController,
    updateTaskController,
} from "../controllers/task.controller.js";
import {
    createTaskValidator,
    updateTaskValidator,
} from "../validators/task.validator.js";
import {
    createCommentController,
    deleteCommentController,
    getTaskCommentsController,
    updateCommentController,
} from "../controllers/comment.controller.js";
import {
    createCommentValidator,
    updateCommentValidator,
} from "../validators/comment.validator.js";

const taskRouter = express.Router();

validateIdParams(
    taskRouter,
    "workspaceId",
    "projectId",
    "taskId",
    "commentId",
);

taskRouter.post(
    "/:workspaceId/projects/:projectId/tasks",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess({ write: true }),
    createTaskValidator,
    validateRequest,
    createTaskController,
);

taskRouter.get(
    "/:workspaceId/projects/:projectId/tasks",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess(),
    getProjectTasksController,
);

taskRouter.get(
    "/:workspaceId/projects/:projectId/tasks/:taskId",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess(),
    getTaskByIdController,
);

taskRouter.patch(
    "/:workspaceId/projects/:projectId/tasks/:taskId",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess({ write: true }),
    updateTaskValidator,
    validateRequest,
    updateTaskController,
);

taskRouter.delete(
    "/:workspaceId/projects/:projectId/tasks/:taskId",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess({ write: true }),
    deleteTaskController,
);

taskRouter.post(
    "/:workspaceId/projects/:projectId/tasks/:taskId/comments",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess({ write: true }),
    createCommentValidator,
    validateRequest,
    createCommentController,
);

taskRouter.get(
    "/:workspaceId/projects/:projectId/tasks/:taskId/comments",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess(),
    getTaskCommentsController,
);

taskRouter.patch(
    "/:workspaceId/projects/:projectId/tasks/:taskId/comments/:commentId",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess({ write: true }),
    updateCommentValidator,
    validateRequest,
    updateCommentController,
);

taskRouter.delete(
    "/:workspaceId/projects/:projectId/tasks/:taskId/comments/:commentId",
    authUser,
    requireWorkspaceMember,
    requireProjectAccess({ write: true }),
    deleteCommentController,
);

export default taskRouter;
