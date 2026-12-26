// Runs the API tests against a dedicated database whose name ends in "_test".
// Set TEST_DATABASE_URL, or let it default to DATABASE_URL with "_test" added.
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const url = new URL(process.env.TEST_DATABASE_URL || process.env.DATABASE_URL);

if (!process.env.TEST_DATABASE_URL && !url.pathname.endsWith("_test")) {
    url.pathname += "_test";
}

if (!url.pathname.endsWith("_test")) {
    throw new Error("Refusing to run: the test database name must end in _test");
}

const env = {
    ...process.env,
    DATABASE_URL: url.href,
    JWT_SECRET: "test-only-secret-with-more-than-32-characters",
    CORS_ORIGINS: "http://allowed.example",
    // Never the cache from .env. The tests start their own, see test/helpers.js.
    REDIS_URL: "",
    REDIS_ENABLED: "",
};

const run = (command, args) => {
    const { status } = spawnSync(command, args, { stdio: "inherit", env });

    if (status !== 0) process.exit(status ?? 1);
};

const files = readdirSync("test")
    .filter((file) => file.endsWith(".test.js"))
    .map((file) => `test/${file}`);

// "migrate deploy" also creates the database when it does not exist yet.
run(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"]);
run(process.execPath, ["--test", ...files]);
