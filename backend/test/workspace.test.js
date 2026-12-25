import assert from "node:assert/strict";
import { test } from "node:test";
import { Client, createTeam, createUser, prisma } from "./helpers.js";

const missingId = "00000000-0000-4000-8000-000000000000";

test("workspace CRUD and roles", async () => {
    const { owner, admin, member, outsider, base, workspace } = await createTeam();

    await owner.expect(400, "POST", "/api/workspaces", {}, "Missing name");
    await owner.expect(400, "POST", "/api/workspaces", { name: { a: 1 } }, "Name sent as an object");
    await new Client().expect(401, "GET", "/api/workspaces", undefined, "Not signed in");

    const { workspaces } = await member.expect(200, "GET", "/api/workspaces");
    assert.deepEqual(workspaces.map((w) => [w.workspace.id, w.role]), [[workspace.id, "MEMBER"]]);

    await member.expect(200, "GET", base);
    await outsider.expect(404, "GET", base, undefined, "Outsider (IDOR)");
    await owner.expect(400, "GET", "/api/workspaces/not-a-uuid", undefined, "Malformed ID");
    await owner.expect(400, "GET", "/api/workspaces/%00", undefined, "Null byte in ID");

    await admin.expect(200, "PATCH", base, { name: "Renamed", ownerId: admin.user.id }, "Admin renames, ownerId is ignored");
    assert.equal((await prisma.workspace.findUnique({ where: { id: workspace.id } })).ownerId, owner.user.id);
    await admin.expect(400, "PATCH", base, { name: "" }, "Blank name");
    await member.expect(403, "PATCH", base, { name: "Nope" }, "Member cannot edit");
    await outsider.expect(403, "PATCH", base, { name: "Nope" }, "Outsider (IDOR)");
    await admin.expect(403, "DELETE", base, undefined, "Admin cannot delete");
    await outsider.expect(403, "DELETE", base, undefined, "Outsider (IDOR)");
    await owner.expect(200, "DELETE", base);
    await owner.expect(404, "GET", base, undefined, "Deleted workspace");
});

test("member management", async () => {
    const { owner, admin, member, outsider, loner, base, memberships } = await createTeam();
    const path = `${base}/members`;

    const { members } = await member.expect(200, "GET", path);
    assert.equal(members.length, 5);
    assert.ok(!JSON.stringify(members).includes("password"));
    await outsider.expect(403, "GET", path, undefined, "Outsider (IDOR)");

    await owner.expect(404, "POST", path, { email: "nobody@example.com", role: "MEMBER" }, "Unknown user");
    await owner.expect(409, "POST", path, { email: member.email, role: "MEMBER" }, "Already a member");
    await owner.expect(400, "POST", path, { email: member.email, role: "KING" }, "Invalid role");
    await member.expect(403, "POST", path, { email: outsider.email, role: "MEMBER" }, "Member cannot invite");
    await admin.expect(403, "POST", path, { email: outsider.email, role: "OWNER" }, "Admin cannot create an owner");
    await owner.expect(403, "POST", path, { email: outsider.email, role: "OWNER" }, "Owner cannot create a second owner");

    await owner.expect(403, "PATCH", `${path}/${memberships.admin}`, { role: "OWNER" }, "Role change cannot create a second owner");
    await admin.expect(403, "PATCH", `${path}/${memberships.member}`, { role: "ADMIN" }, "Admin cannot change roles");
    await member.expect(403, "PATCH", `${path}/${memberships.member}`, { role: "ADMIN" }, "Member cannot promote themselves");
    await owner.expect(200, "PATCH", `${path}/${memberships.loner}`, { role: "ADMIN" });
    await owner.expect(404, "PATCH", `${path}/${missingId}`, { role: "ADMIN" }, "Unknown member");

    const ownerMembership = members.find((m) => m.role === "OWNER").id;
    await owner.expect(403, "PATCH", `${path}/${ownerMembership}`, { role: "MEMBER" }, "Owner cannot be demoted");
    await owner.expect(403, "DELETE", `${path}/${ownerMembership}`, undefined, "Owner cannot be removed");
    await owner.expect(403, "DELETE", `${path}/me`, undefined, "Owner cannot leave");
    await admin.expect(403, "DELETE", `${path}/${memberships.member}`, undefined, "Admin cannot remove members");
    await loner.expect(200, "DELETE", `${path}/me`);
    await loner.expect(403, "GET", path, undefined, "After leaving");

    // A member ID from another workspace must not be usable here.
    const other = await createTeam();
    await owner.expect(404, "DELETE", `${path}/${other.memberships.member}`, undefined, "Member of another workspace (IDOR)");
});

