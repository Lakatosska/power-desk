# ---- Stage 1: build ----
FROM node:22-slim AS build
WORKDIR /app
ENV NX_DAEMON=false
RUN npm install -g pnpm@9.15.0

COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

COPY . .
RUN pnpm install --offline --frozen-lockfile
RUN pnpm nx run @power-desk/mock-server:build:production

# ---- Stage 2: run ----
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/mock-server/dist ./apps/mock-server/dist
EXPOSE 8080
CMD ["node", "apps/mock-server/dist/main.js"]