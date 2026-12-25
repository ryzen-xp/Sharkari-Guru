> **Current implementation override (25 December 2026):** Fastify + Better Auth replace the original Payload/Auth.js design. At the owner’s request, application two-factor authentication is disabled for now; historical MFA requirements below are deferred, not implemented. Verified Google sign-in, active staff status, scoped server permissions and exact-origin mutation checks remain required. Use [implementation status](implementation-status.md), [Fastify decision](fastify-architecture.md) and [staff guide](staff-dashboard.md) for current behavior.

# Sharkari Guru: production backend implementation plan

Architecture update: [Fastify decision](fastify-architecture.md) supersedes all Payload-specific choices, routes, authentication ownership, migration ownership and compatibility gates below. The security and editorial requirements remain applicable.

Status: proposed architecture and implementation specification; no backend is implemented by this document.
Prepared: 24 December 2026. Recheck dependency support, provider terms, and deployment limits when implementation begins.

## 1. Goals and boundaries

Build a TypeScript backend with PostgreSQL, a CMS for nontechnical maintainers, controlled Google sign-in, caching, secure custom roles, and daily content workflows. Preserve the current public design and existing notice URLs. Do not restore the removed exam calendar.

A maintainer must be able to create, translate, preview, review, publish, schedule, correct, archive, and restore notices without editing code or pushing Git commits. Published changes must reach relevant homepage columns, hero cards, banner, search, listings, detail pages, and sitemap together.

Content administration does not grant infrastructure administration. Changing code, dependencies, database schemas, secrets, billing, or deployment requires an authorized technical operator. The CMS manages configured content and layout options, not arbitrary executable code.

No architecture guarantees that nobody can hack a site. Release requires measurable controls, authorization tests, recovery exercises, and ongoing patching; never market this plan as an absolute security guarantee.

### Existing project facts

- Next.js 16.3.2, React 19, TypeScript, Tailwind CSS, pnpm.
- `data/posts.ts`: local notices; `data/yojana.ts`: scheme guides.
- `data/home-updates.json` and `data/official-resources.json`: manually maintained links and resources.
- `lib/session.ts`: demo sign-in stored in localStorage, not production authentication.
- `lib/api.ts`: explicitly dummy integration layer.
- Saved items, likes, and preferences currently have browser-local behavior.
- No production database, secure admin panel, automatic importer, or worker exists.
- The old Python refresh script and calendar UI were removed intentionally.

## 2. Architecture decisions

| Concern | Selected approach | Reason |
|---|---|---|
| Backend language | TypeScript with strict checking | Shared types with the existing site |
| Web application | Existing Next.js App Router on supported Node.js LTS | Preserve the site and use server-side rendering and endpoints |
| Content backend | Payload CMS with its PostgreSQL adapter | Forms, admin UI, content versions, drafts, media, APIs |
| Database | Managed PostgreSQL; Supabase Postgres is a suitable host | Transactions, relations, indexing, backups |
| Public Google login | Auth.js Google provider with database sessions | Established OAuth integration; server-side session revocation |
| Staff login | Payload staff authentication plus required application MFA | Isolated CMS access; public signup cannot become staff |
| Cache and quotas | Managed Redis with TLS plus explicit Next.js public caching | Shared rate limits and disposable public data cache |
| Durable tasks | PostgreSQL outbox/job tables and a separate TypeScript worker | Transactional publication and recoverable retries |
| Uploads | Private/quarantine and public S3-compatible object storage | Persistence across deployments; controlled uploads |
| Validation | Zod at custom HTTP/service boundaries plus CMS field validation | Validate untrusted values and business invariants |
| Search | PostgreSQL search initially | Avoid an additional search service before it is needed |
| Deployment | Node.js web process, separate worker, managed DB/Redis/storage | Jobs survive web-request lifetime and scale independently |

Do not install both Prisma and Payload migrations to manage the same tables. Payload owns content schema and generated migrations. Put Auth.js adapter tables and operational tables in explicitly separated schemas and one reviewed, versioned migration pipeline. Select an actively maintained Auth.js PostgreSQL adapter and confirm schema mapping, pooling, and transaction behavior in a compatibility spike.

Auth.js handles public users only. Payload handles staff only. Do not build a custom bridge that treats public Auth.js sessions as CMS staff sessions. This choice avoids accidentally creating two authorities for the same admin identity. Google login for staff is a possible later SSO integration, not a shortcut around MFA or staff invitations.

### Compatibility gate

The currently installed Next.js version must not be assumed compatible with the latest Payload. At planning time Payload's installation guide lists supported Next.js ranges that exclude this project's 16.3.2. Before implementation:

1. Read the installed Next.js documentation in `node_modules/next/dist/docs/` as required by `AGENTS.md`.
2. Verify current Payload/React/Node/Next.js and auth adapter compatibility from release documentation.
3. Select and pin a mutually supported, patched set; upgrade the app on a branch if necessary.
4. Prove login, admin rendering, PostgreSQL migrations, public routing, cache invalidation, and production builds in a small integration spike.
5. Record exact versions and commit the pnpm lockfile. Do not mix incompatible prereleases to bypass peer checks.

### System flow

```mermaid
flowchart LR
  Reader[Reader] --> CDN[Public CDN]
  CDN --> Web[Next.js public site]
  Reader --> Auth[Google / Auth.js]
  Auth --> Accounts[(Public identities and sessions)]
  Editor[Invited staff + MFA] --> CMS[Payload admin / protected services]
  CMS --> DB[(PostgreSQL)]
  Web --> Read[Published-content service]
  Read --> Cache[(Redis public cache)]
  Read --> DB
  CMS --> Storage[Quarantine / object storage]
  DB --> Outbox[Transactional outbox]
  Outbox --> Worker[TypeScript worker]
  Worker --> Sources[Approved external sources]
  Worker --> DB
  Worker --> Invalidate[Cache/CDN invalidation]
  Worker --> Storage
```

