import {
    createProject,
    deleteProject,
    getProjectById,
    getWorkspaceProjects,
    updateProject,
} from "../services/project.service.js";
import { HttpError } from "../utils/errors.js";

export const createProjectController = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceId;
        const { name, description, status, priority, startDate, dueDate } =
            req.body;

        const project = await createProject({
            workspaceId,
            userId: req.user.id,
            name,
            description,
            status,
            priority,
            startDate,
            dueDate,
        });

        return res.status(201).json({
            success: true,
            message: "Project created successfully",
            project,
        });
    } catch (error) {
        if (error instanceof HttpError) {
            return res
                .status(error.status)
                .json({ success: false, message: error.message });
        }

        console.log("Create project error:", error);

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const getProjectsController = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceId;

        const projects = await getWorkspaceProjects({
            workspaceId,
            userId: req.user.id,
            workspaceRole: req.workspaceRole,
        });

        return res.status(200).json({ success: true, projects });
    } catch (error) {
        console.log("Get projects error:", error);

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const getProjectController = async (req, res) => {
    try {
        const projectId = req.params.projectId;
        const workspaceId = req.params.workspaceId;

        const project = await getProjectById({ projectId, workspaceId });

        if (!project) {
            return res
                .status(404)
                .json({ success: false, message: "Project not found" });
        }

        return res.status(200).json({ success: true, project });
    } catch (error) {
        console.log("Get project error:", error);

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const updateProjectController = async (req, res) => {
    try {
        const projectId = req.params.projectId;
        const workspaceId = req.params.workspaceId;
        const { name, description, status, priority, startDate, dueDate } =
            req.body;

        const project = await updateProject({
            projectId,
            workspaceId,
            userId: req.user.id,
            name,
            description,
            status,
            priority,
            startDate,
            dueDate,
        });

        if (!project) {
            return res
                .status(404)
                .json({ success: false, message: "Project not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Project updated successfully",
            project,
        });
    } catch (error) {
        if (error instanceof HttpError) {
            return res
                .status(error.status)
                .json({ success: false, message: error.message });
        }

        console.log("Update project error:", error);

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};

export const deleteProjectController = async (req, res) => {
    try {
        const projectId = req.params.projectId;
        const workspaceId = req.params.workspaceId;

        const deletedProject = await deleteProject({
            projectId,
            workspaceId,
            userId: req.user.id,
        });

        if (!deletedProject) {
            return res
                .status(404)
                .json({ success: false, message: "Project not found" });
        }

        return res
            .status(200)
            .json({ success: true, message: "Project deleted successfully" });
    } catch (error) {
        console.log("Delete project error:", error);

        return res
            .status(500)
            .json({ success: false, message: "Internal server error" });
    }
};
