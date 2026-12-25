import assert from "node:assert/strict";
import { test } from "node:test";
import { createTeam, prisma } from "./helpers.js";

const missingId = "00000000-0000-4000-8000-000000000000";

test("project CRUD, progress and roles", async () => {
    const { owner, admin, member, viewer, loner, outsider, base, projectPath, project } = await createTeam();
    const list = `${base}/projects`;

    assert.equal(project.members[0].role, "MANAGER");
    await member.expect(403, "POST", list, { name: "Nope" }, "Member cannot create");
    await owner.expect(400, "POST", list, { name: "ab" }, "Name too short");
    await owner.expect(400, "POST", list, { name: "Dates", startDate: "2026-02-31" }, "Impossible date");
    await owner.expect(400, "POST", list, { name: "Dates", dueDate: "2026-W01" }, "Week date");
    await owner.expect(400, "POST", list, { name: "Dates", startDate: "2026-02-10", dueDate: "2026-02-01" }, "Due before start");
    await owner.expect(400, "POST", list, { name: "Bad", status: "LOST" }, "Invalid status");
    const { project: planned } = await admin.expect(201, "POST", list, {
        name: "Planned", description: "Soon", priority: "HIGH", status: "ACTIVE", startDate: "2026-01-01", dueDate: "2026-03-01", workspaceId: missingId,
    }, "All fields, workspaceId is ignored");
    assert.equal(planned.workspaceId, project.workspaceId);
    assert.equal(planned.priority, "HIGH");

    assert.equal((await admin.expect(200, "GET", list)).projects.length, 2);
    assert.deepEqual((await member.expect(200, "GET", list, undefined, "Member only sees own projects")).projects.map((p) => p.id), [project.id]);
    assert.equal((await loner.expect(200, "GET", list, undefined, "Member without projects")).projects.length, 0);
    await outsider.expect(403, "GET", list, undefined, "Outsider (IDOR)");

    await viewer.expect(200, "GET", projectPath);
    await loner.expect(403, "GET", projectPath, undefined, "Not on the project (IDOR)");
    await outsider.expect(403, "GET", projectPath, undefined, "Outsider (IDOR)");
    await owner.expect(404, "GET", `${list}/${missingId}`, undefined, "Unknown project");

    await member.expect(403, "PATCH", projectPath, { name: "Nope" }, "Member cannot edit");
    await owner.expect(400, "PATCH", `${list}/${planned.id}`, { dueDate: "2025-01-01" }, "Due before the stored start date");
    await owner.expect(200, "PATCH", projectPath, { status: "ARCHIVED", description: null }, "Archive");
    await owner.expect(200, "PATCH", projectPath, { status: "ACTIVE" }, "Restore");

    for (const status of ["DONE", "TODO", "TODO"]) {
        await owner.expect(201, "POST", `${projectPath}/tasks`, { title: "Progress", priority: "LOW", status });
    }
    const { project: progress } = await owner.expect(200, "GET", projectPath);
    assert.deepEqual([progress.totalTasks, progress.completedTasks, progress.progress], [3, 1, 33]);

    const other = await createTeam();
    await other.owner.expect(404, "GET", `${other.base}/projects/${project.id}`, undefined, "Project of another workspace (IDOR)");
    await other.owner.expect(404, "DELETE", `${other.base}/projects/${project.id}`, undefined, "Delete across workspaces (IDOR)");

    await member.expect(403, "DELETE", projectPath, undefined, "Member cannot delete");
    await owner.expect(200, "DELETE", projectPath);
    assert.equal(await prisma.task.count({ where: { projectId: project.id } }), 0);
});

test("project members", async () => {
    const { owner, member, loner, outsider, base, projectPath } = await createTeam();
    const path = `${projectPath}/members`;

    const { members } = await member.expect(200, "GET", path);
    assert.equal(members.length, 3);
    await loner.expect(403, "GET", path, undefined, "Not on the project (IDOR)");
    await owner.expect(400, "POST", path, { userId: outsider.user.id, role: "MEMBER" }, "Not in the workspace");
    await owner.expect(409, "POST", path, { userId: member.user.id, role: "MEMBER" }, "Already on the project");
    await owner.expect(400, "POST", path, { userId: loner.user.id, role: "BOSS" }, "Invalid role");
    await member.expect(403, "POST", path, { userId: loner.user.id, role: "MEMBER" }, "Member cannot add people");
    const added = await owner.expect(201, "POST", path, { userId: loner.user.id, role: "VIEWER" });
    await loner.expect(200, "GET", projectPath, undefined, "Access after being added");
    await loner.expect(403, "PATCH", `${path}/${added.member.id}`, { role: "MANAGER" }, "Viewer cannot promote themselves");
    await owner.expect(200, "PATCH", `${path}/${added.member.id}`, { role: "MEMBER" });
    await owner.expect(404, "PATCH", `${path}/${missingId}`, { role: "MEMBER" }, "Unknown member");
    await owner.expect(200, "DELETE", `${path}/${added.member.id}`);
    await loner.expect(403, "GET", projectPath, undefined, "Access after being removed");

    const { activities } = await member.expect(200, "GET", `${projectPath}/activities`);
    const joined = activities.find((a) => a.action === "MEMBER_ADDED");
    assert.equal(joined.user.id, owner.user.id, "the actor is who added them");
    await loner.expect(403, "GET", `${projectPath}/activities`, undefined, "Not on the project (IDOR)");
    await loner.expect(200, "GET", `${base}/activities`);
});
