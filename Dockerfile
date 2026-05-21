FROM oven/bun:1.2-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS prisma
COPY prisma ./prisma
RUN bunx prisma generate

FROM oven/bun:1.2-alpine AS runner
WORKDIR /app
COPY --from=prisma /app/node_modules ./node_modules
COPY --from=prisma /app/prisma ./prisma
COPY . .
EXPOSE 44001
CMD ["bun", "run", "server.ts"]