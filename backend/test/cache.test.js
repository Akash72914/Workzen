import assert from "node:assert/strict";
import { test } from "node:test";
import { baseUrl, createTeam, createUser, password, prisma, usesRedis } from "./helpers.js";

const skip = usesRedis ? false : "Runs only with Redis";
const { inspector, outage } = usesRedis ? await import("./redis.js") : {};
const { deleteCache, deleteCacheByPattern, getCache, remember, setCache } = await import("../src/utils/cache.js");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const health = async () => (await (await fetch(`${baseUrl}/api/health`)).json()).cache;

const until = async (condition) => {
    const deadline = Date.now() + 15000;
    while (!(await condition())) {
        assert.ok(Date.now() < deadline, "Timed out");
        await wait(25);
    }
};

const keysOf = async (pattern) => {
    const keys = [];
    for await (const page of inspector.scanIterator({ MATCH: pattern, COUNT: 500 })) keys.push(...page);
    return keys;
};

// Everything the API caches, as one person sees it.
const readAll = async (client, { base, projectPath }) => ({
    list: (await client.send("GET", `${base}/projects`)).data,
    details: (await client.send("GET", projectPath)).data,
    tasks: (await client.send("GET", `${projectPath}/tasks`)).data,
    dashboard: (await client.send("GET", `${base}/dashboard?today=2026-03-10`)).data,
});

const addTask = async (client, team, details) =>
    (await client.expect(201, "POST", `${team.projectPath}/tasks`, { title: "Cached task", priority: "LOW", ...details })).task;

test("the first request fills the cache, the second one uses it", { skip }, async () => {
    const team = await createTeam();
    const { owner, project, projectPath, workspace } = team;
    const key = `workzen:project:${project.id}:details`;

    assert.equal(await inspector.get(key), null);
    const first = await owner.expect(200, "GET", projectPath);
    // Entries are stored in the background.
    await until(() => inspector.get(key));
    assert.equal(JSON.parse(await inspector.get(key)).data.name, "Test project");

    // Changed behind the back of the API, so only a cached answer has the old name.
    await prisma.project.update({ where: { id: project.id }, data: { name: "Changed in the database" } });
    assert.deepEqual(await owner.expect(200, "GET", projectPath), first);

    await readAll(owner, team);
    const lifetimes = Object.fromEntries(
        await Promise.all((await keysOf(`workzen:*${workspace.id}*`)).concat(key).map(async (name) => [name, await inspector.ttl(name)])),
    );
    for (const [name, ttl] of Object.entries(lifetimes)) {
        const limit = name.endsWith(":version") ? 86400 : name.includes(":dashboard:") ? 60 : 300;
        assert.ok(ttl > limit - 30 && ttl <= limit, `${name} expires after ${ttl} seconds`);
    }
});

test("entries expire and are then loaded again", { skip }, async () => {
    await setCache("workzen:test:short", { answer: 42 }, 1);
    assert.deepEqual(await getCache("workzen:test:short", "workzen:test:none"), [{ answer: 42 }, null]);

    const { owner, project, projectPath } = await createTeam();
    await owner.expect(200, "GET", projectPath);
    await prisma.project.update({ where: { id: project.id }, data: { name: "Newer name" } });
    await inspector.expire(`workzen:project:${project.id}:details`, 1);
    await wait(1100);

    assert.deepEqual(await getCache("workzen:test:short"), [null]);
    assert.equal((await owner.expect(200, "GET", projectPath)).project.name, "Newer name");
});

