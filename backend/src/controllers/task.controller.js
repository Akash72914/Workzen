import {
    createTask,
    deleteTask,
    getProjectTasks,
    getTaskById,
    updateTask,
} from "../services/task.service.js";
import { HttpError } from "../utils/errors.js";

export const createTaskController = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceId;
        const projectId = req.params.projectId;
        const userId = req.user.id;
        const {
            title,
            description,
            status,
            priority,
            assigneeId,
            startDate,
            dueDate,
            labels,
        } = req.body;

        const task = await createTask({
            workspaceId,
            projectId,
            userId,
            title,
            description,
            status,
            priority,
            assigneeId,
            startDate,
            dueDate,
            labels,
        });

        return res.status(201).json({
            success: true,
            message: "Task created successfully",
            task: task,
        });
    } catch (error) {
        if (error instanceof HttpError) {
            return res
                .status(error.status)
                .json({ success: false, message: error.message });
        }

        console.error("Task creation error:", error);

        if (error.message === "Project not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        if (error.message === "Assignee is not a member of this project") {
            return res
                .status(400)
                .json({ success: false, message: error.message });
        }

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const getProjectTasksController = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceId;
        const projectId = req.params.projectId;

        const tasks = await getProjectTasks({ workspaceId, projectId });

        return res.status(200).json({ success: true, tasks });
    } catch (error) {
        console.error("Task listing error:", error);

        if (error.message === "Project not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const getTaskByIdController = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceId;
        const projectId = req.params.projectId;
        const taskId = req.params.taskId;

        const task = await getTaskById({ workspaceId, projectId, taskId });

        return res.status(200).json({ success: true, task });
    } catch (error) {
        console.error("Task error:", error);

        if (error.message === "Project not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        if (error.message === "Task not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const updateTaskController = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceId;
        const projectId = req.params.projectId;
        const taskId = req.params.taskId;
        const userId = req.user.id;
        const {
            title,
            description,
            status,
            priority,
            assigneeId,
            startDate,
            dueDate,
            labels,
        } = req.body;

        const updatedTask = await updateTask({
            workspaceId,
            projectId,
            taskId,
            userId,
            title,
            description,
            status,
            priority,
            assigneeId,
            startDate,
            dueDate,
            labels,
        });

        return res.status(200).json({
            success: true,
            message: "Task updated successfully",
            task: updatedTask,
        });
    } catch (error) {
        if (error instanceof HttpError) {
            return res
                .status(error.status)
                .json({ success: false, message: error.message });
        }

        console.error("Task update error:", error);

        if (error.message === "Project not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        if (error.message === "Task not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        if (error.message === "Assignee is not a member of this project") {
            return res
                .status(400)
                .json({ success: false, message: error.message });
        }

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const deleteTaskController = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceId;
        const projectId = req.params.projectId;
        const taskId = req.params.taskId;

        await deleteTask({
            workspaceId,
            projectId,
            taskId,
            userId: req.user.id,
        });

        return res.status(200).json({
            success: true,
            message: "Task deleted successfully",
        });
    } catch (error) {
        console.error("Delete task error:", error);

        if (error.message === "Project not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        if (error.message === "Task not found") {
            return res
                .status(404)
                .json({ success: false, message: error.message });
        }

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};
