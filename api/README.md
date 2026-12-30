# Fastify API

Run `docker compose up -d --wait` at the repository root. Local-only PostgreSQL and Redis use the credentials in `.env.example`; never deploy these credentials.

Copy `api/.env.example` to `api/.env`, generate an AUTH_SECRET, and set Google credentials when available. Scripts read the process environment. For local development on Node 24, export `NODE_OPTIONS=--env-file=.env` **inside api/** before running commands; do not apply that relative path to root workspace commands.

From `api/`:

1. `pnpm db:migrate`
2. `pnpm db:migrate:auth` (explicit schema setup, never automatic at server start)
3. `pnpm dev`
4. Optionally `pnpm worker` in a separate terminal.

Google callback: `${SITE_URL}/api/auth/callback/google`. Route `/api/*` from the public origin to this API in your development/production reverse proxy. Google credentials may be omitted for schema and non-auth development, but Google sign-in will be unavailable. HTTPS is required for non-local origins.

After the owner's verified Google account exists, run `BOOTSTRAP_OWNER_EMAIL=owner@example.com pnpm owner:bootstrap` using migration privileges. Enroll using Better Auth's two-factor endpoints, then verify TOTP on the session before accessing staff routes. The owner command refuses to run when an owner already exists. Do not put bootstrap identity or migration credentials in the web client.

Current endpoints: health, Better Auth, published notices, own saved notices, basic staff notice workflow, role creation and role assignment. See [status](../docs/implementation-status.md) for remaining work and security limitations. `pnpm check` builds/types/tests. Set TEST_DATABASE_URL to an isolated PostgreSQL test database to run integration tests (they create and remove test content and apply migrations). Never use a production database for tests.

The API uses no shared public response cache yet. Redis serves distributed rate limits; the worker advances a content generation for cache invalidation. The frontend reads published notices from the API.

## PostgreSQL search

Search uses PostgreSQL full-text search and `pg_trgm`, with no separate search server or indexing worker. Run `pnpm --filter @sharkari/api db:migrate` before deploying the API update. Migration `005_notice_search.sql` creates the extension, backfills generated search columns for existing revisions, and builds GIN indexes. The migration role needs permission to create the extension. Adding stored columns and indexes locks the revisions table during migration; schedule this for a quiet period if the table is large.

Search `/search?q=railwy` or `/api/v1/notices?q=railwy`. Full-text matching covers titles, summaries, and nested table/rich-text content, using English stemming and simple tokenization for Hindi. Title substring and trigram matching support partial names and common typos. Results rank title matches first; visitors can choose date sorting and use the existing filters. Queries are parameterized and limited to 200 characters.

Generated columns and indexes update inside PostgreSQL automatically. Public queries join only the current published revision and exclude archived posts, so drafts never appear. Publication changes need no search backfill or queue; the frontend may cache results for up to 60 seconds. The existing Redis worker is unrelated to search. This provides practical full-text search and typo tolerance, not Elasticsearch's distributed analytics or semantic search features.

References: [PostgreSQL full-text search](https://www.postgresql.org/docs/17/textsearch-controls.html), [pg_trgm matching and indexes](https://www.postgresql.org/docs/17/pgtrgm.html).

Run `pnpm check` from `api/` for unit checks. Set `TEST_DATABASE_URL` to an isolated PostgreSQL database for the search migration and behavior tests; never point tests at production.