test("every change is visible at once, to everyone", { skip }, async () => {
    const team = await createTeam();
    const { owner, admin, member, loner, outsider, base, projectPath, project, workspace, memberships } = team;
    const task = await addTask(owner, team, { assigneeId: member.user.id, dueDate: "2026-03-12" });
    const taskPath = `${projectPath}/tasks/${task.id}`;
    let comment;
    let teamMember;
    let extraTask;

    const change = async (scenario, action, { affects = true } = {}) => {
        const people = [owner, admin, member];
        const keys = [`project:${project.id}:details`, `project:${project.id}:tasks`, `workspace:${workspace.id}:projects:all`];
        let before;
        // The cache has to be filled, or the change would have nothing to invalidate.
        await until(async () => {
            before = await Promise.all(people.map((person) => readAll(person, team)));
            return (await inspector.mGet(keys.map((key) => `workzen:${key}`))).every(Boolean);
        });
        await action();
        const after = await Promise.all(people.map((person) => readAll(person, team)));

        // Without any cached entry, the answers come straight from PostgreSQL.
        await deleteCache(`workzen:workspace:${workspace.id}:version`, `workzen:project:${project.id}:version`);
        const truth = await Promise.all(people.map((person) => readAll(person, team)));

        assert.deepEqual(after, truth, `${scenario}: stale data`);
        if (affects) assert.notDeepEqual(after, before, `${scenario}: nothing changed, so nothing was tested`);
    };

    await change("Create a task", async () => { extraTask = await addTask(member, team); });
    await change("Update a task", () => member.expect(200, "PATCH", taskPath, { status: "IN_PROGRESS", labels: ["bug"] }));
    await change("Delete a task", () => owner.expect(200, "DELETE", `${projectPath}/tasks/${extraTask.id}`));
    await change("Add a comment", async () => { comment = (await member.expect(201, "POST", `${taskPath}/comments`, { content: "Hello" })).comment; });
    await change("Delete a comment", () => member.expect(200, "DELETE", `${taskPath}/comments/${comment.id}`));
    await change("Update the project", () => owner.expect(200, "PATCH", projectPath, { name: "Renamed", status: "ACTIVE" }));
    await change("Create a project", () => owner.expect(201, "POST", `${base}/projects`, { name: "Second project" }));
    await change("Add a project member", async () => { teamMember = (await owner.expect(201, "POST", `${projectPath}/members`, { userId: loner.user.id, role: "VIEWER" })).member; });
    await change("Change a project role", () => owner.expect(200, "PATCH", `${projectPath}/members/${teamMember.id}`, { role: "MEMBER" }));
    await change("Remove a project member", () => owner.expect(200, "DELETE", `${projectPath}/members/${teamMember.id}`));
    await change("Rename a user", () => member.expect(200, "PATCH", "/api/auth/profile", { name: "New Name" }));
    await change("Add a workspace member", () => owner.expect(201, "POST", `${base}/members`, { email: outsider.email, role: "MEMBER" }));
    await change("Change a workspace role", () => owner.expect(200, "PATCH", `${base}/members/${memberships.member}`, { role: "ADMIN" }));
    await change("Remove a workspace member", () => owner.expect(200, "DELETE", `${base}/members/${memberships.viewer}`));
    await change("Transfer the ownership", () => owner.expect(200, "PATCH", `${base}/owner`, { userId: admin.user.id }), { affects: false });
    await change("Leave the workspace", () => member.expect(200, "DELETE", `${base}/members/me`));
    await change("Delete the project", () => admin.expect(200, "DELETE", projectPath));

    await readAll(admin, team);
    await admin.expect(200, "DELETE", base);
    assert.deepEqual(await keysOf(`workzen:*${workspace.id}*`), [], "nothing is left of a deleted workspace");
});

test("the name of someone who left is updated on their finished tasks", { skip }, async () => {
    const team = await createTeam();
    const { owner, member, base, memberships } = team;
    await addTask(owner, team, { assigneeId: member.user.id, status: "DONE" });
    await owner.expect(200, "DELETE", `${base}/members/${memberships.member}`);
    assert.equal((await readAll(owner, team)).tasks.tasks[0].assignee.name, "Member");

    await member.expect(200, "PATCH", "/api/auth/profile", { name: "Renamed Later" });
    const { dashboard, tasks } = await readAll(owner, team);
    assert.equal(tasks.tasks[0].assignee.name, "Renamed Later");
    assert.ok(dashboard.dashboard.workload.some((person) => person.name === "Renamed Later"));
});

