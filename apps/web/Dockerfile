# ---- Stage 1: build ----
FROM node:22-slim AS build
WORKDIR /app
ENV NX_DAEMON=false
RUN npm install -g pnpm@9.15.0

COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

COPY . .
RUN pnpm install --offline --frozen-lockfile
RUN pnpm nx run web:build

# ---- Stage 2: serve ----
FROM nginx:stable-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80