PostgreSQL is authoritative. Redis is disposable. Neither CDN nor cache may turn unpublished or unauthorized data into public data.

## 3. Code layout and ownership

Proposed structure, adapted to the verified versions:

```text
app/
  (site)/                 existing public routes and layout
  (cms)/admin/            Payload admin routes and CMS layout
  (cms)/api/cms/          Payload HTTP routes, isolated from app auth
  api/auth/[...nextauth]/ public Google authentication
  api/v1/                narrow public/account/custom staff endpoints
src/
  payload.config.ts
  collections/           staff, roles, notices, media, sources, pages
  globals/               homepage, navigation, site settings
  server/
    auth/                public sessions, staff sessions, MFA enforcement
    authorization/       shared permission evaluator and scope filters
    content/             publication, search, DTOs, previews
    imports/             source adapters, extraction, deduplication
    jobs/                outbox, claims, retries, schedules
    cache/               keys, invalidation, shared quotas
    security/            validation, URL policies, sanitization, audit
  worker/                long-running TypeScript entrypoint
  migrations/            reviewed deployment migrations
scripts/                 TypeScript migration/import/bootstrap commands
```

Use route groups to separate public and CMS layouts without changing existing public URLs. Configure distinct route prefixes so Payload APIs and Auth.js callbacks cannot collide. Keep database clients and secrets server-only. Never import a server module into a client component.

Services enforce invariants for every invocation, not just HTTP calls. Generated CMS APIs, custom routes, hooks, jobs, Local API, uploads, and bulk actions must use the same policies. Disable GraphQL and unused public CMS endpoints unless actually needed and tested.

## 4. Identity and Google sign-in

### Public readers

Anonymous visitors can read published content. Google login unlocks cross-device saved items, preferences, and optional notification subscriptions. Do not require login just to browse.

1. Register separate production and staging Google OAuth applications/configurations with exact HTTPS callback URLs.
2. Request only `openid email profile`. Do not request Gmail, Drive, contacts, or offline access for site login.
3. Let the supported auth library perform the authorization-code flow and state/PKCE/OIDC checks appropriate to the provider. Verify configuration includes expected issuer, audience, token expiry, and applicable nonce checks.
4. Identify an account by provider plus Google subject (`sub`). Email is a profile/contact attribute, not the permanent identity key.
5. Require the appropriate verified-email claim before using email for invitations or sensitive workflows. Do not silently link an existing account merely because an untrusted email matches.
6. Create a public user with zero staff privileges. Never accept a role, permission, account ID, or staff flag from the callback query or browser form.
7. Store sessions in PostgreSQL through the maintained adapter. Keep auth tokens out of localStorage and JavaScript-readable cookies.
8. Use Secure, HttpOnly cookies, suitable SameSite policy, exact domain/path scopes, HTTPS, and library-supported CSRF protections. Configure trusted proxy/host handling rather than trusting arbitrary forwarded headers.
9. Restrict post-login return destinations to same-origin relative URLs to prevent open redirects.
10. Implement logout, revoke-all-sessions, disabled-account checks, and account deletion. Do not store Google access/refresh tokens unless a documented feature requires them; remove or encrypt unavoidable provider tokens.

Initial public session policy: seven-day absolute lifetime with controlled rotation; reauthentication for account deletion/linking. These are product defaults, not library defaults—verify enforcement in integration tests.

### Staff identity and sessions

- Dedicated invitation-only `staff` authentication collection. Disable public staff signup and production first-user creation after bootstrap.
- Staff use Payload's supported password handling; no custom password hashing or cryptography. Implement MFA using a maintained TOTP/WebAuthn solution and verify integration with the chosen Payload version.
- MFA enrollment and recovery are mandatory before any admin data access. A successful password check alone yields only an enrollment/challenge session with no CMS permissions.
- Access functions and custom routes enforce an MFA-verified session server-side. A hidden login screen or reverse-proxy page alone is insufficient.
- Persist MFA verification per session, not per user. Never accept an `mfaVerified` value from a browser payload. Recovery codes use supported secure storage; recovery revokes other sessions and is audited.
- Staff policy: 30-minute inactivity and eight-hour absolute expiry; recent MFA challenge within five minutes for role changes, staff suspension, exports, and permanent deletion. Use server-side activity records; configure built-in token expiry and renewal accordingly.
- On suspension, password recovery, MFA reset, or role reassignment, increment `authzVersion`, revoke sessions, and deny immediately. Every protected request checks authoritative staff status, session validity, and current permissions.
- Staff can revoke sessions; Super Admin can suspend another staff identity. Recovery must not depend on the account being recovered.

### Bootstrap and recovery

Create the first Super Admin through a one-time server-side command using a deployment secret and explicit owner identity. No default password, public setup route, or default admin account. Confirm ownership through an expiring invitation and MFA enrollment. Consume the bootstrap token atomically, remove the bootstrap secret, and disable the command in normal runtime.

Maintain at least one active Super Admin. Prevent disabling/demoting/removing the last one inside a transaction with appropriate row locking. A restricted, documented break-glass operator process recovers access using infrastructure access, a second approver where available, expiring credentials, and full audit records. Never add a secret URL bypass.

## 5. Roles, abilities, and protected delegation

Super Admin is the owner. Manager is a configurable operations role below the owner. Roles have friendly names and predefined permission keys; managers can create any number of business roles subject to pagination, quotas, and abuse limits. They cannot invent executable policies or new backend abilities without a code release.

### Suggested initial roles

