# syntax=docker/dockerfile:1
# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
# prisma generate (postinstall) reads prisma.config.ts, which needs a URL to exist.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --fetch-timeout=600000 --fetch-retries=5
COPY . .
RUN pnpm build && pnpm prune --prod --ignore-scripts

# ---- runtime ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/static ./static
COPY package.json prisma.config.ts ./
USER node
EXPOSE 3000
# Apply pending migrations, then start the API.
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && node dist/main.js"]
