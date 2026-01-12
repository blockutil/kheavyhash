# Development Dockerfile for KHeavyHash
FROM node:20-alpine AS base

# Install pnpm, bash, and zsh
RUN apk add --no-cache bash zsh && \
    corepack enable && corepack prepare pnpm@latest --activate

# Set working directory
WORKDIR /app

# Copy package files (lockfile may not exist yet)
COPY package.json pnpm-workspace.yaml .npmrc* ./

# Development stage (default for docker-compose)
FROM base AS development
# Dependencies will be installed in postCreateCommand
EXPOSE 3000
CMD ["tail", "-f", "/dev/null"]

# Build stage (for CI/CD)
FROM base AS build
COPY . .
RUN pnpm install && pnpm run build && pnpm run test

# Production stage (minimal, just the built package)
FROM node:20-alpine AS production
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/README.md ./README.md
COPY --from=build /app/LICENSE ./LICENSE
CMD ["node", "--version"]