| Role | Default abilities | Deliberate limits |
|---|---|---|
| Super Admin | Full application governance, assign managers, configure delegation ceilings, review audits | No UI for raw secrets or SQL; protected last-owner rule |
| Manager | Invite/suspend non-owner staff, manage custom roles within ceiling, oversee content, approve/publish | Cannot grant Super Admin, expand own ceiling, alter owner, or change security infrastructure |
| Content Manager | Edit/review/publish all authorized categories, schedule, organize hero/banner, archive | Cannot assign roles or change authentication settings |
| Editor / Reviewer | Edit scoped content, request corrections, approve a revision | No role management; publishing needs separate permission |
| Writer | Create drafts, edit own scoped drafts, upload permitted media, submit for review | Cannot approve/publish own work or modify a live revision |
| Translator | Read assigned drafts and change assigned locale fields | Cannot change fees, dates, URLs, roles, or publish |
| Source Operator | Run approved imports, inspect errors, prepare candidate drafts | Cannot approve sources or publish automatically |
| Auditor | View redacted audit and publication history | Cannot modify content or export private user information |
| Reader | Manage own saves/preferences and public profile | No admin access |

These are seeded defaults. A custom "Jobs Writer" can be limited to Jobs and own drafts; "Yojana Publisher" can publish approved Yojana revisions. Make these restrictions visible in the role editor.

### Permission catalog

- Content: `content.readDraft`, `content.create`, `content.editOwn`, `content.editAny`, `content.editTranslation`, `content.submit`, `content.review`, `content.publish`, `content.schedule`, `content.unpublish`, `content.archive`, `content.restore`, `content.purge`.
- Layout: `homepage.manage`, `pages.manage`, `navigation.manage`.
- Media: `media.upload`, `media.review`, `media.delete`.
- Sources: `sources.read`, `sources.manage`, `imports.run`, `imports.review`, `imports.configureAutoPublish`.
- Staff: `staff.invite`, `staff.assignRoles`, `staff.suspend`, `roles.create`, `roles.update`, `roles.delete`.
- Governance: `audit.read`, `audit.exportRedacted`, `settings.content`, `settings.security`, `users.support`, `users.exportPII`.
- Protected owner operations: manager/owner promotion, delegation-ceiling changes, recovery controls. These are not ordinary grantable role keys.

Each grant has resource scope: allowed categories, ownership (`own`, `assigned`, `any`), locales, and optionally assignment IDs. Scopes and abilities are evaluated together on the target object; a title-only translator grant must not imply date editing.

### Policy algorithm

1. Resolve identity from a validated session; deny if disabled, expired, or MFA incomplete for staff.
2. Read current role assignments and policy version from trusted storage.
3. Expand explicit grants from active roles. No role inheritance initially. Deny by default.
4. Check action, object category, owner/assignee, locale, field set, and workflow state.
5. Apply protected constraints even if a general grant exists: no self-approval, last-owner protection, no self-promotion, immutable publication revision, recent step-up where required.
6. Apply the policy to query filters before fetching records, and repeat target checks during mutations inside the transaction.
7. Return only allowed fields. Audit significant allow/deny decisions without exposing secrets.

Multiple roles combine grants; protected constraints always win. Do not add explicit deny rules or nested roles until their precedence is designed and tested.

### No privilege escalation through custom roles

- Super Admin assigns a manager a separate delegation ceiling: permissions and scopes they may give others.
- A manager's own effective permissions and delegation ceiling are distinct. Creating a role never adds it to the creator.
- Proposed grants must be a subset of the manager's current delegated permissions AND scopes. Wildcard or unrestricted scope is forbidden unless explicitly delegated.
- The ceiling check applies when creating/editing a role, assigning it, cloning it, importing it, or modifying a role used by existing staff.
- Managers cannot edit their own assignments, assign roles to a protected superior, or indirectly expand a role they already hold. Super Admin performs those changes.
- Protected system roles cannot be renamed into or overwritten by a custom role; use immutable IDs and an `isSystem` flag.
- Category renaming or newly introduced categories must not silently enlarge an existing role's scope.
- Role changes and session/policy version increments commit atomically. Authorization never relies on stale browser state or cached role claims alone.
- Concurrent role changes use locks or optimistic version checks. Show who will gain/lose abilities before saving.

Payload collection access and field access must implement these rules explicitly. Its Local API can bypass access checks: require `overrideAccess: false` with an authenticated request context in ordinary services. Narrow privileged worker operations must be explicit, reviewed, audited, and never exposed to browser input.

## 6. Data model and database design

This is a logical model. Generate and review the actual Payload schema/migrations; do not handwrite competing tables that duplicate its versions or relationships.

