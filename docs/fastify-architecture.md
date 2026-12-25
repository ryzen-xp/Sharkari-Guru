# Fastify backend decision

Date: 25 December 2026. This decision supersedes the Payload-specific implementation choices in the original backend plan following the owner's request to use Express or Fastify.

## Selected structure

- Root: existing Next.js frontend, including the staff and owner admin UI.
- `api/`: TypeScript Fastify service; owns content, authorization, PostgreSQL access, sessions and publication workflows.
- PostgreSQL: authoritative records and transaction/outbox storage. Select one migration owner during database implementation; Payload migrations and collections are no longer applicable.
- Redis: shared API quotas and initial outbox generation tracking; full public cache invalidation remains pending.
- Worker: future independent TypeScript workspace for imports, schedules and outbox processing.

Use Fastify route schemas for boundary validation and response serialization. Build simple explicit service functions for transactional publication and shared authorization. Admin screens call protected endpoints; frontend route guards are never sufficient authorization.

## Authentication decision

Better Auth provides Google sign-in and PostgreSQL sessions for readers and staff. Staff privileges are separate database records checked on every protected request, requiring verified identity, active membership and scoped grants. Public sign-in never grants staff access. Application MFA is disabled by explicit owner decision for now; older MFA requirements in the original plan are deferred. Initial ownership is assigned only by the operator CLI to an existing verified account. Owner-managed staff assignment currently requires an existing verified Google account; invitation delivery remains pending.

Prefer a same-origin deployment reverse proxy routing `/api` to Fastify, with distinct versioned endpoints and no wildcard credentialed CORS. Configure exact trusted proxy addresses only when the deployment network is known. Do not turn on blanket proxy trust to make rate limiting work.

## Current security controls

Fastify, Helmet, strict TypeScript, 16 KiB request body cap, 8 KiB HTTP header cap, connection/request timeouts, server-generated request IDs, no-store responses, sanitized API errors and loopback default binding. Tests use Fastify injection and include forwarded-header spoofing and malformed/oversized payloads.

The configured server uses Redis-backed quotas. Test instances can use process-local limits. Deployment-specific edge protections remain pending. Health probes share the limit for now; isolate internal probes and apply deployment-specific health quotas before production. Internal error observability with redaction remains pending; error responses deliberately omit exception details.

## Next implementation order

1. PostgreSQL schema/migrations and isolated integration tests.
2. Maintained authentication integration, Google sign-in acceptance testing and revocation administration.
3. Permission catalog, scoped grants, manager delegation ceilings, protected Super Admin and audit transactions.
4. Content CRUD, immutable revisions, review/publish/schedule flows and admin screens.
5. Redis invalidation, worker, uploads and approved-source imports.

The original plan's security, data-model, editorial, backup and acceptance requirements remain mandatory. Replace references to Payload collection/field access with Fastify service/object/field authorization. Replace generated CMS APIs with explicitly registered routes. There is no current need to upgrade Next.js to satisfy Payload peer dependencies.
