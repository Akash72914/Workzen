import app from "./app.js";
import env from "./config/env.js";
import prisma from "./config/prisma.js";
import { closeRedis, connectRedis } from "./config/redis.js";

const server = app.listen(env.port, (error) => {
    if (error) throw error;
    console.log("Server Started at Port:", env.port);
});

// Not awaited: the API also works while Redis cannot be reached.
connectRedis();

const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);

    // Do not hang forever on connections that never close.
    setTimeout(() => process.exit(1), 10_000).unref();

    server.close(async () => {
        await Promise.allSettled([prisma.$disconnect(), closeRedis()]);
        process.exit(0);
    });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
