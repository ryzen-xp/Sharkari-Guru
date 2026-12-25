import type pg from 'pg';
import { transaction } from './db/database.ts';
import { HttpError, requireDelegation, requirePermission, type Actor, type Grant } from './policy.ts';

export async function assignRoles(pool: pg.Pool,actor: Actor,userId: string,roleIds: string[]) {
  requirePermission(actor,'staff.manage',{category:'staff',authorId:''});
  if (actor.id===userId) throw new HttpError(403,'Self assignment is forbidden');
  return transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(742983)');
    const {rows:[target]}=await client.query('SELECT * FROM staff WHERE user_id=$1 FOR UPDATE',[userId]);
    if (target?.is_owner) throw new HttpError(403,'Owner is protected');
    const {rows:[user]}=await client.query('SELECT id FROM "user" WHERE id=$1 AND "emailVerified"=true',[userId]);
    if (!user) throw new HttpError(404,'Verified user required');
    const {rows:roles}=await client.query('SELECT * FROM roles WHERE id=ANY($1::uuid[]) FOR SHARE',[roleIds]);
    if (roles.length!==roleIds.length) throw new HttpError(400,'Unknown or duplicate role');
    const grants=roles.flatMap(role=>role.grants as Grant[]);
    requireDelegation(actor,grants);
    if (target && !actor.owner) {
      const {rows:existing}=await client.query('SELECT r.grants FROM roles r JOIN staff_roles sr ON sr.role_id=r.id WHERE sr.user_id=$1',[userId]);
      requireDelegation(actor,existing.flatMap(role=>role.grants as Grant[]));
      if (target.delegation.length) throw new HttpError(403,'Managers cannot modify other managers');
    }
    await client.query('INSERT INTO staff(user_id) VALUES ($1) ON CONFLICT(user_id) DO UPDATE SET authz_version=staff.authz_version+1',[userId]);
    await client.query('DELETE FROM staff_roles WHERE user_id=$1',[userId]);
    for (const role of roles) await client.query('INSERT INTO staff_roles(user_id,role_id) VALUES ($1,$2)',[userId,role.id]);
    await client.query('DELETE FROM staff_verifications WHERE user_id=$1',[userId]);
    await client.query("INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,'staff.assignRoles',$2)",[actor.id,userId]);
    return {userId,roleIds};
  });
}
