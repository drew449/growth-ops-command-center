# Multi-stage build targeting Next.js's "standalone" output (see next.config.ts).
# Uses node:22-slim (Debian/glibc) rather than alpine so better-sqlite3's
# prebuilt binary works without extra musl-related fuss; build-essential is
# still installed as a fallback in case no prebuilt binary matches.

FROM node:22-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# AUTH_SECRET only needs to be a *valid* value at build time (Next statically
# analyzes routes); the real secret is provided at runtime via `docker run -e`.
ENV AUTH_SECRET=build-time-placeholder
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN useradd --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nextjs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nextjs /app/.next/static ./.next/static

# SQLite lives here — mount a volume at /app/data to persist users across
# container restarts/redeploys (see README "Docker" section).
RUN mkdir -p /app/data && chown nextjs:nextjs /app/data
VOLUME ["/app/data"]

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV DATABASE_PATH=/app/data/app.db

CMD ["node", "server.js"]
