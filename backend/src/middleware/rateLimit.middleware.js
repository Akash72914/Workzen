import rateLimit from "express-rate-limit";
import env from "../config/env.js";

const createLimiter = (options) =>
    rateLimit({
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: {
            success: false,
            message: "Too many requests. Please try again later.",
        },
        ...options,
    });

// Counters live in process memory, so each API instance limits independently.
// Use a shared store (e.g. Redis) before scaling to more than one instance.
export const apiLimiter = createLimiter({
    windowMs: 60 * 1000,
    limit: env.apiRateLimit,
});

// Only failed attempts count, so normal sign-ins never lock anyone out.
export const createAuthLimiter = () =>
    createLimiter({
        windowMs: 15 * 60 * 1000,
        limit: env.authRateLimit,
        skipSuccessfulRequests: true,
    });

// Successful registrations count too, to slow down bulk account creation.
export const registerLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    limit: env.authRateLimit,
});
