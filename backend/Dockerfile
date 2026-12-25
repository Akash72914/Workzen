FROM node:24-alpine
# Prisma Migrate needs OpenSSL.
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production

# "npm ci" runs "prisma generate", which needs the schema.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --omit=dev

COPY src ./src

USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:4000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

# Started without npm, so that the process receives SIGTERM and shuts down cleanly.
CMD ["node", "src/server.js"]