| Entity | Important fields and constraints |
|---|---|
| Public users | UUID, display name, email, status, created/updated/deleted times; no staff role fields |
| Provider accounts | User FK, provider, provider subject; unique `(provider, subject)` |
| Public sessions | Adapter-required token fields, user FK, expires; token never returned in public DTOs |
| Staff | CMS identity, status, authzVersion, protected owner marker, MFA metadata |
| Staff sessions/challenges | Session reference, staff FK, MFA verification, expiry, revocation; short-lived challenges |
| Invitations | Normalized invited address, role IDs, scope snapshot, token digest, expiry, acceptedAt; single use |
| Roles | UUID, unique normalized name, isSystem, revision, creator, timestamp |
| Role grants | Role FK, permission key, category/ownership/locale scope; reject unknown keys |
| Staff role assignments | Staff FK, role FK, optional bounded scope, assignedBy; unique assignment |
| Delegation ceilings | Manager FK, allowed permission/scope grants, version, owner approval |
| Notices | Stable UUID, legacy ID, category, canonical slug, organization, exam body, state, qualification, visibility, draft/published revision pointers |
| Notice revisions | Immutable content snapshot on submission/review/publication, revision number, source references, author, timestamps |
| Localized content | English/Hindi title, summary, eligibility, steps, FAQs; per-revision structured fields |
| Structured notice details | Vacancies, fees by group, age conditions, date events, typed links, documents, selection process |
| Source records | Notice/revision FK, URL, source type, official verification, retrievedAt, source publication time, reviewer |
| Workflow records | Revision FK, action, actor, decision/reason, expected version, schedule UTC instant |
| Media | Storage key, MIME, size, checksum, scan state, visibility, uploader, revision references |
| Homepage configuration | Ordered featured notice IDs, banner IDs, pinned categories, locale labels, reviewed version |
| Pages/settings | Typed allowlisted About/Contact/Disclaimer/footer fields and SEO; no raw scripts |
| Saved notices | Public user FK + notice FK unique pair, createdAt |
| Likes | Public user FK + notice FK unique pair; counts derived, quotas enforced |
| Notification preferences | User FK, explicit channel/topic consent, verified destination, unsubscribe state |
| Sources/adapters | Exact approved host/path policy, parser version, interval, publication policy, reviewer |
| Import candidates/runs | Source FK, external identity, fetched snapshot key, extracted fields, validation errors, outcome |
| Jobs/outbox | Event ID, type, minimal payload, resource revision, runAt, attempts, claim lease, completion/dead-letter status |
| Audit events | Actor/session correlation, action, resource/version, redacted diff, outcome, timestamp |
| Redirects | Old path unique, target canonical path, status; no chains/loops/external redirects |

### Integrity, indexes, and concurrency

- Use UTC `timestamptz` for instants; SQL `date` for date-only notice events. Display dates in IST. Do not convert a date-only deadline into an invented closing time.
- A precise deadline stores timezone and timestamp when provided by the source; unknown time remains unknown.
- Validate start <= last where both are known; positive/nonnegative values where appropriate; nullable unknowns remain null, never zero placeholders.
- Unique `(category, slug)` for active canonical URLs, retaining redirect records when a slug changes. Slugs never authorize access.
- Index published listing queries by visibility/category/publication timestamp/id; event dates; assignment/scope lookups; session expiry; scheduled jobs; source external IDs.
- Use stable ordering and bounded cursor pagination. Public pages default to 20 records, maximum 100; imports and exports stream bounded batches.
- Add unique `(sourceId, externalId)` and normalized canonical URL safeguards. Treat a source update as a candidate revision, not another duplicate notice.
- Use optimistic revision checks; stale edits return conflict with a diff, never overwrite silently.
- Publish revision pointer, approval record, audit event, and outbox event in one database transaction.
- Use parameterized queries. Application DB identity cannot create users/databases or run migrations. A separate CI migration identity has time-limited deployment access.
- Keep pooled and direct database connection settings separate where required by the host/migration tools. Bound pool sizes across all app and worker instances.
- Separate public auth, content, and operational schemas and explicitly grant required access. Public browsers never receive database/service credentials.
- Supabase is used as managed Postgres in this design; do not accidentally expose CMS tables through its Data API. Disable unused APIs or revoke access. RLS does not replace CMS authorization, and privileged DB connections may bypass it.

## 7. CMS screens for maintainers

### Dashboard

Show drafts needing work, review queue, scheduled publications, recent corrections, approaching deadlines, failed imports, pending media scans, and recent activity. Show actions according to effective permissions. Counts use the same scoped queries as lists.

### Notice editor

Tabs: Summary; Eligibility; Fees/Age; Dates; Links/Documents; English/Hindi; Source Verification; Preview; History.

Required before publication: appropriate category, meaningful title, unique slug, source URL, required category-specific fields, reviewed links, approved clean media, reviewer decision on the exact revision. A yojana uses benefits, beneficiaries, documents, and application steps; it must not be forced to invent vacancies or closing dates.

Plain labels, field examples, date pickers, dropdowns, save indicators, and friendly validation. Retain drafts on failure. Preview mobile and desktop using existing templates. Mark missing translation visibly and implement an agreed English fallback rather than publishing empty text.

### Workflow and approvals

```text
Draft -> Submitted -> Changes requested -> Draft
                  -> Approved -> Scheduled -> Published
                              -> Published
Published -> new Draft revision -> review -> replacement Published revision
Published -> Unpublished / Archived -> restored through authorized review
```

Public readers see only the committed published revision. Writers can prepare corrections while the live page remains unchanged. Approval identifies an immutable revision. Editing approved content invalidates approval and schedule; the worker must never publish a different revision by accident.

Default: reviewer cannot approve their own revision. A manager with delegated publishing permission may publish an approved revision; no self-approval exception by default. Super Admin emergency publication requires explicit reason, recent MFA, and audit; do not silently bypass the workflow.

Archive preserves history and URLs. Closing an application sets application state to Closed while allowing admit-card/result changes. Unpublish removes public access and purges caches. Permanent deletion is owner-only by default, delayed, checked for references, and audited.

### Homepage and settings

Drag-and-drop hero and banner ordering selects published notice IDs, not copied text. Clicking a hero card follows its configured Jobs/Yojana column anchor; column items open the relevant notice. Validate anchors and prevent featuring unpublished/deleted content. Provide a preview and previous configuration restore.

Navigation targets are allowlisted internal routes or reviewed external HTTPS URLs. No arbitrary HTML, scripts, CSS injection, tracking pixels, SQL, or shell commands in CMS settings.

## 8. API and service contracts

Use versioned custom endpoints for intentional functionality. Payload's generated endpoints are separately protected and not substitutes for workflow checks.

