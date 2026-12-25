# API workspace

TypeScript backend bootstrap for the [backend plan](../docs/backend-implementation-plan.md).

The frontend remains at the repository root; `api/` is a separate pnpm workspace. Run `pnpm install` at the root, then `pnpm dev:api` (port 4000). `pnpm dev:all` runs both applications. Use `pnpm check:api` for type checking, compilation and HTTP tests. Production compilation: `pnpm --filter @sharkari/api build`; launch: `pnpm --filter @sharkari/api start`.

Node reads HOST and PORT from the process environment. `.env.example` is a reference, not automatically loaded. Local binding defaults to loopback. Set HOST explicitly in a container behind a trusted reverse proxy.

`GET /health/live` proves only that this bootstrap process is alive. `GET /health/ready` deliberately returns 503: CMS/database/auth are not configured. All other routes return 404. Do not deploy this as the finished content backend.

The API now uses Fastify with Helmet and per-process request limits. See [Fastify architecture](../docs/fastify-architecture.md) for the updated backend decision. PostgreSQL, Redis-backed quotas, authentication and the admin UI remain pending. No production content or staff endpoints are exposed yet.
