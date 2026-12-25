import assert from "node:assert/strict";
import { test } from "node:test";
import { createTeam, prisma } from "./helpers.js";

const missingId = "00000000-0000-4000-8000-000000000000";

test("task CRUD, validation and roles", async () => {
    const { owner, member, viewer, loner, outsider, projectPath, base } = await createTeam();
    const path = `${projectPath}/tasks`;

    await member.expect(400, "POST", path, { title: "ab", priority: "LOW" }, "Title too short");
    await member.expect(400, "POST", path, { title: "No priority" }, "Missing priority");
    await member.expect(400, "POST", path, { title: "Bad date", priority: "LOW", dueDate: "2026-W01" }, "Week date");
    await member.expect(400, "POST", path, { title: "Bad labels", priority: "LOW", labels: ["x".repeat(31)] }, "Label too long");
    await member.expect(400, "POST", path, { title: "Bad range", priority: "LOW", startDate: "2026-02-02", dueDate: "2026-02-01" }, "Due before start");
    await member.expect(400, "POST", path, { title: "Bad assignee", priority: "LOW", assigneeId: loner.user.id }, "Assignee is not on the project");
    await viewer.expect(403, "POST", path, { title: "Viewer task", priority: "LOW" }, "Viewer is read-only");
    await loner.expect(403, "POST", path, { title: "Loner task", priority: "LOW" }, "Not on the project (IDOR)");
    await outsider.expect(403, "GET", path, undefined, "Outsider (IDOR)");

    const { task } = await owner.expect(201, "POST", path, {
        title: "Write <b>docs</b>", description: "null\u0000byte", priority: "HIGH", status: "REVIEW",
        assigneeId: member.user.id, startDate: "2026-01-01", dueDate: "2026-01-31", labels: ["docs", "docs ", "api"],
    }, "All fields");
    assert.deepEqual(task.labels.map((l) => l.name), ["api", "docs"]);
    assert.equal(task.description, "nullbyte");
    assert.equal(task.status, "REVIEW");
    const one = `${path}/${task.id}`;

    await viewer.expect(200, "GET", one);
    await owner.expect(404, "GET", `${path}/${missingId}`, undefined, "Unknown task");
    assert.equal((await viewer.expect(200, "GET", path)).tasks.length, 1);

    await viewer.expect(403, "PATCH", one, { status: "DONE" }, "Viewer is read-only");
    await loner.expect(403, "PATCH", one, { status: "DONE" }, "Not on the project (IDOR)");
    await member.expect(400, "PATCH", one, {}, "Empty update");
    await member.expect(400, "PATCH", one, { status: "LOST" }, "Invalid status");
    await member.expect(400, "PATCH", one, { startDate: "2026-02-01" }, "Start after the stored due date");
    const updated = await member.expect(200, "PATCH", one, {
        status: "DONE", labels: ["api", "new"], dueDate: null, assigneeId: null, projectId: missingId,
    }, "Update, projectId is ignored");
    assert.deepEqual(updated.task.labels.map((l) => l.name), ["api", "new"]);
    assert.equal(updated.task.projectId, task.projectId);
    assert.equal((await member.expect(200, "GET", one)).task.status, "DONE");

    const { activities } = await member.expect(200, "GET", `${one}/activities`);
    assert.ok(activities.some((a) => a.action === "STATUS_CHANGED" && a.createdAt));
    await loner.expect(403, "GET", `${one}/activities`, undefined, "Not on the project (IDOR)");

    // The same task must not be reachable through a different project.
    const { project: second } = await owner.expect(201, "POST", `${base}/projects`, { name: "Second" });
    await owner.expect(404, "GET", `${base}/projects/${second.id}/tasks/${task.id}`, undefined, "Task through another project (IDOR)");

    await viewer.expect(403, "DELETE", one, undefined, "Viewer is read-only");
    await member.expect(200, "DELETE", one);
    await member.expect(404, "DELETE", one, undefined, "Already deleted");
    const feed = await member.expect(200, "GET", `${projectPath}/activities`);
    assert.ok(feed.activities.some((a) => a.action === "DELETED" && a.metadata.taskTitle === task.title));
});