| Endpoint family | Access and behavior |
|---|---|
| `GET /api/v1/notices` | Public published DTO, validated category/state/qualification/query/cursor |
| `GET /api/v1/notices/:id` | Published revision only; no source raw snapshot or private workflow fields |
| `GET /api/v1/home` | Published hero/banner/column projection |
| `GET/PUT /api/v1/me/preferences` | Authenticated owner only, private response |
| `GET/PUT/DELETE /api/v1/me/saved/:noticeId` | Authenticated owner, idempotent writes, CSRF checks |
| `/api/auth/*` | Library-owned public OAuth/session handlers |
| `/api/cms/*` | Staff session + MFA + collection/field/object permissions |
| `POST /api/v1/staff/notices/:id/submit` | Validate ownership/scope/revision |
| `POST .../approve`, `.../publish`, `.../schedule` | Exact approved revision, authorization, transaction, audit |
| `POST /api/v1/staff/imports/:sourceId/run` | Approved source only; enqueue rather than block request |
| `POST /api/v1/internal/invalidate` | Restricted machine endpoint if deployment needs HTTP invalidation |

Use consistent errors: 400 invalid input, 401 unauthenticated, 403 denied, 404 missing or intentionally concealed, 409 edit conflict, 422 invariant failure, 429 quota, 503 dependency unavailable. Return a request ID, field-level safe validation errors, and retry metadata when appropriate; never leak SQL, secrets, stack traces, or user existence.

Validate IDs, enums, strings, maximum sizes, sort options, pagination, JSON shape, and mutation fields. Reject unknown privileged fields. No user-controlled `where`, relation depth, raw SQL, owner IDs, role IDs, status, or timestamps without explicit authorization. Cross-user IDs in URLs are never proof of ownership.

Service actions accept authenticated actor context, validated DTO, and expected revision. They do not accept caller-controlled "skip authorization" flags. Use idempotency keys scoped to actor/action for publication and imports; persist results in PostgreSQL.

## 9. Cache and freshness design

### Cache policies

| Data | Policy |
|---|---|
| Public homepage and columns | Public cache; initial maximum 60 seconds, invalidate on publication/config changes |
| Published detail | Public revision-keyed cache; initial maximum five minutes, targeted invalidation |
| Search/listings | Bounded normalized-key cache, 30 seconds; limit query length/cardinality |
| Public files | Versioned immutable objects where appropriate; withdrawn files need revocation/purge strategy |
| Account, saves, roles, drafts, admin, previews | `private, no-store`; no shared CDN cache |
| Rate limits | Redis atomic counters with expiry; separate namespaces by endpoint and identity |
| Jobs and audit | PostgreSQL durable records, never Redis-only |

Keys include environment, locale, resource, normalized filters, and content/config generation. Never put personal emails/tokens in keys or mix staff projections with public projections. Include draft/published distinction but prefer never caching drafts in shared Redis at all.

Use a small cache service with stampede protection, bounded key lengths, short leases, request coalescing, and TTL jitter. Redis outage: public reads fall back to bounded DB access; privileged mutations and authentication fail closed when a required distributed security control is unavailable. Add load shedding so DB fallback does not overwhelm Postgres.

Authorization changes must take effect immediately on the next request. Read authoritative staff status/session/policy version on protected requests; do not use long-lived Redis authorization caches or client claims as the final decision.

### Invalidation and consistency

1. Commit publication and outbox event atomically.
2. Worker invalidates notice, old/new category, home, banner/hero, related listing, search, and sitemap tags/keys as applicable.
3. Generation/version checks prevent an older worker retry from replacing a newer published cache entry.
4. Notify web deployment to invalidate its framework/CDN caches; clearing Redis alone is insufficient.
5. Mark the outbox event complete only after required effects succeed; retry failed effects independently.
6. CMS displays database commit and public propagation state separately; do not claim immediate global visibility before invalidation completes.

Normal publication propagation objective: within 60 seconds. Emergency unpublish requires fast purge and a visibility/tombstone check on detail reads; configure CDN cache lifetime and edge behavior so private/withdrawn content cannot remain served beyond the documented withdrawal bound. Do not serve stale-if-error for withdrawn content. Cache failures on withdrawal trigger alerts and keep the task pending.

Implement framework caching against the installed Next.js docs. `revalidateTag` behavior differs by profile/version; stale-while-revalidate is not strict immediate removal. Prove deletion/unpublish across Redis, route cache, browser navigation, and CDN. Self-hosted replicas need shared invalidation; a process-local tag cache is not sufficient.

Preview uses signed short-lived, revision-bound links with access checks; never index or cache previews. Logout and switching accounts must clear account-scoped client caches.

## 10. Automatic imports and scheduled publishing

Start with automatic collection into drafts and human approval. Auto-publication is opt-in per approved source and notice type after measured reliability. Third-party aggregator headlines are not official verification.

### Import flow

1. Scheduler creates a source run with deduplication key and adapter version.
2. Worker claims run with lease; fetches only approved URLs with time/size limits.
3. Store bounded raw evidence in private storage with retention, source URL and retrieval time.
4. Parse into typed fields; identify missing/uncertain values and validate category rules.
5. Deduplicate using source identity and canonical URLs; compute change diff.
6. Create candidate draft or candidate revision; never overwrite live editorial corrections.
7. Maintainer reviews source, dates, translation and links; approve exact revision.
8. Publish through the same service as manual CMS publication.

No universal API covers all jobs and yojanas. Each approved feed/API/page requires its own adapter, permission/terms review, parser fixtures, failure monitoring, and change handling. Prefer official APIs/RSS. Respect source rate limits. Never infer missing fees, qualification, dates, or eligibility from a title.

If extraction uses an AI service, treat output as untrusted draft data with source evidence; it cannot call publishing tools, change roles, or follow instructions embedded in source HTML/PDF. Do not send personal account data to extraction providers.

