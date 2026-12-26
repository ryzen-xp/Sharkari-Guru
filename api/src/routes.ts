import { registerIntegrationRoutes } from './integration-routes.ts';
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
      reply.code(response.status);
      response.headers.forEach((value,key) => { if (key !== 'set-cookie') reply.header(key,value); });
      const cookies = response.headers.getSetCookie();
      if (cookies.length) reply.header('set-cookie',cookies);
      return reply.send(await response.text());
    },
  });
  await registerAccountRoutes(app,pool,auth,origin);
  await registerStaffRoutes(app,pool,auth,origin);
  await registerIntegrationRoutes(app,pool,auth);
  app.get('/api/v1/me', async (request,reply) => {
    const session = await auth.api.getSession({headers:fromNodeHeaders(request.headers)});
    if (!session) return reply.code(401).send({error:'unauthenticated'});
    return { id:session.user.id, name:session.user.name, email:session.user.email, image:session.user.image ?? null };
  });

  app.get('/api/v1/me/staff-status', async (request, reply) => {
    const session = await auth.api.getSession({headers:fromNodeHeaders(request.headers)});
    if (!session) return reply.code(401).send({error:'unauthenticated'});
    const {rows:[staff]} = await pool.query('SELECT is_owner,active FROM staff WHERE user_id=$1',[session.user.id]);
    return {
      isStaff: !!staff,
      isOwner: staff?.is_owner ?? false,
      active: staff?.active ?? false,

    };
  });
  app.get('/api/v1/notices', {
    schema:{querystring:{type:'object',additionalProperties:false,properties:{
      category:{type:'string',maxLength:40},slug:{type:'string',maxLength:180},offset:{type:'integer',minimum:0,default:0},limit:{type:'integer',minimum:1,maximum:100,default:20},
    }}},
  }, async request => {
    const query = request.query as {category?:string;slug?:string;limit:number;offset:number};
    const {rows} = await pool.query(`SELECT n.id,n.category,n.slug,n.updated_at,n.published_at,n.created_at,r.content
      FROM notices n JOIN revisions r ON r.id=n.published_revision
      WHERE NOT n.archived AND ($1::text IS NULL OR n.category=$1) AND ($4::text IS NULL OR n.slug=$4)
      ORDER BY n.published_at DESC,n.created_at DESC,n.id LIMIT $2 OFFSET $3`,[query.category??null,query.limit,query.offset,query.slug??null]);
    return {items:rows};
  });
  app.get('/api/v1/notices/:id', {
    schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',format:'uuid'}}}},
  }, async (request,reply) => {
    const {id}=request.params as {id:string};
    const {rows:[notice]}=await pool.query(`SELECT n.id,n.category,n.slug,n.updated_at,n.published_at,n.created_at,r.content
      FROM notices n JOIN revisions r ON r.id=n.published_revision
      WHERE n.id=$1 AND NOT n.archived`,[id]);
    if (!notice) return reply.code(404).send({error:'not_found'});
    return notice;
  });
}
