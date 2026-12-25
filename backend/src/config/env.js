import "dotenv/config";

const isProduction = process.env.NODE_ENV === "production";

const required = (name) => {
    const value = process.env[name];

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
};

const env = {
    isProduction,
    port: Number(process.env.PORT) || 4000,
    databaseUrl: required("DATABASE_URL"),
    jwtSecret: required("JWT_SECRET"),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
    // Only needed when the browser calls the API from a different origin.
    corsOrigins: (
        process.env.CORS_ORIGINS ??
        (isProduction ? "" : "http://localhost:3000,http://localhost:3001")
    )
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    // Number of reverse proxies in front of the API (1 for the bundled Nginx).
    trustProxy: Number(process.env.TRUST_PROXY) || 0,
    authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 20,
    apiRateLimit: Number(process.env.API_RATE_LIMIT) || 600,
};

if (env.jwtSecret.length < 32) {
    const message = "JWT_SECRET must be at least 32 characters long";

    if (isProduction) throw new Error(message);

    console.warn(`Warning: ${message}. This is refused in production.`);
}

if (env.corsOrigins.includes("*")) {
    throw new Error("CORS_ORIGINS cannot contain a wildcard");
}

export default env;
