const isDev = process.env.NODE_ENV === "development";

// The browser talks to /api on the frontend's own origin. Next.js forwards those
// requests to the API, unless a reverse proxy such as Nginx already does.
// Rewrites are fixed at build time, so set API_PROXY_TARGET before "next build".
const apiTarget = process.env.API_PROXY_TARGET || "http://localhost:4000";
const publicApiUrl = process.env.NEXT_PUBLIC_API_URL || "";
const apiOrigin = publicApiUrl.startsWith("http")
  ? new URL(publicApiUrl).origin
  : "";

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js and the theme bootstrap use inline scripts. Development also evals.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}${isDev ? " ws:" : ""}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  // The Docker image runs the self-contained server. "npm start" does not need it.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  experimental: {
    // Project pages only hold the project ID, so the browser may reuse them for
    // 5 minutes. The project itself is always loaded from the API.
    staleTimes: { dynamic: 300 },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiTarget}/api/:path*` },
    ];
  },
};

export default nextConfig;
