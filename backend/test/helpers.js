import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { after } from "node:test";

process.env.AUTH_RATE_LIMIT ??= "1000";
process.env.API_RATE_LIMIT ??= "100000";

// All suites run with the cache, to prove that it changes no answer. Without it:
// TEST_WITHOUT_REDIS=true npm test
export const usesRedis = process.env.TEST_WITHOUT_REDIS !== "true";
const redis = usesRedis ? await import("./redis.js") : null;
if (redis) process.env.REDIS_URL = redis.redisUrl;

const { default: app } = await import("../src/app.js");
const { closeRedis, connectRedis } = await import("../src/config/redis.js");
await connectRedis();
export const { default: prisma } = await import("../src/config/prisma.js");

const server = app.listen(0);
await new Promise((resolve) => server.once("listening", resolve));

export const baseUrl = `http://127.0.0.1:${server.address().port}`;

after(async () => {
    server.closeAllConnections();
    server.close();
    await prisma.$disconnect();
    await closeRedis();
    await redis?.stopRedis();
});

const runId = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
let counter = 0;

export class Client {
    cookie = "";

    async send(method, path, body, headers = {}) {
        const response = await fetch(`${baseUrl}${path}`, {
            method,
            headers: {
                ...(body !== undefined && { "Content-Type": "application/json" }),
                ...(this.cookie && { Cookie: this.cookie }),
                ...headers,
            },
            body: typeof body === "string" ? body : JSON.stringify(body),
        });

        const [cookie] = response.headers.getSetCookie();
        if (cookie) this.cookie = cookie.split(";")[0];

        const text = await response.text();
        let data = text;
        try {
            data = JSON.parse(text);
        } catch {
            // Some responses are plain text.
        }

        return { status: response.status, headers: response.headers, data };
    }

    // Sends a request and asserts its status code.
    async expect(status, method, path, body, scenario = "Valid request") {
        const response = await this.send(method, path, body);

        if (process.env.TEST_LOG) {
            appendFileSync(
                process.env.TEST_LOG,
                `${JSON.stringify({
                    scenario,
                    method,
                    path: path
                        .split("?")[0]
                        .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ":id"),
                    signedIn: Boolean(this.cookie),
                    expected: status,
                    actual: response.status,
                    message: response.data?.message ?? "",
                })}\n`,
            );
        }

        assert.equal(
            response.status,
            status,
            `${scenario}: ${method} ${path} -> ${JSON.stringify(response.data)}`,
        );

        return response.data;
    }
}

export const password = "correct-horse-battery";

export const createUser = async (name = "User") => {
    counter += 1;
    const client = new Client();
    const email = `${name.toLowerCase()}.${runId}.${counter}@example.com`;

    const { user } = await client.expect(201, "POST", "/api/auth/register", {
        name,
        email,
        password,
    });
    await client.expect(200, "POST", "/api/auth/login", { email, password });

    return Object.assign(client, { user, email });
};

// owner + admin + three workspace members (manager/member/viewer of one
// project), one member without any project, and a complete outsider.
export const createTeam = async () => {
    const [owner, admin, member, viewer, loner, outsider] = await Promise.all(
        ["Owner", "Admin", "Member", "Viewer", "Loner", "Outsider"].map(createUser),
    );

    const { workspace } = await owner.expect(201, "POST", "/api/workspaces", {
        name: "Test workspace",
    });
    const base = `/api/workspaces/${workspace.id}`;

    const memberships = {};
    for (const [key, client, role] of [
        ["admin", admin, "ADMIN"],
        ["member", member, "MEMBER"],
        ["viewer", viewer, "MEMBER"],
        ["loner", loner, "MEMBER"],
    ]) {
        const added = await owner.expect(201, "POST", `${base}/members`, {
            email: client.email,
            role,
        });
        memberships[key] = added.member.id;
    }

    const { project } = await owner.expect(201, "POST", `${base}/projects`, {
        name: "Test project",
    });
    const projectPath = `${base}/projects/${project.id}`;

    for (const [client, role] of [
        [member, "MEMBER"],
        [viewer, "VIEWER"],
    ]) {
        await owner.expect(201, "POST", `${projectPath}/members`, {
            userId: client.user.id,
            role,
        });
    }

    return {
        owner, admin, member, viewer, loner, outsider,
        workspace, project, memberships, base, projectPath,
    };
};