test("comments and the notifications they cause", async () => {
    const { owner, member, viewer, loner, projectPath } = await createTeam();
    const { task } = await owner.expect(201, "POST", `${projectPath}/tasks`, { title: "Discuss", priority: "LOW", assigneeId: member.user.id });
    const path = `${projectPath}/tasks/${task.id}/comments`;

    const { comment } = await owner.expect(201, "POST", path, { content: "<script>alert(1)</script>", userId: member.user.id }, "Stored verbatim, userId is ignored");
    assert.equal(comment.userId, owner.user.id);
    await owner.expect(400, "POST", path, { content: "   " }, "Blank comment");
    await owner.expect(400, "POST", path, { content: "x".repeat(2001) }, "Comment too long");
    await viewer.expect(403, "POST", path, { content: "Hi" }, "Viewer is read-only");
    await loner.expect(403, "GET", path, undefined, "Not on the project (IDOR)");
    assert.equal((await viewer.expect(200, "GET", path)).comments.length, 1);

    await member.expect(403, "PATCH", `${path}/${comment.id}`, { content: "Forged" }, "Someone else's comment");
    await member.expect(403, "DELETE", `${path}/${comment.id}`, undefined, "Someone else's comment");
    await owner.expect(200, "PATCH", `${path}/${comment.id}`, { content: "Edited" });
    await owner.expect(200, "DELETE", `${path}/${comment.id}`);
    await owner.expect(404, "DELETE", `${path}/${comment.id}`, undefined, "Already deleted");

    await owner.expect(200, "PATCH", `${projectPath}/tasks/${task.id}`, { status: "REVIEW" });
    const { notifications } = await member.expect(200, "GET", "/api/notifications");
    const types = notifications.map((n) => n.type);
    for (const type of ["TASK_ASSIGNED", "COMMENT_ADDED", "TASK_STATUS_CHANGED"]) assert.ok(types.includes(type), type);
});

test("dashboard, task feed and search only show accessible data", async () => {
    const { owner, member, loner, outsider, base, projectPath } = await createTeam();
    const add = (path, body) => owner.expect(201, "POST", `${path}/tasks`, { priority: "LOW", ...body });
    const { project: secret } = await owner.expect(201, "POST", `${base}/projects`, { name: "Secret plan" });

    await add(projectPath, { title: "Overdue needle", dueDate: "2026-03-01", assigneeId: member.user.id });
    await add(projectPath, { title: "Today needle", dueDate: "2026-03-10", priority: "URGENT", assigneeId: member.user.id });
    await add(projectPath, { title: "Undated", status: "DONE", assigneeId: member.user.id });
    await add(`${base}/projects/${secret.id}`, { title: "Hidden needle", dueDate: "2026-03-10" });

    const { dashboard } = await member.expect(200, "GET", `${base}/dashboard?today=2026-03-10`);
    assert.equal(dashboard.projects.total, 1);
    assert.deepEqual([dashboard.tasks.total, dashboard.tasks.overdue, dashboard.tasks.dueToday, dashboard.tasks.dueThisWeek], [3, 1, 1, 1]);
    assert.equal(dashboard.mine.total, 3);
    assert.equal((await owner.expect(200, "GET", `${base}/dashboard?today=2026-03-10`)).dashboard.tasks.total, 4);
    assert.equal((await loner.expect(200, "GET", `${base}/dashboard`)).dashboard.tasks.total, 0);
    await owner.expect(400, "GET", `${base}/dashboard?today=soon`, undefined, "Invalid date");
    await outsider.expect(403, "GET", `${base}/dashboard`, undefined, "Outsider (IDOR)");

    const titles = async (client, query) => (await client.expect(200, "GET", `${base}/tasks?${query}`, undefined, `Filter: ${query}`)).tasks.map((t) => t.title);
    assert.deepEqual(await titles(member, "assignee=me"), ["Overdue needle", "Today needle", "Undated"]);
    assert.deepEqual(await titles(member, "assignee=me&sort=priority&limit=1"), ["Today needle"]);
    assert.deepEqual(await titles(member, "dueFrom=2026-03-02&dueTo=2026-03-10"), ["Today needle"]);
    assert.deepEqual(await titles(member, "status=DONE"), ["Undated"]);
    assert.deepEqual(await titles(member, "search=NEEDLE&priority=URGENT"), ["Today needle"]);
    assert.deepEqual(await titles(loner, "search=needle"), []);
    await owner.expect(400, "GET", `${base}/tasks?status=LOST`, undefined, "Invalid status");
    await owner.expect(400, "GET", `${base}/tasks?limit=5000`, undefined, "Limit too high");
    await outsider.expect(403, "GET", `${base}/tasks`, undefined, "Outsider (IDOR)");

    const found = await owner.expect(200, "GET", `${base}/search?q=needle`);
    assert.equal(found.tasks.length, 3);
    assert.equal((await member.expect(200, "GET", `${base}/search?q=needle`)).tasks.length, 2);
    assert.equal((await member.expect(200, "GET", `${base}/search?q=secret`)).projects.length, 0);
    await owner.expect(200, "GET", `${base}/search?q=${encodeURIComponent("'; DROP TABLE \"User\"; --")}`, undefined, "SQL injection attempt");
    assert.ok((await prisma.user.count()) > 0);
    await owner.expect(400, "GET", `${base}/search`, undefined, "Missing text");
    await outsider.expect(403, "GET", `${base}/search?q=needle`, undefined, "Outsider (IDOR)");

    const feed = await loner.expect(200, "GET", `${base}/activities`);
    assert.ok(feed.activities.every((a) => a.entityType === "WORKSPACE"));
    const page = await owner.expect(200, "GET", `${base}/activities?limit=2`);
    assert.equal(page.activities.length, 2);
    assert.equal(page.pagination.hasMore, true);

    await owner.expect(200, "PATCH", projectPath, { status: "ARCHIVED" });
    assert.deepEqual(await titles(member, "assignee=me"), [], "archived projects are left out");
});
