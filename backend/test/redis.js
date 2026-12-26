import net from "node:net";
import { createClient } from "redis";
import { startFakeRedis } from "./fakeRedis.js";

const target = new URL(process.env.TEST_REDIS_URL || (await startFakeRedis()));

// The API connects through this proxy, so that tests can break the connection.
const sockets = new Set();
let frozen = false;

const proxy = net.createServer((incoming) => {
    const outgoing = net.connect(Number(target.port) || 6379, target.hostname);

    for (const [from, to] of [[incoming, outgoing], [outgoing, incoming]]) {
        sockets.add(from);
        from.on("data", (chunk) => frozen || to.write(chunk));
        from.on("error", () => {});
        from.on("close", () => {
            sockets.delete(from);
            to.destroy();
        });
    }
});

const listen = (port) => new Promise((resolve) => proxy.listen(port, "127.0.0.1", resolve));
await listen(0);
const { port } = proxy.address();

const proxyUrl = new URL(target);
proxyUrl.hostname = "127.0.0.1";
proxyUrl.port = port;
export const redisUrl = proxyUrl.href;

const disconnectAll = () => sockets.forEach((socket) => socket.destroy());

export const outage = {
    // Refuses connections, like a server that is down.
    start: async () => {
        const closed = new Promise((resolve) => proxy.close(resolve));
        disconnectAll();
        await closed;
    },
    end: () => listen(port),
    // Keeps the connection open but never answers.
    freeze: () => {
        frozen = true;
    },
    unfreeze: () => {
        frozen = false;
        disconnectAll();
    },
};

// Looks at the stored entries directly, past the API and the proxy.
export const inspector = createClient({ url: target.href, RESP: 2, maintNotifications: "disabled" });
await inspector.connect();

export const stopRedis = async () => {
    inspector.destroy();
    if (proxy.listening) await outage.start();
};
