import { categories, contentSchema, draftSchema } from './content-schema.ts';
import { assignRoles } from './roles.ts';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Auth } from './auth.ts';
import { getStaff } from './staff.ts';
import { createNotice,transition,editNotice,deleteNotice,type Content } from './content.ts';
import { HttpError,requireDelegation,requirePermission,permissions,type Grant } from './policy.ts';
import { transaction } from './db/database.ts';

export async function registerStaffRoutes(app: FastifyInstance,pool: pg.Pool,auth: Auth,origin: string) {
  const allowedOrigins = new Set([origin]);
  app.addHook('preHandler',async(request,reply)=>{
    if (request.url.startsWith('/api/v1/staff/') && !['GET','HEAD'].includes(request.method)) {
      const reqOrigin = request.headers.origin ?? '';
      if (!allowedOrigins.has(reqOrigin)) {
        return reply.code(403).send({error:'invalid_origin'});
      }
    }
  });

  app.get('/api/v1/staff/access', async request => {
    const actor = await getStaff(pool, auth, request);
    const { rows } = await pool.query('SELECT r.name FROM roles r JOIN staff_roles sr ON sr.role_id=r.id WHERE sr.user_id=$1 ORDER BY r.name', [actor.id]);
    return {
      isOwner: actor.owner,
      roles: rows.map(row => row.name as string),
      createCategories: categories.filter(category => {
        try { requirePermission(actor, 'content.create', { category, authorId: actor.id }); return true; }
        catch { return false; }
      }),
    };
  });

  app.get('/api/v1/staff/users', async (request, reply) => {
    const actor = await getStaff(pool, auth, request);
    if (!actor.owner) return reply.code(403).send({error:'forbidden'});
    const {rows} = await pool.query(`
      SELECT s.user_id, s.active, s.is_owner,
             u.name, u.email, u.image,
             COALESCE(json_agg(r.name) FILTER (WHERE r.name IS NOT NULL), '[]') AS roles,
             COALESCE(json_agg(r.id) FILTER (WHERE r.id IS NOT NULL), '[]') AS role_ids
      FROM staff s
      JOIN "user" u ON u.id = s.user_id
      LEFT JOIN staff_roles sr ON sr.user_id = s.user_id
      LEFT JOIN roles r ON r.id = sr.role_id
      GROUP BY s.user_id, s.active, s.is_owner, u.name, u.email, u.image
      ORDER BY s.is_owner DESC, u.name`);
    return {items: rows};
  });

  app.get('/api/v1/staff/roles',async(request,reply)=>{
    const actor=await getStaff(pool,auth,request);
    if(!actor.owner)return reply.code(403).send({error:'forbidden'});
    const {rows}=await pool.query('SELECT id,name,grants FROM roles ORDER BY name LIMIT 200');
    return {items:rows};
  });
  app.post('/api/v1/staff/users',{schema:{body:{type:'object',additionalProperties:false,required:['email','roleIds'],properties:{email:{type:'string',format:'email',maxLength:254},roleIds:{type:'array',minItems:1,maxItems:20,uniqueItems:true,items:{type:'string',format:'uuid'}}}}}},async(request,reply)=>{
    const actor=await getStaff(pool,auth,request);
    if(!actor.owner)return reply.code(403).send({error:'forbidden'});
    const {email,roleIds}=request.body as {email:string;roleIds:string[]};
    const {rows:[user]}=await pool.query('SELECT id FROM "user" WHERE lower(email)=lower($1) AND "emailVerified"=true',[email]);
    if(!user)return reply.code(404).send({error:'Sign in with Google first, then add this account.'});
    return reply.code(201).send(await assignRoles(pool,actor,user.id,roleIds));
  });
  app.delete('/api/v1/staff/users/:id', {schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',minLength:1,maxLength:100}}}}}, async (request, reply) => {
    const actor = await getStaff(pool, auth, request);
    if (!actor.owner) return reply.code(403).send({error:'forbidden'});
    const {id} = request.params as {id: string};
    if (id === actor.id) return reply.code(400).send({error:'Cannot remove yourself'});
    await transaction(pool,async client=>{
      await client.query('SELECT pg_advisory_xact_lock(742983)');
      const {rows:[target]}=await client.query('SELECT is_owner FROM staff WHERE user_id=$1 FOR UPDATE',[id]);
      if(!target)throw new HttpError(404,'Staff member not found');
      if(target.is_owner)throw new HttpError(403,'Cannot remove an owner');
      await client.query('DELETE FROM staff WHERE user_id=$1',[id]);
      await client.query("INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,'staff.remove',$2)",[actor.id,id]);
    });
    return reply.code(204).send();
  });
  app.put('/api/v1/staff/users/:id', {schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',minLength:1,maxLength:100}}},body:{type:'object',additionalProperties:false,required:['name'],properties:{name:{type:'string',minLength:1,maxLength:120,pattern:'\\S'}}}}}, async request => {
    const actor = await getStaff(pool, auth, request);
    if (!actor.owner) throw new HttpError(403, 'Owner access required');
    const { id } = request.params as { id: string };
    const name = (request.body as { name: string }).name.trim();
    const { rows: [user] } = await pool.query('UPDATE "user" SET name=$1 WHERE id=$2 RETURNING id,name,email,image', [name, id]);
    if (!user) throw new HttpError(404, 'Staff member not found');
    return user;
  });
  app.put('/api/v1/staff/users/:id/roles',{schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',minLength:1,maxLength:100}}},body:{type:'object',additionalProperties:false,required:['roleIds'],properties:{roleIds:{type:'array',maxItems:20,uniqueItems:true,items:{type:'string',format:'uuid'}}}}}},async request=>{
    const actor=await getStaff(pool,auth,request);
    return assignRoles(pool,actor,(request.params as {id:string}).id,(request.body as {roleIds:string[]}).roleIds);
  });
  app.get('/api/v1/staff/notices', async (request, reply) => {
    const actor=await getStaff(pool, auth, request);
    const readGrants=actor.grants.filter(g=>g.permission.startsWith('content.'));
    const anyCategories=readGrants.filter(g=>g.ownership==='any').flatMap(g=>g.categories);
    const ownCategories=readGrants.filter(g=>g.ownership==='own').flatMap(g=>g.categories);
    const {rows} = await pool.query(`
      SELECT n.id, n.category, n.slug, n.version, n.archived, n.author_id,
             n.published_revision IS NOT NULL AS published,
             r.state, r.number AS revision_number, r.content, r.author_id AS revision_author_id,
             r.content->>'titleEn' AS title,
             u.name AS author_name,
             n.updated_at
      FROM notices n
      LEFT JOIN revisions r ON r.id = (
        SELECT id FROM revisions WHERE notice_id = n.id ORDER BY number DESC LIMIT 1
      )
      LEFT JOIN "user" u ON u.id = n.author_id
      WHERE NOT n.archived AND ($1::boolean OR n.category=ANY($2::text[]) OR (n.author_id=$3 AND n.category=ANY($4::text[])))
      ORDER BY n.updated_at DESC
      LIMIT 200`,[actor.owner,anyCategories,actor.id,ownCategories]);
    return {items: rows.map(n=>({...n,actions:permissions.filter(p=>{try {requirePermission(actor,p,{category:n.category,authorId:n.author_id});return true;} catch{return false;}})}))};
  });
  const idSchema={type:'object',required:['id'],properties:{id:{type:'string',format:'uuid'}}};
  app.get('/api/v1/staff/notices/:id',{schema:{params:idSchema}},async(request,reply)=>{
    const actor=await getStaff(pool,auth,request);
    const {rows:[notice]}=await pool.query(`SELECT n.*,r.content FROM notices n JOIN LATERAL (SELECT content FROM revisions WHERE notice_id=n.id ORDER BY number DESC LIMIT 1) r ON true WHERE n.id=$1 AND NOT n.archived`,[(request.params as {id:string}).id]);
    if(!notice)return reply.code(404).send({error:'not_found'});
    requirePermission(actor,'content.edit',{category:notice.category,authorId:notice.author_id});
    return notice;
  });
  app.post('/api/v1/staff/notices',{bodyLimit:128000,schema:{body:draftSchema}},async(request,reply)=>{
    const actor=await getStaff(pool,auth,request);
    return reply.code(201).send(await createNotice(pool,actor,request.body as {category:string;slug:string;content:Content}));
  });
  app.put('/api/v1/staff/notices/:id',{bodyLimit:128000,schema:{params:idSchema,body:{type:'object',additionalProperties:false,required:['version','content'],properties:{version:{type:'integer',minimum:1},content:contentSchema}}}},async request=>{
    const actor=await getStaff(pool,auth,request);
    const input=request.body as {version:number;content:Content};
    return editNotice(pool,actor,(request.params as {id:string}).id,input.version,input.content);
  });
  app.delete('/api/v1/staff/notices/:id',{schema:{params:idSchema,body:{type:'object',additionalProperties:false,required:['version'],properties:{version:{type:'integer',minimum:1}}}}},async request=>{
    const actor=await getStaff(pool,auth,request);
    return deleteNotice(pool,actor,(request.params as {id:string}).id,(request.body as {version:number}).version);
  });
  app.post('/api/v1/staff/notices/:id/:action',{schema:{params:{type:'object',required:['id','action'],properties:{id:{type:'string',format:'uuid'},action:{type:'string',enum:['submit','review','publish','unpublish']}}},body:{type:'object',additionalProperties:false,required:['version'],properties:{version:{type:'integer',minimum:1}}}}},async request=>{
    const actor=await getStaff(pool,auth,request);
    const {id,action}=request.params as {id:string;action:'submit'|'review'|'publish'|'unpublish'};
    return transition(pool,actor,id,(request.body as {version:number}).version,action);
  });
  app.post('/api/v1/staff/roles',{schema:{body:{type:'object',additionalProperties:false,required:['name','grants'],properties:{name:{type:'string',minLength:1,maxLength:80},grants:{type:'array',maxItems:100,items:{type:'object',additionalProperties:false,required:['permission','categories','ownership'],properties:{permission:{type:'string',enum:permissions},categories:{type:'array',minItems:1,maxItems:20,uniqueItems:true,items:{type:'string',enum:[...categories,'staff']}},ownership:{type:'string',enum:['own','any']}}}}}}}},async(request,reply)=>{
    const actor=await getStaff(pool,auth,request);
    const input=request.body as {name:string;grants:Grant[]};
    requireDelegation(actor,input.grants);
    const role=await transaction(pool,async client=>{
      const {rows:[result]}=await client.query('INSERT INTO roles(name,grants) VALUES ($1,$2) RETURNING id,name,grants,version',[input.name,JSON.stringify(input.grants)]);
      await client.query("INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,'roles.create',$2)",[actor.id,result.id]);
      return result;
    });
    return reply.code(201).send(role);
  });
}
