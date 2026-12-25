# Backend and monorepo task checklist

This checklist tracks actual implementation, not proposed capabilities. Checked infrastructure items do not mean the production backend is complete.

## Workspace foundation

- [x] pnpm workspace includes root Next.js frontend and `api/` TypeScript backend.
- [x] API has independent package scripts, strict compiler configuration and output directory.
- [x] Frontend TypeScript/ESLint excludes backend sources; API has its own compiler check.
- [x] Root commands support individual and concurrent development, builds and API checks.
- [x] Nested dependencies, build output and secrets are ignored; example environment file contains no credentials.
- [x] HTTP bootstrap has loopback default, bounded header/request timeouts, security headers and graceful shutdown.
- [x] Liveness/readiness are distinct; readiness fails until required integrations exist.
- [x] HTTP tests verify readiness denial, absent privileged endpoints, method handling and cache headers.
- [x] GitHub Actions definitions cover frontend and backend independently with a frozen workspace lockfile.
- [ ] First GitHub-hosted CI execution confirmed after these changes are pushed.

## Backend plan phases

- [x] Select Fastify and pin framework/security plugin versions.
- [x] Test security headers, body limits, sanitized errors and forwarded-header quota bypass prevention.
- [ ] Verify production authentication and database library compatibility.
- [x] Replace the raw HTTP bootstrap with Fastify.
- [ ] Implement the admin interface and protected content API.
- [ ] Provision PostgreSQL, implement schema/migrations and test transactions.
- [ ] Google public sign-in and database sessions; remove demo auth.
- [ ] Complete staff invitations and session revocation administration.
- [ ] Super Admin bootstrap and last-owner protection.
- [ ] Manager delegation ceilings, custom roles, scoped permissions and negative authorization tests.
- [ ] CMS editor, revisions, review, publication and scheduling.
- [ ] Connect published content to frontend routes, hero, banner, listings and search.
- [ ] Redis limits/cache and end-to-end cache invalidation.
- [ ] Quarantined uploads, scans and persistent storage.
- [ ] Transactional outbox, durable worker and retries.
- [ ] Approved-source imports and review inbox.
- [ ] Audit records, monitoring, backups and restore drill.
- [ ] Production security review and maintainer acceptance tests.

## Security review of this change

Protected account, staff and content routes now use PostgreSQL sessions, verified staff identity and scoped authorization. Mutation requests require the configured Origin. Public owner setup is disabled; initial ownership requires the operator CLI. Application MFA is deliberately disabled by owner decision, increasing dependence on Google account security.

CI uses read-only permissions and pinned actions, without production secrets or deployment. Integration tests cover review separation, concurrent writes, unauthorized access, scoped draft visibility, soft deletion and revoked staff access. This is not a penetration test or a guarantee against compromise.

## Implementation progress — 25 December 2026

- [x] Local Docker PostgreSQL and Redis (localhost ports, persistent development volumes).
- [x] PostgreSQL migration runner with transaction/advisory lock and application schema.
- [x] Real PostgreSQL tests for migration replay, review separation, concurrent publication and withdrawal.
- [x] Better Auth PostgreSQL/Google provider integration and explicit auth schema migration command.
- [x] Published-only list/detail endpoints; account access requires a session.
- [x] Basic notice create/submit/review/publish/unpublish services with audit/outbox writes in one transaction.
- [x] Basic scoped permission/delegation evaluator and negative tests.
- [x] Staff mutations require verified identity, current staff status, scoped permissions and strict origin checks.
- [x] Owner bootstrap command requires an existing verified account; no public owner signup.
- [x] Saved-notice account routes use server-derived user identity.
- [x] Redis-backed API quotas available in the configured server.
- [ ] Real Google OAuth round trip with project credentials.
- [x] Disable application two-factor authentication at the owner’s request; keep verified Google identity and server-side staff authorization.
- [ ] Complete invitation, role editing/suspension and manager delegation administration.
- [ ] Complete structured notice fields, draft editing, previews, translations, archive/restore and pagination.
- [ ] Scheduled publication, robust outbox retries/dead-letter monitoring and shared public cache invalidation.
- [ ] Media scanning/storage, import adapters and notification delivery.
- [x] Connect login, profile, staff editor and owner team administration to the API.
- [ ] Wire public Next.js content pages to the API.

The current implementation is a development foundation, not the full production backend. The initial outbox worker only advances a Redis content generation; it does not yet invalidate frontend/CDN caches. Staff assignment currently requires an existing verified account, not a completed invitation delivery workflow. Do not expose the development stack publicly before the remaining acceptance tests and controls pass.

## Staff dashboard and account improvements

- [x] Search and status filters, permission-aware content actions and draft editing.
- [x] Confirmed soft deletion removes notices from API publication and retains audit/revision history.
- [x] Owner team management assigns Writer, Reviewer or Content manager roles to existing verified accounts.
- [x] Google login and profile have loading, error and save feedback; no application MFA challenge.
- [x] Remove public owner bootstrap and cookie logging; reject account mutations without a matching Origin.
- [x] Ten backend tests pass against local PostgreSQL/Redis; frontend lint/typecheck and production build pass.
- [ ] Live Google login and browser-based maintainer acceptance test.

See [staff dashboard guide](staff-dashboard.md) for everyday use and current limitations.