test("cached data never replaces an access check", { skip }, async () => {
    const team = await createTeam();
    const { owner, admin, member, loner, outsider, base, project, projectPath } = team;
    await addTask(owner, team, { assigneeId: member.user.id });
    await owner.expect(201, "POST", `${base}/projects`, { name: "Secret project" });

    // The owner fills the cache first.
    const all = await readAll(owner, team);
    assert.equal(all.list.projects.length, 2);

    const own = await readAll(member, team);
    assert.deepEqual(own.list.projects.map((item) => item.id), [project.id]);
    assert.equal(own.dashboard.dashboard.projects.total, 1);
    assert.equal(own.dashboard.dashboard.mine.total, 1);
    assert.equal((await readAll(admin, team)).dashboard.dashboard.mine.total, 0, "personal numbers are not shared");

    assert.deepEqual((await loner.expect(200, "GET", `${base}/projects`)).projects, []);
    await loner.expect(403, "GET", projectPath);
    await loner.expect(403, "GET", `${projectPath}/tasks`);
    for (const path of [`${base}/projects`, `${base}/dashboard`, projectPath, `${projectPath}/tasks`]) {
        await outsider.expect(403, "GET", path, undefined, "Outsider, cached");
    }

    const other = await createTeam();
    await other.owner.expect(404, "GET", `${other.base}/projects/${project.id}`, undefined, "Cached project of another workspace");
    await other.owner.expect(404, "GET", `${other.base}/projects/${project.id}/tasks`, undefined, "Cached tasks of another workspace");

    // Even if an invalidation were missing, losing access takes effect at once.
    await prisma.projectMember.deleteMany({ where: { projectId: project.id, userId: member.user.id } });
    assert.deepEqual((await member.expect(200, "GET", `${base}/projects`)).projects, []);
    assert.equal((await member.expect(200, "GET", `${base}/dashboard?today=2026-03-10`)).dashboard.projects.total, 0);
    await member.expect(403, "GET", projectPath);
});

test("keys and values contain no secrets", { skip }, async () => {
    const team = await createTeam();
    await addTask(team.owner, team, { assigneeId: team.member.user.id });
    await readAll(team.owner, team);

    let keys = [];
    await until(async () => {
        keys = [...(await keysOf(`workzen:*${team.workspace.id}*`)), ...(await keysOf(`workzen:*${team.project.id}*`))];
        return keys.length === 6; // 4 entries and 2 versions
    });
    const content = `${keys.join()} ${(await inspector.mGet(keys)).join()}`;
    for (const secret of ["password", "tokenVersion", "$2", password, team.owner.cookie.split("=")[1]]) {
        assert.ok(!content.includes(secret), `found ${secret}`);
    }
    assert.ok(!keys.join().includes("@"), "no email addresses in keys");
});

test("simultaneous misses share one query, but not across a change", { skip }, async () => {
    const entry = { key: "workzen:test:shared", versionKey: "workzen:test:shared-version", ttl: 60 };
    await deleteCache(entry.key, entry.versionKey);
    let database = "old";
    let queries = 0;
    const load = async () => {
        queries += 1;
        const value = database;
        await wait(100);
        return value;
    };

    const early = Array.from({ length: 25 }, () => remember({ ...entry, load }));
    await wait(40);
    assert.equal(queries, 1);

    // A change while the slow query is still running.
    database = "new";
    await deleteCache(entry.versionKey);
    assert.equal(await remember({ ...entry, load }), "new", "does not join the older query");
    await Promise.all(early);
    await wait(50);
    assert.equal(await remember({ ...entry, load }), "new", "the older result does not come back");
    assert.equal(queries, 2);

    await assert.rejects(remember({ ...entry, key: "workzen:test:failing", load: () => Promise.reject(new Error("Database down")) }), /Database down/);
    assert.equal(await remember({ ...entry, key: "workzen:test:failing", load }), "new", "failures are not cached");
});

