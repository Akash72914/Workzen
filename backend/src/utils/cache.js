import { randomUUID } from "node:crypto";
import env from "../config/env.js";
import { getRedis } from "../config/redis.js";

export const CACHE_PREFIX = "workzen:";

const VERSION_TTL = 24 * 60 * 60;
const MAX_VALUE_BYTES = 1024 * 1024;
const PAUSE_AFTER_TIMEOUT = 5000;
const GRACE_PERIOD = 50;
const TIMED_OUT = Symbol("timed out");
const SCAN_COUNT = 200;

const log = (...message) => {
    if (env.redis.debug) console.log("[cache]", ...message);
};

const warn = (message, error) => console.warn(`[cache] ${message}:`, error.message);

class CacheUnavailable extends Error {}

let pausedUntil = 0;

// Runs a Redis command with a time limit. The client's own timeout only covers
// commands that are still waiting to be sent, not a server that stops answering.
const run = async (command) => {
    const redis = getRedis();

    if (!redis || Date.now() < pausedUntil) {
        throw new CacheUnavailable("Redis is unavailable");
    }

    let timer;
    const timeout = new Promise((resolve, reject) => {
        timer = setTimeout(reject, env.redis.commandTimeout, TIMED_OUT);
    });

    const reply = command(redis);

    try {
        return await Promise.race([reply, timeout]);
    } catch (error) {
        if (error !== TIMED_OUT) throw error;

        // While Node.js was busy, for example with a password hash, the reply may
        // have arrived without being read. Give it a last chance before giving up.
        const late = new Promise((resolve, giveUp) => {
            timer = setTimeout(giveUp, GRACE_PERIOD, TIMED_OUT);
        });

        return await Promise.race([reply, late]).catch((failure) => {
            if (failure !== TIMED_OUT) throw failure;

            // Otherwise every request would wait for the same silent server.
            pausedUntil = Date.now() + PAUSE_AFTER_TIMEOUT;
            throw new Error(`No answer within ${env.redis.commandTimeout} ms`);
        });
    } finally {
        clearTimeout(timer);
    }
};

const parse = (key, text) => {
    if (text === null) return null;

    try {
        return JSON.parse(text);
    } catch (error) {
        warn(`Ignored an unreadable value in ${key}`, error);
        return null;
    }
};

// Returns the values in the order of the keys, with null for a missing one.
// Returns null instead of a list when Redis cannot be used.
export const getCache = async (...keys) => {
    try {
        const values = await run((redis) => redis.mGet(keys));

        return values.map((value, index) => parse(keys[index], value));
    } catch (error) {
        if (!(error instanceof CacheUnavailable)) warn("Read failed", error);
        return null;
    }
};

export const setCache = async (key, value, ttl = env.redis.defaultTtl) => {
    try {
        const text = JSON.stringify(value);

        if (Buffer.byteLength(text) > MAX_VALUE_BYTES) {
            log("TOO LARGE", key);
            return false;
        }

        // Every entry expires, so the cache cannot grow without limit.
        await run((redis) => redis.set(key, text, { expiration: { type: "EX", value: ttl } }));
        return true;
    } catch (error) {
        if (!(error instanceof CacheUnavailable)) warn(`Write failed for ${key}`, error);
        return false;
    }
};

// Keys that should have been deleted while Redis could not be reached. They are
// not read again until the deletion has succeeded, because Redis may come back
// with the old values.
const pendingDeletes = new Set();

export const deleteCache = async (...keys) => {
    if (!env.redis.enabled) return true;

    const batch = [...new Set([...pendingDeletes, ...keys])];
    if (batch.length === 0) return true;

    const wasPending = pendingDeletes.size > 0;
    batch.forEach((key) => pendingDeletes.add(key));

    try {
        await run((redis) => redis.del(batch));
        batch.forEach((key) => pendingDeletes.delete(key));
        log("DELETE", batch.join(" "));
        return true;
    } catch (error) {
        // Added again, since an overlapping call may have removed them.
        batch.forEach((key) => pendingDeletes.add(key));
        // Once per outage, not for every change made during it.
        if (!wasPending) warn("Invalidation failed, repeated before the next read", error);
        return false;
    }
};

// Frees the memory of many entries, for example of a deleted workspace. It walks
// the keys with SCAN, which does not block Redis the way KEYS does. Data that has
// changed is invalidated by deleteCache instead, which cannot miss an entry.
export const deleteCacheByPattern = async (pattern) => {
    if (!pattern.startsWith(CACHE_PREFIX) || pattern === `${CACHE_PREFIX}*`) {
        throw new Error("The pattern must select a part of the Workzen cache");
    }

    try {
        let cursor = "0";
        do {
            const page = await run((redis) =>
                redis.scan(cursor, { MATCH: pattern, COUNT: SCAN_COUNT }),
            );
            if (page.keys.length > 0) await run((redis) => redis.del(page.keys));
            cursor = page.cursor;
        } while (cursor !== "0");
    } catch (error) {
        if (!(error instanceof CacheUnavailable)) warn(`Clean-up failed for ${pattern}`, error);
    }
};

// Reads the current version, or starts one. When several requests start one at
// the same time, all of them get the one that was stored first.
const startVersion = async (versionKey) => {
    try {
        const [, version] = await run((redis) =>
            Promise.all([
                redis.set(versionKey, JSON.stringify(randomUUID()), {
                    condition: "NX",
                    expiration: { type: "EX", value: VERSION_TTL },
                }),
                redis.get(versionKey),
            ]),
        );

        return parse(versionKey, version);
    } catch (error) {
        if (!(error instanceof CacheUnavailable)) warn("Read failed", error);
        return null;
    }
};

const loading = new Map();

// Cache-aside: returns the cached value, or loads it and stores a copy.
//
// Each value is stored with the version that was current before it was loaded.
// Deleting the version key therefore invalidates every value that belongs to it,
// including one that a slower request read earlier and only stores afterwards.
export const remember = async ({ key, versionKey, ttl, load }) => {
    if (!env.redis.enabled) return load();
    if (pendingDeletes.has(versionKey) && !(await deleteCache())) return load();

    const cached = await getCache(versionKey, key);
    if (!cached) return load();

    const [storedVersion, entry] = cached;

    if (storedVersion && entry?.version === storedVersion) {
        log("HIT", key);
        return entry.data;
    }

    const version = storedVersion ?? (await startVersion(versionKey));
    if (!version) return load();

    // Requests that miss at the same time share one database query. The version is
    // part of the name, so nobody joins a query that started before a change.
    const name = `${key}@${version}`;

    if (!loading.has(name)) {
        log("MISS", key);
        loading.set(
            name,
            load()
                .then((data) => {
                    // Not awaited: the answer does not depend on it.
                    if (data !== null && data !== undefined) setCache(key, { version, data }, ttl);
                    return data;
                })
                .finally(() => loading.delete(name)),
        );
    }

    return loading.get(name);
};
