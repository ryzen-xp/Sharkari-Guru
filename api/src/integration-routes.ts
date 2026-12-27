import { createHash, randomBytes } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type pg from 'pg';
import type { Auth } from './auth.ts';
import { getStaff, getStaffById } from './staff.ts';
import { categories, draftSchema } from './content-schema.ts';
import { createNotice, type Content } from './content.ts';
import { HttpError, requirePermission } from './policy.ts';
import { transaction } from './db/database.ts';
import { postingGuide, draftQualityErrors } from './posting-guide.ts';

export async function registerIntegrationRoutes(app: FastifyInstance, pool: pg.Pool, auth: Auth) {
  const authenticate = async (request: FastifyRequest) => {
    const token = request.headers.authorization?.match(/^Bearer (sg_[a-f0-9]{64})$/)?.[1];
    if (!token) throw new HttpError(401, 'A valid integration token is required');
    const hash = createHash('sha256').update(token).digest('hex');
    const { rows: [integration] } = await pool.query('SELECT id,user_id,categories FROM integration_tokens WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at>now()', [hash]);
    if (!integration) throw new HttpError(401, 'Token expired or revoked');
    const actor = await getStaffById(pool, integration.user_id);
    const allowedCategories = (integration.categories as string[]).filter(category => {
      try { requirePermission(actor, 'content.create', { category, authorId: actor.id }); return true; } catch { return false; }
    });
    return { actor, allowedCategories };
  };

  app.get('/api/v1/staff/integrations', async request => {
    const actor = await getStaff(pool, auth, request);
    const { rows } = await pool.query('SELECT id,name,categories,created_at,expires_at,revoked_at FROM integration_tokens WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100', [actor.id]);
    return { items: rows };
  });
  app.post('/api/v1/staff/integrations', { schema: { body: { type: 'object', additionalProperties: false, required: ['name', 'categories'], properties: { name: { type: 'string', minLength: 1, maxLength: 80, pattern: '\\S' }, categories: { type: 'array', minItems: 1, maxItems: categories.length, uniqueItems: true, items: { type: 'string', enum: categories } } } } } }, async (request, reply) => {
    const actor = await getStaff(pool, auth, request);
    const input = request.body as { name: string; categories: string[] };
    for (const category of input.categories) {
      requirePermission(actor, 'content.create', { category, authorId: actor.id });
    }
    const token = `sg_${randomBytes(32).toString('hex')}`;
    const hash = createHash('sha256').update(token).digest('hex');
    const integration = await transaction(pool, async client => {
      const { rows: [row] } = await client.query('INSERT INTO integration_tokens(user_id,name,token_hash,categories) VALUES ($1,$2,$3,$4) RETURNING id,name,categories,expires_at', [actor.id, input.name.trim(), hash, input.categories]);
      await client.query("INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,'integration.create',$2)", [actor.id, row.id]);
      return row;
    });
    return reply.code(201).send({ ...integration, token });
  });
  app.delete('/api/v1/staff/integrations/:id', { schema: { params: { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } } } }, async (request, reply) => {
    const actor = await getStaff(pool, auth, request);
    await transaction(pool, async client => {
      const { rowCount } = await client.query('UPDATE integration_tokens SET revoked_at=now() WHERE id=$1 AND user_id=$2 AND revoked_at IS NULL', [(request.params as { id: string }).id, actor.id]);
      if (!rowCount) throw new HttpError(404, 'Active connection not found');
      await client.query("INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,'integration.revoke',$2)", [actor.id, (request.params as { id: string }).id]);
    });
    return reply.code(204).send();
  });

  app.get('/api/v1/integrations/access', async request => {
    const { allowedCategories } = await authenticate(request);
    return { categories: allowedCategories, actions: ['create_draft'], reviewRequired: true, postingGuide };
  });
  app.post('/api/v1/integrations/drafts', { bodyLimit: 128000, schema: { body: draftSchema }, config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (request, reply) => {
    const { actor, allowedCategories } = await authenticate(request);
    const input = request.body as { category: string; slug: string; content: Content };
    if (!allowedCategories.includes(input.category)) throw new HttpError(403, 'This connection cannot create posts in that category');
    const qualityErrors = draftQualityErrors({ bodyMarkdown: input.content.bodyMarkdown });
    if (qualityErrors.length) return reply.code(422).send({ error: 'Draft needs more verified detail', issues: qualityErrors });
    const notice = await createNotice(pool, actor, input);
    return reply.code(201).send({ id: notice.id, version: notice.version, state: 'draft', reviewRequired: true, editPath: `/staff/${notice.id}` });
  });
}
