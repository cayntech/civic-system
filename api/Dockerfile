FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
# If using pnpm, copy pnpm-lock.yaml too
COPY pnpm-lock.yaml* ./

RUN npm install -g pnpm
RUN pnpm install

COPY . .

RUN pnpm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY package*.json ./
COPY pnpm-lock.yaml* ./

RUN pnpm install --prod

COPY --from=build /app/dist ./dist

EXPOSE 9000

CMD ["node", "dist/main"]