### Scheduling and worker operation

- Store instants in UTC and display schedule in IST with explicit timezone confirmation.
- Jobs identify exact revision and expected state; worker rechecks approval and current publication authorization policy at execution.
- Suspending the scheduling user or removing permission cancels/holds pending schedules until another authorized publisher reapproves them.
- Claim jobs using bounded `FOR UPDATE SKIP LOCKED` transactions and lease expiry. Avoid holding DB transactions open during network fetches.
- Tasks are at-least-once; unique keys and transactional checks make repeats harmless.
- Exponential backoff with jitter, bounded attempts, dead-letter state, operator retry, and alerts.
- Importer failures retain last verified public content, show delayed/stale import status internally, and never replace content with an empty parse.
- No timers inside web requests. Worker and scheduler require independently monitored deployment processes.
- Initially no email/WhatsApp sends until channel consent, verification, delivery provider, unsubscribe, retries, and deduplication are implemented.

## 11. Security requirements and threat handling

### Baseline threat model

Protect published content integrity, staff privileges, public-user privacy, Google identities, database credentials, object storage, source importer network access, and publication availability. Consider malicious anonymous users, compromised reader accounts, compromised staff, malicious uploads/source content, provider outages, and accidental editor actions.

### Controls

| Risk | Required handling |
|---|---|
| Broken object/field authorization | Shared deny-by-default evaluator; object scope and allowed fields at service, collection and custom API boundaries |
| Privilege escalation | Protected owner, delegation ceilings, no self-assignment, transactional role changes and immediate revocation |
| Session theft | HTTPS, HttpOnly cookies, limited lifetime, revocation, staff MFA, step-up; no localStorage auth |
| CSRF | Library protections plus origin checks and CSRF tokens for cookie-authenticated custom mutations; no GET mutations |
| XSS | Structured content, React escaping, maintained rich-text sanitization, safe link protocols; no arbitrary scripts/HTML |
| SQL injection | Parameterized adapter queries; never interpolate input into SQL |
| Malicious media | Quarantine, MIME/magic-byte validation, size limits, malware scan, safe serving and authorization |
| Importer SSRF | Exact host/path allowlists, DNS/IP/redirect enforcement, restricted worker egress, block private and metadata addresses |
| Account/data enumeration | Bound queries, generic auth errors, scoped lookups, aggregate public DTOs |
| Abuse/cost spikes | CDN/WAF protections, body/time limits, pagination, shared quotas, worker concurrency budgets |
| Secret exposure | Secret manager, server-only credentials, redacted logs, rotation and CI secret checks |
| Supply-chain risk | Lockfile, reproducible installs, dependency checks, timely patches, pinned deployment artifacts |

### Browser and HTTP hardening

- Set CSP tailored to actual scripts/fonts/images with nonces/hashes where required by Next.js; test production and Google redirects. Roll out report-only before enforcing.
- `frame-ancestors`, HSTS after HTTPS validation, `X-Content-Type-Options: nosniff`, suitable referrer and permissions policies.
- CORS permits exact required origins; never reflect arbitrary origins with credentials. Admin and account responses are no-store.
- Backend endpoints cap body sizes, query depth, relation expansion, execution time and response size. Protect generated CMS bulk/export operations too.
- Preview and admin pages have `noindex`; robots is not an access control mechanism.

### Upload specifics

Allow PDF/JPEG/PNG/WebP initially; reject executable content, HTML, SVG and archives. Initial caps: 10 MB PDF, 5 MB image, with bounded decompression/pixel dimensions. Generate storage names server-side. Verify upload ownership and final object metadata before attaching.

Unscanned files never become public. Serving PDF as attachment from a separate media origin reduces active-content exposure. Never expose quarantine URLs to readers. Signed upload/download URLs are short-lived, scoped and permission checked. Record media references before deletion and block deletion of live attachments unless replaced. Back up files separately from database rows.

### Importer network specifics

Do not offer an arbitrary URL fetch feature. Block loopback, private, link-local, multicast, IPv6 local ranges and cloud metadata endpoints after DNS resolution; reject unsafe redirects and revalidate every hop. Protect against DNS rebinding with egress controls and a connection strategy that preserves hostname/TLS verification. Limit redirects, bytes, time, concurrent fetches, decompression, and PDF extraction resources. An allowlisted domain alone is insufficient if it redirects internally.

### Initial abuse limits (tune with monitoring)

- Public search: 30 requests/minute/IP, bounded query length and pagination.
- OAuth initiation: 10/minute/IP; staff failures: progressive backoff and account/IP risk controls without permanent victim lockouts.
- Account mutations: 30/minute/user; uploads: 10/hour/staff with storage budgets.
- Imports: single active run/source and bounded global concurrency.
- Staff sensitive mutations: low per-session quota and recent MFA.

Do not treat IP as unique identity; account for shared networks and trusted proxy configuration. Use Redis atomic operations; expose retry guidance and alert on sustained abuse.

### Audit and incident response

Audit invitations, sign-in/recovery/security events, role changes, review/publication, imports, exports, deletion and settings updates. Include actor, resource/revision, action, outcome, UTC time, request ID and redacted diff. Never log cookies, passwords, tokens, recovery codes, or full sensitive payloads.

App roles cannot edit/delete audit events. Store an external append-only copy with restricted access/retention; a database-only log is not tamper-proof against a DB administrator. Alert on owner changes, repeated denials, recovery use, mass edits, import anomalies and missing worker heartbeat.

Incident runbook: disable affected accounts, revoke sessions/tokens, stop imports/publishing if needed, rotate affected secrets, preserve evidence, identify altered revisions, restore verified versions, purge caches, notify affected parties as applicable, and record follow-up fixes. Test recovery access before launch.

## 12. Privacy and retention