test("parallel reads and writes end with the right data", { skip }, async () => {
    const team = await createTeam();
    const { owner, member, projectPath } = team;
    const tasks = await Promise.all(Array.from({ length: 6 }, () => addTask(owner, team)));

    await Promise.all(
        tasks.flatMap((task) => [
            member.expect(200, "PATCH", `${projectPath}/tasks/${task.id}`, { status: "DONE" }),
            readAll(owner, team),
            readAll(member, team),
        ]),
    );

    const { dashboard, details, list, tasks: result } = await readAll(owner, team);
    assert.ok(result.tasks.every((task) => task.status === "DONE"));
    assert.deepEqual([details.project.progress, list.projects[0].progress, dashboard.dashboard.tasks.completed], [100, 100, 6]);
});

test("unreadable and oversized values are ignored", { skip }, async () => {
    const { owner, project, projectPath } = await createTeam();
    const expected = await owner.expect(200, "GET", projectPath);
    await inspector.set(`workzen:project:${project.id}:details`, "{broken");
    assert.deepEqual(await owner.expect(200, "GET", projectPath), expected);
    await inspector.set(`workzen:project:${project.id}:version`, "{broken");
    assert.deepEqual(await owner.expect(200, "GET", projectPath), expected);

    assert.equal(await setCache("workzen:test:large", "x".repeat(2 * 1024 * 1024)), false);
    const circular = {};
    circular.self = circular;
    assert.equal(await setCache("workzen:test:circular", circular), false);
    assert.equal(await inspector.get("workzen:test:large"), null);
});

test("patterns can only delete a part of the cache", { skip }, async () => {
    await setCache("workzen:test:group:1", 1);
    await setCache("workzen:test:group:2", 2);
    await setCache("workzen:test:other", 3);
    await deleteCacheByPattern("workzen:test:group:*");
    assert.deepEqual(await getCache("workzen:test:group:1", "workzen:test:group:2", "workzen:test:other"), [null, null, 3]);
    await assert.rejects(deleteCacheByPattern("*"), /must select a part/);
    await assert.rejects(deleteCacheByPattern("workzen:*"), /must select a part/);
});

test("the API works without Redis, and nothing old returns with it", { skip }, async () => {
    const team = await createTeam();
    const { owner, projectPath } = team;
    await readAll(owner, team);
    assert.equal(await health(), "ok");

    await outage.start();
    await until(async () => (await health()) === "unavailable");
    await owner.expect(200, "PATCH", projectPath, { name: "Renamed in the outage" });
    await addTask(owner, team);
    assert.equal((await readAll(owner, team)).details.project.name, "Renamed in the outage");
    await createUser("Newcomer");

    await outage.end();
    await until(async () => (await health()) === "ok");
    const { details, list, tasks } = await readAll(owner, team);
    assert.equal(details.project.name, "Renamed in the outage");
    assert.equal(list.projects[0].totalTasks, 1);
    assert.equal(tasks.tasks.length, 1);
});

test("a server that stops answering does not block requests", { skip }, async () => {
    const team = await createTeam();
    const { owner, projectPath } = team;
    await readAll(owner, team);

    outage.freeze();
    const start = Date.now();
    await owner.expect(200, "PATCH", projectPath, { name: "Renamed while frozen" });
    assert.equal((await readAll(owner, team)).details.project.name, "Renamed while frozen");
    assert.ok(Date.now() - start < 3000, `took ${Date.now() - start} ms`);

    outage.unfreeze();
    await wait(5200);
    await until(async () => (await health()) === "ok");
    assert.equal((await readAll(owner, team)).details.project.name, "Renamed while frozen");
});
