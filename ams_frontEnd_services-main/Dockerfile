# Stage 1: Build the pnpm monorepo
FROM node:20-alpine AS builder

# Enable corepack and install pnpm
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

# Copy workspace manifests for dependency layer caching
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./

# Copy each package/app manifest individually so install is cached unless lockfile changes
COPY packages/api-types/package.json packages/api-types/
COPY packages/constants/package.json packages/constants/
COPY packages/permissions/package.json packages/permissions/
COPY packages/schemas/package.json packages/schemas/
COPY packages/ui/package.json packages/ui/
COPY packages/utils/package.json packages/utils/
COPY apps/web/package.json apps/web/

RUN pnpm install --frozen-lockfile

# Copy full source
COPY . .

# VITE_* vars are baked at build time — values come from .env, passed via
# --build-arg (no defaults here; see .env.example)
ARG VITE_API_BASE_URL
ARG VITE_PUBLIC_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_PUBLIC_BASE_URL=$VITE_PUBLIC_BASE_URL

# Build all dependency packages first (excludes @ams/web itself)
RUN pnpm turbo build --filter=@ams/web^...

# Build the web app with vite only — skips tsc type checking
RUN pnpm --filter=@ams/web exec vite build

# Stage 2: Serve static assets with nginx
FROM nginx:1.27-alpine

COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
