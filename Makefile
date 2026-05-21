dev:
	bun --watch server.ts

start:
	bun run server.ts

migrate:
	bunx --bun prisma migrate dev --name init

generate:
	bunx --bun prisma generate

studio:
	bunx --bun prisma studio

reset:
	bunx --bun prisma migrate reset