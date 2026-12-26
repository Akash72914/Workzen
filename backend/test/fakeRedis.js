import net from "node:net";

// A stand-in with the few Redis commands the API uses, so that the tests run
// without Redis. Set TEST_REDIS_URL to run them against a real server.
const store = new Map();

const read = (key) => {
    const entry = store.get(key);
    if (entry && entry.expiresAt <= Date.now()) store.delete(key);
    return store.get(key);
};

const toRegExp = (glob) =>
    new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`);

const commands = {
    PING: () => "PONG",
    CLIENT: () => "OK",
    GET: (key) => [read(key)?.value ?? null],
    MGET: (...keys) => keys.map((key) => read(key)?.value ?? null),
    SET: (key, value, ...options) => {
        if (options.includes("NX") && read(key)) return null;
        const seconds = options.includes("EX") ? Number(options[options.indexOf("EX") + 1]) : Infinity;
        store.set(key, { value, expiresAt: Date.now() + seconds * 1000 });
        return "OK";
    },
    DEL: (...keys) => keys.filter((key) => read(key) && store.delete(key)).length,
    EXPIRE: (key, seconds) => {
        if (!read(key)) return 0;
        read(key).expiresAt = Date.now() + seconds * 1000;
        return 1;
    },
    TTL: (key) => (read(key) ? Math.ceil((read(key).expiresAt - Date.now()) / 1000) : -2),
    SCAN: (cursor, ...options) => {
        const pattern = toRegExp(options[options.indexOf("MATCH") + 1]);
        return ["0", [...store.keys()].filter((key) => read(key) && pattern.test(key))];
    },
};

const encode = (value) => {
    if (value === null) return "$-1\r\n";
    if (typeof value === "number") return `:${value}\r\n`;
    if (Array.isArray(value)) return `*${value.length}\r\n${value.map(encode).join("")}`;
    return `$${Buffer.byteLength(value)}\r\n${value}\r\n`;
};

const execute = ([name, ...args]) => {
    const command = commands[name.toUpperCase()];
    if (!command) return `-ERR unknown command '${name}'\r\n`;

    const result = command(...args);
    // GET answers with one value, wrapped above only to share encode().
    return name.toUpperCase() === "GET" ? encode(result[0]) : encode(result);
};

// Takes one complete command (*N, then N times $length and text) off the buffer.
const takeCommand = (buffer) => {
    let position = 0;
    const line = () => {
        const end = buffer.indexOf("\r\n", position);
        if (end < 0) return null;
        const text = buffer.toString("utf8", position + 1, end);
        position = end + 2;
        return Number(text);
    };

    const count = line();
    if (count === null) return null;

    const args = [];
    for (let index = 0; index < count; index += 1) {
        const length = line();
        if (length === null || buffer.length < position + length + 2) return null;
        args.push(buffer.toString("utf8", position, position + length));
        position += length + 2;
    }

    return { args, rest: buffer.subarray(position) };
};

export const startFakeRedis = async () => {
    const server = net.createServer((socket) => {
        let buffer = Buffer.alloc(0);

        socket.on("error", () => {});
        socket.on("data", (chunk) => {
            buffer = Buffer.concat([buffer, chunk]);
            for (let next = takeCommand(buffer); next; next = takeCommand(buffer)) {
                buffer = next.rest;
                socket.write(execute(next.args));
            }
        });
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    server.unref();

    return `redis://127.0.0.1:${server.address().port}`;
};
