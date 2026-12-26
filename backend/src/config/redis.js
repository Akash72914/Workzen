import { createClient } from "redis";
import env from "./env.js";

// Redis only holds copies of data that PostgreSQL has, so nothing in here may
// stop the API from starting or answering.
let client = null;
let connected = false;

// 200 ms, 400 ms, 800 ms ... up to the maximum. The random part keeps several
// instances from reconnecting at the same moment. It never gives up.
const reconnectDelay = (retries) =>
    Math.min(200 * 2 ** Math.min(retries, 10), env.redis.retryMaxDelay) +
    Math.floor(Math.random() * 200);

const createRedisClient = () => {
    const redis = createClient({
        url: env.redis.url,
        // Every server and hosting provider supports version 2 of the protocol.
        RESP: 2,
        maintNotifications: "disabled",
        // Commands fail at once while disconnected instead of piling up.
        disableOfflineQueue: true,
        socket: {
            connectTimeout: env.redis.connectTimeout,
            reconnectStrategy: reconnectDelay,
        },
    });

    // An outage is logged once, not on every attempt to reconnect. Only the
    // message is logged, because error objects can carry connection details.
    let failing = false;

    redis.on("ready", () => {
        console.log(failing ? "Redis reconnected" : "Redis connected");
        failing = false;
        connected = true;
    });
    redis.on("error", (error) => {
        if (!failing) {
            console.error(
                `Redis ${connected ? "disconnected" : "connection failed"}, continuing without cache:`,
                error.code || error.message,
            );
        }
        failing = true;
        connected = false;
    });

    return redis;
};

// Resolves once connected. The server does not wait for it.
export const connectRedis = async () => {
    if (!env.redis.enabled || client) return;

    try {
        client = createRedisClient();
        await client.connect();
    } catch (error) {
        console.error("Redis could not be started, continuing without cache:", error.message);
    }
};

// The connected client, or null while Redis is off or cannot be reached.
export const getRedis = () => (client?.isReady ? client : null);

export const getRedisStatus = () => {
    if (!env.redis.enabled) return "disabled";

    return getRedis() ? "ok" : "unavailable";
};

export const closeRedis = async () => {
    const redis = client;
    client = null;

    if (!redis?.isOpen) return;

    // close() waits for replies that are still due, which needs a connection.
    if (redis.isReady) await redis.close();
    else redis.destroy();
};
