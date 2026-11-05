FROM node:20-alpine AS base

WORKDIR /app

RUN npm install -g pnpm@10.30.2

FROM base AS build

ENV NODE_ENV=production

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod=false

COPY . .

RUN pnpm run build

# Production stage
FROM base AS production

ENV NODE_ENV=production

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

COPY --from=build /app/dist ./dist

EXPOSE 9000

CMD ["node", "dist/main"]
