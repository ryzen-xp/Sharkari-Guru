import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { fromNodeHeaders } from 'better-auth/node';
import type { Auth } from './auth.ts';

export async function registerAccountRoutes(app: FastifyInstance,pool: pg.Pool,auth: Auth,origin: string) {
  await app.register(async scoped=>{
    scoped.addHook('preHandler',async(request,reply)=>{
      if (request.method!=='GET' && request.headers.origin!==origin) return reply.code(403).send({error:'invalid_origin'});
      const session=await auth.api.getSession({headers:fromNodeHeaders(request.headers)});
      if (!session) return reply.code(401).send({error:'unauthenticated'});
      request.userId=session.user.id;
    });
    scoped.get('/api/v1/me/preferences',async request=>{
      const {rows:[row]}=await pool.query('SELECT preferences FROM user_preferences WHERE user_id=$1',[request.userId]);
      return row?.preferences ?? null;
    });
    scoped.put('/api/v1/me/preferences',{schema:{body:{type:'object',additionalProperties:false,required:['emailEnabled','whatsappEnabled','phone','topics'],properties:{emailEnabled:{type:'boolean'},whatsappEnabled:{type:'boolean'},phone:{type:'string',maxLength:20,pattern:'^$|^\\+[1-9][0-9]{6,14}$'},topics:{type:'object',additionalProperties:false,required:['jobs','results','admitCard','exams','closingSoon'],properties:{jobs:{type:'boolean'},results:{type:'boolean'},admitCard:{type:'boolean'},exams:{type:'boolean'},closingSoon:{type:'boolean'}}}}}}},async(request,reply)=>{
      await pool.query('INSERT INTO user_preferences(user_id,preferences) VALUES ($1,$2) ON CONFLICT(user_id) DO UPDATE SET preferences=EXCLUDED.preferences,updated_at=now()',[request.userId,request.body]);
      return reply.code(204).send();
    });
    scoped.get('/api/v1/me/saved',async request=>{
      const {rows}=await pool.query(`SELECT n.id,n.category,n.slug,r.content FROM saved_notices s JOIN notices n ON n.id=s.notice_id
        JOIN revisions r ON r.id=n.published_revision WHERE s.user_id=$1 AND NOT n.archived ORDER BY s.created_at DESC LIMIT 100`,[request.userId]);
      return {items:rows};
    });
    const schema={params:{type:'object',required:['id'],properties:{id:{type:'string',format:'uuid'}}}};
    scoped.put('/api/v1/me/saved/:id',{schema},async(request,reply)=>{
      const {id}=request.params as {id:string};
      const result=await pool.query(`INSERT INTO saved_notices(user_id,notice_id)
        SELECT $1,id FROM notices WHERE id=$2 AND published_revision IS NOT NULL AND NOT archived
        ON CONFLICT DO NOTHING RETURNING notice_id`,[request.userId,id]);
      if (!result.rowCount && !(await pool.query('SELECT 1 FROM saved_notices WHERE user_id=$1 AND notice_id=$2',[request.userId,id])).rowCount) return reply.code(404).send({error:'not_found'});
      return reply.code(204).send();
    });
    scoped.delete('/api/v1/me/saved/:id',{schema},async(request,reply)=>{
      await pool.query('DELETE FROM saved_notices WHERE user_id=$1 AND notice_id=$2',[request.userId,(request.params as {id:string}).id]);
      return reply.code(204).send();
    });
  });
}
declare module 'fastify' { interface FastifyRequest { userId?: string } }
