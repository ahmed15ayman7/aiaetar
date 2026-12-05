# The public site as a self-contained Node server (Next.js standalone output).
# Build context is the web/ folder. It needs no database at build time.
FROM node:22-alpine AS build
WORKDIR /app
# Keep the build inside a small host: one Node heap, no telemetry.
ENV NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1024
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# `npm run build` is `prisma generate && next build`. The URL is a placeholder: nothing connects while building.
RUN DATABASE_URL=postgres://build:build@localhost:5432/build npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--max-old-space-size=192
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Next writes its image and fetch caches here; the non-root user must be able to.
RUN mkdir -p .next/cache && chown -R node:node .next/cache
USER node
EXPOSE 3000
CMD ["node", "server.js"]
