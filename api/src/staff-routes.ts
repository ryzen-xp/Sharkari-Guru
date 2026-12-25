import { assignRoles } from './roles.ts';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Auth } from './auth.ts';
import { getStaff } from './staff.ts';
import { createNotice,transition,type Content } from './content.ts';
import { requireDelegation,permissions,type Grant } from './policy.ts';
import { transaction } from './db/database.ts';

const categories=['jobs','results','admit-card','answer-key','admission','scholarship','important','syllabus','yojana','documents','10th-iti'];
const contentSchema={type:'object',additionalProperties:false,required:['titleEn','summary','sourceUrl','officialUrl'],properties:{
  titleEn:{type:'string',minLength:3,maxLength:300}, titleHi:{type:'string',maxLength:300},summary:{type:'string',minLength:1,maxLength:10000},
  sourceUrl:{type:'string',maxLength:2048,pattern:'^https://[^\\s]+$'},officialUrl:{type:'string',maxLength:2048,pattern:'^https://[^\\s]+$'},
}};
export async function registerStaffRoutes(app: FastifyInstance,pool: pg.Pool,auth: Auth,origin: string) {
  app.addHook('preHandler',async(request,reply)=>{
    if (request.url.startsWith('/api/v1/staff/') && !['GET','HEAD'].includes(request.method) && request.headers.origin!==origin) {
      return reply.code(403).send({error:'invalid_origin'});
    }
  });
  app.put('/api/v1/staff/users/:id/roles',{schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',minLength:1,maxLength:100}}},body:{type:'object',additionalProperties:false,required:['roleIds'],properties:{roleIds:{type:'array',maxItems:20,uniqueItems:true,items:{type:'string',format:'uuid'}}}}}},async request=>{
    const actor=await getStaff(pool,auth,request,true);
    return assignRoles(pool,actor,(request.params as {id:string}).id,(request.body as {roleIds:string[]}).roleIds);
  });
  app.post('/api/v1/staff/notices',{schema:{body:{type:'object',additionalProperties:false,required:['category','slug','content'],properties:{category:{type:'string',enum:categories},slug:{type:'string',maxLength:180,pattern:'^[a-z0-9]+(-[a-z0-9]+)*$'},content:contentSchema}}}},async(request,reply)=>{
    const actor=await getStaff(pool,auth,request);
    const result=await createNotice(pool,actor,request.body as {category:string;slug:string;content:Content});
    return reply.code(201).send(result);
  });
  app.post('/api/v1/staff/notices/:id/:action',{schema:{params:{type:'object',required:['id','action'],properties:{id:{type:'string',format:'uuid'},action:{type:'string',enum:['submit','review','publish','unpublish']}}},body:{type:'object',additionalProperties:false,required:['version'],properties:{version:{type:'integer',minimum:1}}}}},async request=>{
    const actor=await getStaff(pool,auth,request);
    const {id,action}=request.params as {id:string;action:'submit'|'review'|'publish'|'unpublish'};
    return transition(pool,actor,id,(request.body as {version:number}).version,action);
  });
  app.post('/api/v1/staff/roles',{schema:{body:{type:'object',additionalProperties:false,required:['name','grants'],properties:{name:{type:'string',minLength:1,maxLength:80},grants:{type:'array',maxItems:100,items:{type:'object',additionalProperties:false,required:['permission','categories','ownership'],properties:{permission:{type:'string',enum:permissions},categories:{type:'array',minItems:1,maxItems:20,uniqueItems:true,items:{type:'string',enum:[...categories,'staff']}},ownership:{type:'string',enum:['own','any']}}}}}}}},async(request,reply)=>{
    const actor=await getStaff(pool,auth,request,true);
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
