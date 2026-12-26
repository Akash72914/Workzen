import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import env from "./config/env.js";
import prisma from "./config/prisma.js";
import { getRedisStatus } from "./config/redis.js";
import { apiLimiter } from "./middleware/rateLimit.middleware.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import authRouter from "./routes/auth.routes.js";
import workspaceRouter from "./routes/workspace.routes.js";
import memberRouter from "./routes/member.routes.js";
import projectRouter from "./routes/project.routes.js";
import projectMemberRouter from "./routes/projectMember.routes.js";
import taskRouter from "./routes/task.routes.js";
import activityRouter from "./routes/activity.routes.js";
import notificationRouter from "./routes/notification.routes.js";

const app = express();

app.set("trust proxy", env.trustProxy);

// Middlewares
app.use(helmet());
app.use(cors({ origin: env.corsOrigins, credentials: true }));
app.use(
    express.json({
        limit: "100kb",
        // PostgreSQL text columns cannot store null characters.
        reviver: (key, value) =>
            typeof value === "string" ? value.replaceAll("\0", "") : value,
    }),
);
app.use(cookieParser());

app.get("/", (req, res) => {
    res.send("API WORKING");
});

app.get("/api/health", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        // The cache is optional, so losing it does not make the API unhealthy.
        res.json({ success: true, status: "ok", cache: getRedisStatus() });
    } catch (error) {
        console.error("Health check failed:", error.message);
        res.status(503).json({ success: false, status: "unavailable" });
    }
});

app.use("/api", apiLimiter, (req, res, next) => {
    // Responses are personal, so no browser or proxy may cache them.
    res.set("Cache-Control", "no-store");
    // Requests without a body would otherwise crash destructuring.
    req.body ??= {};
    next();
});

app.use("/api/auth", authRouter);
app.use("/api/workspaces", workspaceRouter);
app.use("/api/workspaces", memberRouter);
app.use("/api/workspaces", projectRouter);
app.use("/api/workspaces", projectMemberRouter);
app.use("/api/workspaces", taskRouter);
app.use("/api/workspaces", activityRouter);
app.use("/api/notifications", notificationRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