test("removing a member ends project access and frees open tasks", async () => {
    const { owner, member, base, projectPath, memberships } = await createTeam();
    const create = async (status) =>
        (await owner.expect(201, "POST", `${projectPath}/tasks`, { title: `Task ${status}`, priority: "LOW", status, assigneeId: member.user.id })).task.id;
    const open = await create("TODO");
    const done = await create("DONE");

    await owner.expect(200, "DELETE", `${base}/members/${memberships.member}`);
    await member.expect(403, "GET", projectPath, undefined, "Removed member");
    assert.equal((await prisma.task.findUnique({ where: { id: open } })).assigneeId, null);
    assert.equal((await prisma.task.findUnique({ where: { id: done } })).assigneeId, member.user.id);

    await owner.expect(201, "POST", `${base}/members`, { email: member.email, role: "MEMBER" });
    await member.expect(403, "GET", projectPath, undefined, "Re-added member has no old project access");
});

test("ownership transfer keeps exactly one owner", async () => {
    const { owner, admin, outsider, base, workspace } = await createTeam();
    const path = `${base}/owner`;

    await admin.expect(403, "PATCH", path, { userId: admin.user.id }, "Admin cannot take ownership");
    await owner.expect(404, "PATCH", path, { userId: outsider.user.id }, "Target is not a member");
    await owner.expect(400, "PATCH", path, { userId: owner.user.id }, "Transfer to self");
    await owner.expect(400, "PATCH", path, { userId: "x" }, "Malformed user ID");
    await owner.expect(200, "PATCH", path, { userId: admin.user.id });
    await owner.expect(403, "DELETE", base, undefined, "Previous owner lost the role");

    const owners = await prisma.workspaceMember.findMany({ where: { workspaceId: workspace.id, role: "OWNER" } });
    assert.deepEqual(owners.map((o) => o.userId), [admin.user.id]);
});

test("notifications belong to one user", async () => {
    const { member, outsider } = await createTeam();

    const { notifications, pagination } = await member.expect(200, "GET", "/api/notifications?limit=1");
    assert.equal(notifications.length, 1);
    assert.equal(pagination.total, 2);
    const path = `/api/notifications/${notifications[0].id}/read`;
    await outsider.expect(404, "PATCH", path, undefined, "Another user's notification (IDOR)");
    await member.expect(200, "PATCH", path);
    assert.equal((await member.expect(200, "GET", "/api/notifications/unread-count")).unreadCount, 1);
    assert.equal((await member.expect(200, "GET", "/api/notifications?unread=true")).notifications.length, 1);
    assert.equal((await member.expect(200, "PATCH", "/api/notifications/read-all")).count, 1);
    assert.equal((await member.expect(200, "GET", "/api/notifications/unread-count")).unreadCount, 0);
    await new Client().expect(401, "GET", "/api/notifications", undefined, "Not signed in");
    await member.expect(200, "GET", "/api/notifications?page=-5&limit=99999", undefined, "Out-of-range paging is clamped");
});

test("a new user has no workspaces", async () => {
    const user = await createUser("Fresh");
    assert.deepEqual((await user.expect(200, "GET", "/api/workspaces")).workspaces, []);
});
