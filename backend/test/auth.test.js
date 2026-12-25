import assert from "node:assert/strict";
import { test } from "node:test";
import jwt from "jsonwebtoken";
import { Client, createUser, password, prisma } from "./helpers.js";

test("registration validates input and never returns secrets", async () => {
    const guest = new Client();
    const email = `new.${Date.now()}@example.com`;
    const path = "/api/auth/register";

    const created = await guest.expect(201, "POST", path, {
        name: "New", email, password, tokenVersion: 9, id: "hijack",
    }, "Extra fields are ignored (mass assignment)");
    assert.deepEqual(Object.keys(created.user).sort(), ["createdAt", "email", "id", "name"]);
    const stored = await prisma.user.findUnique({ where: { email } });
    assert.equal(stored.tokenVersion, 0);
    assert.match(stored.password, /^\$2[aby]\$10\$/);

    await guest.expect(409, "POST", path, { name: "Dup", email, password }, "Duplicate email");
    await guest.expect(409, "POST", path, { name: "Dup", email: email.toUpperCase(), password }, "Duplicate email in another case");

    const invalid = await guest.expect(400, "POST", path, { name: "", email: "x", password: "short77" }, "Invalid fields");
    assert.ok(!JSON.stringify(invalid).includes("short77"), "password must not be echoed");

    await guest.expect(400, "POST", path, { name: "A", email: `b${email}`, password: ["longpassword"] }, "Password sent as an array");
    await guest.expect(400, "POST", path, { name: "A", email: `b${email}`, password: "a".repeat(73) }, "Password above the bcrypt limit");
    await guest.expect(400, "POST", path, '{"name":', "Malformed JSON");
    await guest.expect(400, "POST", path, undefined, "Missing body");
    await guest.expect(413, "POST", path, { name: "a".repeat(200_000) }, "Oversized body");
});

test("simultaneous registrations create one account", async () => {
    const body = { name: "Race", email: `race.${Date.now()}@example.com`, password };
    const results = await Promise.all(
        Array.from({ length: 5 }, () => new Client().send("POST", "/api/auth/register", body)),
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
});

test("login sets a hardened cookie and hides which part was wrong", async () => {
    const user = await createUser("Login");
    const guest = new Client();

    const ok = await guest.send("POST", "/api/auth/login", { email: user.email, password });
    const [cookie] = ok.headers.getSetCookie();
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.ok(!JSON.stringify(ok.data).includes("$2"), "hash must not be returned");

    const wrong = await new Client().expect(401, "POST", "/api/auth/login", { email: user.email, password: "wrong-password" }, "Wrong password");
    const unknown = await new Client().expect(401, "POST", "/api/auth/login", { email: "nobody@example.com", password }, "Unknown email");
    assert.equal(wrong.message, unknown.message);
    await new Client().expect(400, "POST", "/api/auth/login", { email: { $ne: null }, password }, "Operator object instead of email");
});

test("tampered, expired and unsigned tokens are rejected", async () => {
    const user = await createUser("Token");
    const attempt = async (token, scenario) => {
        const client = new Client();
        client.cookie = `token=${token}`;
        await client.expect(401, "GET", "/api/auth/profile", undefined, scenario);
    };
    const payload = { userId: user.user.id, tokenVersion: 0 };

    await new Client().expect(401, "GET", "/api/auth/profile", undefined, "No cookie");
    await attempt("garbage", "Malformed token");
    await attempt(jwt.sign(payload, "another-secret"), "Token signed with another secret");
    await attempt(jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: -10 }), "Expired token");
    await attempt(jwt.sign(payload, null, { algorithm: "none" }), "Unsigned token (alg none)");
    await attempt(jwt.sign(payload, process.env.JWT_SECRET, { algorithm: "HS512" }), "Unexpected algorithm");
    await attempt(jwt.sign({ ...payload, userId: "missing" }, process.env.JWT_SECRET), "Token of a deleted user");
});

test("profile can be read and renamed, but nothing else", async () => {
    const user = await createUser("Profile");
    const { user: profile } = await user.expect(200, "GET", "/api/auth/profile");
    assert.deepEqual(Object.keys(profile).sort(), ["createdAt", "email", "id", "name"]);

    const { user: updated } = await user.expect(200, "PATCH", "/api/auth/profile", { name: "Renamed", email: "evil@example.com" }, "Email in body is ignored");
    assert.equal(updated.name, "Renamed");
    assert.equal(updated.email, user.email);
    await user.expect(400, "PATCH", "/api/auth/profile", { name: " " }, "Blank name");
    await new Client().expect(401, "PATCH", "/api/auth/profile", { name: "X" }, "Not signed in");
});

test("changing the password ends every other session", async () => {
    const laptop = await createUser("Password");
    const phone = new Client();
    await phone.expect(200, "POST", "/api/auth/login", { email: laptop.email, password });
    const next = "another-long-password";

    await laptop.expect(400, "PATCH", "/api/auth/password", { currentPassword: "wrong", newPassword: next }, "Wrong current password");
    await laptop.expect(400, "PATCH", "/api/auth/password", { currentPassword: password, newPassword: "short" }, "New password too short");
    await laptop.expect(200, "PATCH", "/api/auth/password", { currentPassword: password, newPassword: next });

    await laptop.expect(200, "GET", "/api/auth/profile", undefined, "Current session stays signed in");
    await phone.expect(401, "GET", "/api/auth/profile", undefined, "Other session is signed out");
    await phone.expect(401, "POST", "/api/auth/login", { email: laptop.email, password }, "Old password no longer works");
    await phone.expect(200, "POST", "/api/auth/login", { email: laptop.email, password: next }, "New password works");
});

test("logout clears the cookie, even for an expired session", async () => {
    const user = await createUser("Logout");
    await user.expect(200, "POST", "/api/auth/logout");
    await user.expect(401, "GET", "/api/auth/profile", undefined, "After logout");
    await new Client().expect(200, "POST", "/api/auth/logout", undefined, "Logout without a session");
});