Collect only necessary Google profile fields and explicit notification destinations. Do not request Aadhaar, identity documents, exam credentials or applicant data for browsing this informational site.

Document what data is stored, providers used, contact/support paths, export/deletion workflow, consent records and retention. Suggested initial retention for product/legal review: import raw evidence 30 days, failed-job payloads 30 days, security audit 180 days, inactive public accounts per published policy. Redact/anonymize deleted users while preserving necessary nonpersonal publication attribution. Ensure restored backups do not silently reactivate deleted accounts; replay deletion records after restore. Infrastructure backups expire according to documented provider retention, rather than promising immediate erasure from all copies.

## 13. Deployment, secrets, and operations

Development, staging, and production have separate databases, buckets, Redis namespaces/credentials and Google OAuth configuration. Staging uses sanitized fixture data and restricted access.

Suggested deployment: public Next.js web service plus persistent TypeScript worker, managed PostgreSQL with recovery features, managed Redis, object storage, CDN and monitoring. A serverless web host is possible, but background processing must have a compatible external worker; never assume a web function can run indefinitely.

Required configuration groups (names illustrative; map to selected library versions):

```text
DATABASE_URL                  pooled application DB connection
DATABASE_MIGRATION_URL        direct deploy-only DB connection; absent from web runtime
PAYLOAD_SECRET                CMS secret
AUTH_SECRET                   public-auth secret
AUTH_GOOGLE_ID
AUTH_GOOGLE_SECRET
REDIS_URL
OBJECT_STORAGE_ENDPOINT
OBJECT_STORAGE_BUCKET_PRIVATE
OBJECT_STORAGE_BUCKET_PUBLIC
OBJECT_STORAGE_ACCESS_KEY_ID
OBJECT_STORAGE_SECRET_ACCESS_KEY
SITE_URL
CMS_ORIGIN
INVALIDATION_SECRET           only if a machine HTTP endpoint is needed
ERROR_REPORTING_DSN
```

No secrets in `NEXT_PUBLIC_*`, Git, client bundles, screenshots, or docs. Worker credentials differ from web/admin credentials and have only required source/network/storage access. Authenticated SMTP/provider settings are added only for invitations, password recovery and approved notifications.

### CI/CD

1. Reproducible dependency install from lockfile.
2. Formatting/lint, strict TypeScript, authorization and workflow tests.
3. Isolated PostgreSQL migration and rollback/forward-fix exercise; Redis/worker tests.
4. Production build and browser tests at mobile/desktop sizes.
5. Dependency and secret checks, artifact creation.
6. Staging migration/deploy and smoke tests with restricted accounts.
7. Backup/recovery readiness check before destructive migrations.
8. Production expand/contract migration, web deploy, compatible worker deploy, health checks and release observation.

Do not run destructive automatic schema synchronization in production. Database rollback is not simply rolling back app code; prefer additive migrations, retain compatibility with previous app version, and define recovery/forward-fix steps for each migration.

### Observability and recovery targets

Monitor HTTP errors/latency, DB saturation/pool wait, Redis failures, cache hit ratio, publish propagation delay, queue age, retries/dead letters, importer success, storage scan backlog and authentication anomalies. Health endpoints reveal no secrets. Distinguish liveness from dependency readiness.

Initial targets to validate against selected paid plan and traffic: database RPO <= 15 minutes and content-service RTO <= four hours. These are goals requiring PITR/backups and restore drills, not automatic provider guarantees. Back up media objects separately; a Postgres backup contains file metadata, not the uploaded files themselves. Perform quarterly restores into an isolated environment and record measured recovery time and gaps. Verify audit copy and secrets recovery as well.

## 14. Migration from this repository

1. Inventory content and identify dummy/unverified notices. Do not publish demo content as verified government updates.
2. Define explicit mappings from `Post` and yojana types into CMS fields and revisions. Preserve legacy IDs and canonical routes.
3. Build an idempotent TypeScript import command with dry-run and validation/error report. It operates through trusted services, never a public endpoint.
4. Import JSON source entries preserving source attribution and fetchedAt separately from source publication/review dates.
5. Consolidate duplicate notices and links by evidence; do not merge unrelated notices merely because titles resemble each other.
6. Import homepage configuration as references. Preserve `#updates-jobs` and `#updates-yojana` anchor behavior.
7. Replace direct file imports in homepage, listing, search, detail, events, related content and banner with published-content service calls. Handle unknown slugs, drafts, archived and withdrawn records consistently.
8. Replace `lib/session.ts` demo auth and `API_MODE` dummy behavior. Disable dummy sign-in in production completely.
9. Move authenticated saves/likes/preferences to DB. Offer an explicit one-time merge of local saved IDs after login; validate IDs, deduplicate, and never trust browser counts or user IDs.
10. Update metadata, sitemap, canonical URLs, redirects, and generated/static page strategy so newly published slugs work without rebuilding the app.
11. Parallel-check CMS-backed pages against the existing UI on staging, then switch to the DB service. Use an explicit environment mode; production must not silently fall back to dummy data on database failure.
12. Retain an import manifest and pre-migration backup for recovery. Remove unused fixtures from the production read path after acceptance.

## 15. Implementation phases and acceptance criteria

### Phase 0: compatibility and decisions

- Pin supported runtime/framework/CMS/auth versions and prove admin/Google login integration paths.
- Confirm hosting region, database and file-backup plan, provider budgets, owner identities, content reviewer and source list.
- Approve data model, role defaults, retention and publication withdrawal targets.

### Phase 1: database, CMS and identity

- Migrations on isolated Postgres; owner bootstrap; Google public login; invitation-only staff; MFA and revocation.
- Test a public user cannot read CMS data or become staff through registration/update/callback manipulation.
- Test every supported API route and server entrypoint uses the correct identity authority.

