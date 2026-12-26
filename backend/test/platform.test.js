import assert from "node:assert/strict";
import { test } from "node:test";

process.env.AUTH_RATE_LIMIT = "5";
const { Client, createUser, password, usesRedis } = await import("./helpers.js");

test("security headers, CORS, health and unknown routes", async () => {
    const guest = new Client();
    const health = await guest.send("GET", "/api/health");
    assert.equal(health.status, 200);
    assert.deepEqual(health.data, { success: true, status: "ok", cache: usesRedis ? "ok" : "disabled" });
    assert.equal(health.headers.get("x-powered-by"), null);
    assert.equal(health.headers.get("x-content-type-options"), "nosniff");
    assert.ok(health.headers.get("content-security-policy"));

    const cors = async (origin) =>
        (await guest.send("GET", "/api/health", undefined, { Origin: origin })).headers.get("access-control-allow-origin");
    assert.equal(await cors("http://allowed.example"), "http://allowed.example");
    assert.equal(await cors("http://evil.example"), null);

    const missing = await guest.expect(404, "GET", "/api/nope", undefined, "Unknown route");
    assert.equal(missing.success, false);
});

test("form posts cannot be used for CSRF", async () => {
    const user = await createUser("Csrf");
    const response = await user.send("POST", "/api/workspaces", "name=Forged", {
        "Content-Type": "application/x-www-form-urlencoded",
    });
    assert.equal(response.status, 400);
});

test("repeated failed logins are blocked", async () => {
    const guest = new Client();
    const body = { email: "victim@example.com", password: "guess-guess" };
    for (let i = 0; i < 5; i += 1) await guest.expect(401, "POST", "/api/auth/login", body, `Failed attempt ${i + 1}`);
    await guest.expect(429, "POST", "/api/auth/login", body, "Attempt above the limit");
    await guest.expect(429, "POST", "/api/auth/login", { ...body, password }, "Still blocked");
});
