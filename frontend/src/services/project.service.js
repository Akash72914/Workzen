import api from "./api";

const path = (workspaceId, projectId = "") =>
  `/workspaces/${workspaceId}/projects${projectId && `/${projectId}`}`;

export const getProjects = async (workspaceId) =>
  (await api.get(path(workspaceId))).projects;

export const getProject = async (workspaceId, projectId) =>
  (await api.get(path(workspaceId, projectId))).project;

export const createProject = async (workspaceId, details) =>
  (await api.post(path(workspaceId), details)).project;

export const updateProject = async (workspaceId, projectId, changes) =>
  (await api.patch(path(workspaceId, projectId), changes)).project;

export const deleteProject = (workspaceId, projectId) =>
  api.delete(path(workspaceId, projectId));

export const getProjectActivities = (workspaceId, projectId, params) =>
  api.get(`${path(workspaceId, projectId)}/activities`, { params });

export const addProjectMember = (workspaceId, projectId, details) =>
  api.post(`${path(workspaceId, projectId)}/members`, details);

export const updateProjectMemberRole = (workspaceId, projectId, memberId, role) =>
  api.patch(`${path(workspaceId, projectId)}/members/${memberId}`, { role });

export const removeProjectMember = (workspaceId, projectId, memberId) =>
  api.delete(`${path(workspaceId, projectId)}/members/${memberId}`);
