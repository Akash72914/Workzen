import api from "./api";

const path = (workspaceId) => `/workspaces/${workspaceId}`;

export const getWorkspaces = async () =>
  (await api.get("/workspaces")).workspaces.map(({ workspace, role }) => ({
    ...workspace,
    role,
  }));

export const createWorkspace = async (details) =>
  (await api.post("/workspaces", details)).workspace;

export const updateWorkspace = (workspaceId, changes) =>
  api.patch(path(workspaceId), changes);

export const deleteWorkspace = (workspaceId) => api.delete(path(workspaceId));

export const transferOwnership = (workspaceId, userId) =>
  api.patch(`${path(workspaceId)}/owner`, { userId });

export const getMembers = async (workspaceId) =>
  (await api.get(`${path(workspaceId)}/members`)).members;

export const addMember = (workspaceId, details) =>
  api.post(`${path(workspaceId)}/members`, details);

export const updateMemberRole = (workspaceId, memberId, role) =>
  api.patch(`${path(workspaceId)}/members/${memberId}`, { role });

export const removeMember = (workspaceId, memberId) =>
  api.delete(`${path(workspaceId)}/members/${memberId}`);

export const leaveWorkspace = (workspaceId) =>
  api.delete(`${path(workspaceId)}/members/me`);

export const getDashboard = async (workspaceId, today) =>
  (await api.get(`${path(workspaceId)}/dashboard`, { params: { today } }))
    .dashboard;

export const searchWorkspace = (workspaceId, q) =>
  api.get(`${path(workspaceId)}/search`, { params: { q } });

export const getWorkspaceActivities = (workspaceId, params) =>
  api.get(`${path(workspaceId)}/activities`, { params });