### Phase 2: roles and editorial workflows

- Role editor with delegation ceilings, scoped grants, staff assignments and audit.
- Writer/reviewer/publisher flows and immutable approved revisions.
- Verify a manager cannot assign owner, widen their own role, modify their ceiling, or mutate a protected superior.
- Verify bulk actions, field updates, translation, Local API and jobs enforce identical constraints.

### Phase 3: public content integration

- Migrate and review fixtures; connect homepage/listings/search/detail pages and SEO.
- New published content appears without Git/rebuild; drafts never leak; redirects and not-found responses work.
- Hero/banner references follow published changes and existing column anchors.

### Phase 4: caching, media and operational jobs

- Redis/CDN/framework invalidation, outbox, schedules, upload quarantine and scans.
- Confirm unpublish removes content within the declared bound even with warm caches and worker retries.
- Repeated jobs do not double-publish or duplicate notifications; expired leases recover.

### Phase 5: imports and optional notifications

- Implement first approved sources and their parser fixtures; drafts only initially.
- Detect duplicates, changed deadlines, empty parses, blocked URLs, timeouts and malformed PDFs.
- Auto-publish requires a separate per-source owner-controlled policy and audit, with pause switch.

### Phase 6: production readiness

- Browser/accessibility tests, security review, restore drill, operator training, release and monitoring.
- A nontechnical maintainer successfully creates, edits, schedules, publishes, withdraws and restores a notice using only the dashboard.
- Deliver a maintainer handbook, role guide, incident runbook and deployment/restore runbook.

## 16. Required verification matrix

| Area | Minimum meaningful tests |
|---|---|
| Google | Invalid callback state, wrong issuer/audience where applicable, expired token, replay protection, redirect allowlist, account-link collision |
| Sessions | Expiry, logout/revoke-all, suspended user, stolen/stale staff session, MFA challenge bypass, recovery |
| Authorization | Role/action/scope matrix, cross-user saves, guessed IDs, translator field boundaries, manager self-promotion and delegation escalation |
| Concurrency | Last-owner demotion race, role-change race, stale edit conflict, double publish, duplicate invitation acceptance |
| Content | Draft/private exclusion from every public API/search/sitemap/preview, exact revision approval, update invalidates schedule |
| Cache | Cross-user/locale isolation, publish refresh, unpublish purge, Redis outage, replica invalidation, old job cannot restore stale data |
| Imports | Redirect to private IP, DNS/IPv6 cases, oversized compressed response, malformed parser result, duplicate identity, expired lease |
| Media | Extension/MIME mismatch, oversized/pixel bomb, unscanned attachment, unauthorized media download, referenced-file deletion |
| Operations | DB failover, worker restart, dead-letter retry, migration compatibility, backup and media restore |
| UI | Keyboard forms, clear validation, mobile admin usability, timezone display, permission-aware buttons backed by server enforcement |

Run tests against real isolated PostgreSQL/Redis for transactions and distributed behavior. Mocking every DB call cannot verify these guarantees. Use Playwright for browser flows and the established TypeScript test runner chosen during setup. Include negative authorization tests in CI; a working happy-path form is insufficient.

## 17. Explicit limitations and release blockers

- This plan provisions no cloud services and contains no working credentials or production backend.
- CMS/native library defaults must be verified; custom roles, MFA, cache coherence and workflow guarantees require implementation and tests.
- Exact hosting costs, retention obligations and operational quotas need deployment/provider selection; do not promise unlimited roles/traffic/storage without resource limits.
- Arbitrary internet scraping and unsupervised publication are not enabled by default.
- Email/WhatsApp notifications and the existing Experts marketplace need separate provider/payment/privacy designs before activation. Do not expose dummy marketplace/auth behavior as a production feature.
- Unresolved version compatibility, staff MFA, authorization bypass, missing restore proof, draft leakage or ineffective withdrawal purge blocks production release.

## 18. Primary references

Consult current documentation and the pinned package versions before implementing APIs. Source capabilities are distinct from project-specific requirements above.

- Payload installation and supported versions: https://payloadcms.com/docs/getting-started/installation
- Payload PostgreSQL adapter and migrations: https://payloadcms.com/docs/database/postgres
- Payload admin: https://payloadcms.com/docs/admin/overview
- Payload drafts and scheduling: https://payloadcms.com/docs/versions/drafts
- Payload access control: https://payloadcms.com/docs/access-control/overview
- Payload authentication: https://payloadcms.com/docs/authentication/overview
- Auth.js Google provider: https://authjs.dev/getting-started/providers/google
- Auth.js session strategies: https://authjs.dev/concepts/session-strategies
- Google OpenID Connect: https://developers.google.com/identity/openid-connect/openid-connect
- Next.js invalidation: https://nextjs.org/docs/app/api-reference/functions/revalidateTag
- Installed Next.js guides: `node_modules/next/dist/docs/`
- OWASP authorization: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP SSRF prevention: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- Supabase database backups and storage limitations: https://supabase.com/docs/guides/platform/backups

## 19. Monorepo placement clarification

The root remains the existing Next.js frontend workspace to preserve hosting root configuration. `api/` is the backend workspace; its initial HTTP health bootstrap is temporary and must be replaced by the supported Payload transport during Phase 0/1. Planned CMS collections, staff authentication and content services move under that workspace. Public Google/Auth.js endpoints remain in the root frontend. The eventual worker receives its own workspace. The browser should use same-origin frontend endpoints for account operations; server-to-server content access and narrowly configured CMS origins are defined during integration. Do not share staff cookies across public and CMS origins or add wildcard CORS to connect them.

See [implementation status](implementation-status.md) for the distinction between completed infrastructure and pending application features.
