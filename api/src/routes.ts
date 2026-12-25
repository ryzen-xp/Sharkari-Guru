import { registerAccountRoutes } from './account-routes.ts';
import { registerStaffRoutes } from './staff-routes.ts';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Auth } from './auth.ts';

export async function registerRoutes(app: FastifyInstance, pool: pg.Pool, auth: Auth, origin: string) {
  app.route({
    method: ['GET','POST'], url: '/api/auth/*',
    async handler(request, reply) {
      const headers = fromNodeHeaders(request.headers);
      headers.delete('content-length');
      const response = await auth.handler(new Request(new URL(request.url, origin), {
        method: request.method, headers,
        ...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
      }));
      if (response.ok && new URL(request.url,origin).pathname === '/api/auth/two-factor/verify-totp') {
        const result=await response.clone().json() as {token?:string};
        if (typeof result.token === 'string') await pool.query(`INSERT INTO staff_verifications(session_id,user_id,authz_version)
          SELECT se.id,s.user_id,s.authz_version FROM session se JOIN staff s ON s.user_id=se."userId"
          WHERE se.token=$1 AND se."expiresAt">now() AND s.active
          ON CONFLICT(session_id) DO UPDATE SET verified_at=now(),last_seen_at=now(),authz_version=EXCLUDED.authz_version`,[result.token]);
      }
      reply.code(response.status);
      response.headers.forEach((value,key) => { if (key !== 'set-cookie') reply.header(key,value); });
      const cookies = response.headers.getSetCookie();
      if (cookies.length) reply.header('set-cookie',cookies);
      return reply.send(await response.text());
    },
  });
  await registerAccountRoutes(app,pool,auth,origin);
  await registerStaffRoutes(app,pool,auth,origin);
  app.get('/api/v1/me', async (request,reply) => {
    const session = await auth.api.getSession({headers:fromNodeHeaders(request.headers)});
    if (!session) return reply.code(401).send({error:'unauthenticated'});
    return { id:session.user.id, name:session.user.name, email:session.user.email };
  });
  app.get('/api/v1/notices', {
    schema:{querystring:{type:'object',additionalProperties:false,properties:{
      category:{type:'string',maxLength:40},limit:{type:'integer',minimum:1,maximum:100,default:20},
    }}},
  }, async request => {
    const query = request.query as {category?:string;limit:number};
    const {rows} = await pool.query(`SELECT n.id,n.category,n.slug,n.updated_at,r.content
      FROM notices n JOIN revisions r ON r.id=n.published_revision
      WHERE NOT n.archived AND ($1::text IS NULL OR n.category=$1)
      ORDER BY n.updated_at DESC,n.id LIMIT $2`,[query.category??null,query.limit]);
    return {items:rows};
  });
  app.get('/api/v1/notices/:id', {
    schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',format:'uuid'}}}},
  }, async (request,reply) => {
    const {id}=request.params as {id:string};
    const {rows:[notice]}=await pool.query(`SELECT n.id,n.category,n.slug,n.updated_at,r.content
      FROM notices n JOIN revisions r ON r.id=n.published_revision
      WHERE n.id=$1 AND NOT n.archived`,[id]);
    if (!notice) return reply.code(404).send({error:'not_found'});
    return notice;
  });
}
