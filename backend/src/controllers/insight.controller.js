import {
    getProjectActivities,
    getWorkspaceActivities,
} from "../services/activity.service.js";
import {
    getWorkspaceDashboard,
    searchWorkspace,
} from "../services/insight.service.js";
import { getWorkspaceTasks } from "../services/task.service.js";

// Rejected promises reach the central error handler, so no try/catch is needed.
const memberScope = (req) => ({
    workspaceId: req.params.workspaceId,
    userId: req.user.id,
    workspaceRole: req.workspaceRole,
});

export const dashboardController = async (req, res) => {
    const dashboard = await getWorkspaceDashboard({
        ...memberScope(req),
        today: req.query.today,
    });

    return res.status(200).json({ success: true, dashboard });
};

export const searchController = async (req, res) => {
    const results = await searchWorkspace({
        ...memberScope(req),
        text: req.query.q.trim(),
    });

    return res.status(200).json({ success: true, ...results });
};

const pageOptions = (req, defaultLimit) => ({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || defaultLimit,
});

export const workspaceTasksController = async (req, res) => {
    const { assignee, status, priority, sort, dueFrom, dueTo } = req.query;

    const result = await getWorkspaceTasks({
        ...memberScope(req),
        ...pageOptions(req, 50),
        assigneeId: assignee === "me" ? req.user.id : undefined,
        status,
        priority,
        sort,
        dueFrom,
        dueTo,
        search: req.query.search?.trim(),
    });

    return res.status(200).json({ success: true, ...result });
};

export const workspaceActivitiesController = async (req, res) => {
    const result = await getWorkspaceActivities({
        ...memberScope(req),
        ...pageOptions(req, 20),
    });

    return res.status(200).json({ success: true, ...result });
};

export const projectActivitiesController = async (req, res) => {
    const result = await getProjectActivities({
        workspaceId: req.params.workspaceId,
        projectId: req.params.projectId,
        ...pageOptions(req, 20),
    });

    return res.status(200).json({ success: true, ...result });
};
