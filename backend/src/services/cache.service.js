import { createHash } from "node:crypto";
import env from "../config/env.js";
import prisma from "../config/prisma.js";
import { CACHE_PREFIX, deleteCache, deleteCacheByPattern } from "../utils/cache.js";

// Every cache key and every rule about what a change affects is in this file.
//
// Two versions control all entries (see "remember" in utils/cache.js):
//   workspace version -> project lists and dashboards of the workspace
//   project version   -> details and tasks of the project
const workspaceKey = (workspaceId, name) => `${CACHE_PREFIX}workspace:${workspaceId}:${name}`;
const projectKey = (projectId, name) => `${CACHE_PREFIX}project:${projectId}:${name}`;

const workspaceVersion = (workspaceId) => workspaceKey(workspaceId, "version");

const { defaultTtl } = env.redis;

export const workspaceProjectsCache = ({ workspaceId, projectIds }) => ({
    key: workspaceKey(workspaceId, `projects:${accessScope(projectIds)}`),
    versionKey: workspaceVersion(workspaceId),
    ttl: defaultTtl,
});

// Contains the numbers of one person, and changes with every task.
export const dashboardCache = ({ workspaceId, userId, projectIds, today }) => ({
    key: workspaceKey(workspaceId, `dashboard:${userId}:${accessScope(projectIds)}:${today}`),
    versionKey: workspaceVersion(workspaceId),
    ttl: Math.min(defaultTtl, 60),
});

export const projectDetailsCache = (projectId) => ({
    key: projectKey(projectId, "details"),
    versionKey: projectKey(projectId, "version"),
    ttl: defaultTtl,
});

export const projectTasksCache = (projectId) => ({
    key: projectKey(projectId, "tasks"),
    versionKey: projectKey(projectId, "version"),
    ttl: defaultTtl,
});

// Names the set of projects a list was made for. The IDs come from PostgreSQL on
// every request, so losing access leads to another key and never to an old list.
function accessScope(projectIds) {
    if (!projectIds) return "all";

    return createHash("sha256").update([...projectIds].sort().join()).digest("hex").slice(0, 32);
}

const projectKeys = (projectId) =>
    ["version", "details", "tasks"].map((name) => projectKey(projectId, name));

// The functions below run after the database transaction has been committed, and
// never throw: the change itself has already succeeded.

// Something only visible inside the project, such as the number of comments.
export const invalidateProject = (projectId) => deleteCache(...projectKeys(projectId));

// Projects, tasks or memberships changed. Lists and dashboards of the workspace
// show all of them, so they always go along with the projects.
export const invalidateWorkspace = (workspaceId, projectIds = []) =>
    deleteCache(workspaceVersion(workspaceId), ...projectIds.flatMap(projectKeys));

export const removeWorkspaceFromCache = async (workspaceId, projectIds) => {
    await invalidateWorkspace(workspaceId, projectIds);
    await deleteCacheByPattern(workspaceKey(workspaceId, "*"));
};

// Names appear in teams, tasks and workloads. Finished tasks keep their assignee
// after that person has left, so memberships alone are not enough.
export const invalidateUser = async (userId) => {
    if (!env.redis.enabled) return;

    try {
        const projects = await prisma.project.findMany({
            where: {
                OR: [
                    { members: { some: { userId } } },
                    { tasks: { some: { assigneeId: userId } } },
                ],
            },
            select: { id: true, workspaceId: true },
        });

        await deleteCache(
            ...new Set(projects.map((project) => workspaceVersion(project.workspaceId))),
            ...projects.flatMap((project) => projectKeys(project.id)),
        );
    } catch (error) {
        console.error("Cache invalidation after a profile change failed:", error);
    }
};
