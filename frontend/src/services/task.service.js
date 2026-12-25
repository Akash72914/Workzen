import api from "./api";

const path = (workspaceId, projectId, taskId = "") =>
  `/workspaces/${workspaceId}/projects/${projectId}/tasks${taskId && `/${taskId}`}`;

// Tasks across every project the signed-in user can open.
export const getWorkspaceTasks = (workspaceId, params) =>
  api.get(`/workspaces/${workspaceId}/tasks`, { params });

export const getProjectTasks = async (workspaceId, projectId) =>
  (await api.get(path(workspaceId, projectId))).tasks;

export const getTask = async (workspaceId, projectId, taskId) =>
  (await api.get(path(workspaceId, projectId, taskId))).task;

export const createTask = async (workspaceId, projectId, details) =>
  (await api.post(path(workspaceId, projectId), details)).task;

export const updateTask = async (workspaceId, projectId, taskId, changes) =>
  (await api.patch(path(workspaceId, projectId, taskId), changes)).task;

export const deleteTask = (workspaceId, projectId, taskId) =>
  api.delete(path(workspaceId, projectId, taskId));

export const getTaskActivities = async (workspaceId, projectId, taskId) =>
  (await api.get(`${path(workspaceId, projectId, taskId)}/activities`))
    .activities;

export const getComments = async (workspaceId, projectId, taskId) =>
  (await api.get(`${path(workspaceId, projectId, taskId)}/comments`)).comments;

export const addComment = (workspaceId, projectId, taskId, content) =>
  api.post(`${path(workspaceId, projectId, taskId)}/comments`, { content });

export const updateComment = (workspaceId, projectId, taskId, commentId, content) =>
  api.patch(`${path(workspaceId, projectId, taskId)}/comments/${commentId}`, {
    content,
  });

export const deleteComment = (workspaceId, projectId, taskId, commentId) =>
  api.delete(`${path(workspaceId, projectId, taskId)}/comments/${commentId}`);
