# Fastify backend decision

Date: 25 December 2026. This decision supersedes the Payload-specific implementation choices in the original backend plan following the owner's request to use Express or Fastify.

## Selected structure

- Root: existing Next.js frontend, including the future admin UI.
- `api/`: TypeScript Fastify service; owns content, authorization, PostgreSQL access, sessions and publication workflows.
- PostgreSQL: authoritative records and transaction/outbox storage. Select one migration owner during database implementation; Payload migrations and collections are no longer applicable.
- Redis: planned shared quotas, cache and invalidation; not installed yet.
- Worker: future independent TypeScript workspace for imports, schedules and outbox processing.

Use Fastify route schemas for boundary validation and response serialization. Build simple explicit service functions for transactional publication and shared authorization. Admin screens call protected endpoints; frontend route guards are never sufficient authorization.

## Authentication decision

Google reader sign-in and staff authentication remain required. Select a maintained authentication integration compatible with Fastify and PostgreSQL before implementation. Do not implement OAuth or password hashing manually. The original split between Auth.js public sessions and Payload staff sessions is superseded. The selected auth integration must have one authoritative session implementation, separate reader/staff privilege checks, staff invitations/MFA, revocation, verified provider identity, and CSRF controls. No authentication routes are implemented by this change.

Prefer a same-origin deployment reverse proxy routing `/api` to Fastify, with distinct versioned endpoints and no wildcard credentialed CORS. Configure exact trusted proxy addresses only when the deployment network is known. Do not turn on blanket proxy trust to make rate limiting work.

## Current security controls

Fastify, Helmet, strict TypeScript, 16 KiB request body cap, 8 KiB HTTP header cap, connection/request timeouts, server-generated request IDs, no-store responses, sanitized API errors and loopback default binding. Tests use Fastify injection and include forwarded-header spoofing and malformed/oversized payloads.

The current 100 requests/minute/address limiter is process-local. Redis-backed limits and edge protections are required before multiple replicas or sensitive login endpoints. Health probes share the limit for now; isolate internal probes and apply deployment-specific health quotas before production. Internal error observability with redaction remains pending; error responses deliberately omit exception details.

## Next implementation order

1. PostgreSQL schema/migrations and isolated integration tests.
2. Maintained authentication integration, Google sign-in, staff MFA and revocation.
3. Permission catalog, scoped grants, manager delegation ceilings, protected Super Admin and audit transactions.
4. Content CRUD, immutable revisions, review/publish/schedule flows and admin screens.
5. Redis invalidation, worker, uploads and approved-source imports.

The original plan's security, data-model, editorial, backup and acceptance requirements remain mandatory. Replace references to Payload collection/field access with Fastify service/object/field authorization. Replace generated CMS APIs with explicitly registered routes. There is no current need to upgrade Next.js to satisfy Payload peer dependencies.
