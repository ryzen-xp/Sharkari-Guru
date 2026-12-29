import type pg from 'pg';
import { transaction } from './db/database.ts';
import { HttpError, requirePermission, type Actor } from './policy.ts';
import { jobContentErrors } from './job-content.ts';

function validateContent(content: unknown, category: string, publish = false) {
  const errors = jobContentErrors(content, publish);
  if (content && typeof content === 'object' && 'formatVersion' in content && !['jobs', '10th-iti'].includes(category)) errors.push('The rich job template is supported only for Jobs and 10th/ITI notices.');
  if (errors.length) throw new HttpError(422, errors.join('\n'));
}

export type Content = {
  titleEn: string;
  titleHi?: string;
  summary: string;
  sourceUrl: string;
  officialUrl: string;
  [key: string]: unknown;
};
async function audit(client: pg.PoolClient, actor: string, action: string, resource: string) {
  await client.query('INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,$2,$3)', [actor,action,resource]);
}
export async function createNotice(pool: pg.Pool, actor: Actor, input: { category: string; slug: string; content: Content }) {
  requirePermission(actor,'content.create',{ category: input.category, authorId: actor.id });
  validateContent(input.content, input.category);
  return transaction(pool, async client => {
    const { rows: [notice] } = await client.query('INSERT INTO notices(category,slug,author_id) VALUES ($1,$2,$3) RETURNING *', [input.category,input.slug,actor.id]);
    await client.query('INSERT INTO revisions(notice_id,number,content,author_id) VALUES ($1,1,$2,$3)', [notice.id,input.content,actor.id]);
    await audit(client,actor.id,'content.create',notice.id);
    return notice;
  });
}
export async function transition(pool: pg.Pool, actor: Actor, id: string, version: number, action: 'submit'|'review'|'publish'|'unpublish') {
  return transaction(pool, async client => {
    const { rows: [notice] } = await client.query('SELECT * FROM notices WHERE id=$1 FOR UPDATE', [id]);
    if (!notice || notice.archived) throw new HttpError(404,'Not found');
    requirePermission(actor,`content.${action}`,{ category: notice.category, authorId: notice.author_id });
    if (notice.version !== version) throw new HttpError(409,'Stale revision');
    const { rows: [revision] } = await client.query('SELECT * FROM revisions WHERE notice_id=$1 ORDER BY number DESC LIMIT 1 FOR UPDATE', [id]);
    if (!revision) throw new HttpError(409,'Missing revision');
    if (action === 'submit' && revision.state !== 'draft') throw new HttpError(409,'Not a draft');
    if (action === 'review') {
      if (revision.state !== 'submitted') throw new HttpError(409,'Not submitted');
      if (revision.author_id === actor.id && !actor.owner) throw new HttpError(403,'Self approval is forbidden');
    }
    if (action === 'publish' && revision.state !== 'approved' && !(actor.owner && ['draft', 'submitted'].includes(revision.state))) throw new HttpError(409,'Approval required');
    if (action !== 'unpublish') validateContent(revision.content, notice.category, true);
    if (action === 'unpublish') {
      await client.query('UPDATE notices SET published_revision=NULL WHERE id=$1', [id]);
    } else {
      const state = { submit: 'submitted', review: 'approved', publish: 'published' }[action];
      await client.query('UPDATE revisions SET state=$1, reviewer_id=CASE WHEN $2 THEN $3 ELSE reviewer_id END WHERE id=$4', [state,action==='review',actor.id,revision.id]);
      if (action === 'publish') await client.query('UPDATE notices SET published_revision=$1,published_at=now(),archived=false WHERE id=$2', [revision.id,id]);
    }
    await client.query('UPDATE notices SET version=version+1,updated_at=now() WHERE id=$1', [id]);
    await audit(client,actor.id,`content.${action}`,id);
    if (action === 'publish' || action === 'unpublish') await client.query("INSERT INTO outbox(event_type,resource_id) VALUES ('content.changed',$1)",[id]);
    return { id, version: version+1 };
  });
}

export async function editNotice(pool: pg.Pool,actor: Actor,id: string,version: number,content: Content) {
  return transaction(pool,async client=>{
    const {rows:[notice]}=await client.query('SELECT * FROM notices WHERE id=$1 FOR UPDATE',[id]);
    if(!notice || notice.archived)throw new HttpError(404,'Not found');
    requirePermission(actor,'content.edit',{category:notice.category,authorId:notice.author_id});
    if(notice.version!==version)throw new HttpError(409,'Stale revision');
    validateContent(content, notice.category);
    await client.query(`INSERT INTO revisions(notice_id,number,content,author_id) SELECT $1,coalesce(max(number),0)+1,$2,$3 FROM revisions WHERE notice_id=$1`,[id,content,actor.id]);
    await client.query('UPDATE notices SET version=version+1,updated_at=now() WHERE id=$1',[id]);
    await audit(client,actor.id,'content.edit',id);
    return {id,version:version+1};
  });
}
export async function deleteNotice(pool: pg.Pool,actor: Actor,id: string,version: number) {
  return transaction(pool,async client=>{
    const {rows:[notice]}=await client.query('SELECT * FROM notices WHERE id=$1 FOR UPDATE',[id]);
    if(!notice || notice.archived)throw new HttpError(404,'Not found');
    requirePermission(actor,'content.delete',{category:notice.category,authorId:notice.author_id});
    if(notice.version!==version)throw new HttpError(409,'Stale revision');
    await client.query('UPDATE notices SET archived=true,published_revision=NULL,version=version+1,updated_at=now() WHERE id=$1',[id]);
    await audit(client,actor.id,'content.delete',id);
    await client.query("INSERT INTO outbox(event_type,resource_id) VALUES ('content.changed',$1)",[id]);
    return {id,deleted:true};
  });
}
