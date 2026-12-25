import type { FastifyRequest } from 'fastify';
import { fromNodeHeaders } from 'better-auth/node';
import type pg from 'pg';
import type { Auth } from './auth.ts';
import { HttpError, type Actor, type Grant } from './policy.ts';

export async function getStaff(pool: pg.Pool, auth: Auth, request: FastifyRequest, stepUp=false): Promise<Actor> {
  const session=await auth.api.getSession({headers:fromNodeHeaders(request.headers)});
  if (!session || !session.user.emailVerified) throw new HttpError(401,'Unauthenticated');
  const {rows:[staff]}=await pool.query(`SELECT s.* FROM staff s JOIN staff_verifications v ON v.user_id=s.user_id
    WHERE s.user_id=$1 AND v.session_id=$2 AND s.active AND v.authz_version=s.authz_version
    AND v.verified_at>now()-interval '8 hours' AND v.last_seen_at>now()-interval '30 minutes'
    AND (NOT $3::boolean OR v.verified_at>now()-interval '5 minutes')`,[session.user.id,session.session.id,stepUp]);
  if (!staff || !session.user.twoFactorEnabled) throw new HttpError(403,'Staff MFA required');
  const {rows}=await pool.query('SELECT r.grants FROM roles r JOIN staff_roles sr ON sr.role_id=r.id WHERE sr.user_id=$1',[staff.user_id]);
  await pool.query('UPDATE staff_verifications SET last_seen_at=now() WHERE session_id=$1',[session.session.id]);
  return {id:staff.user_id,active:true,owner:staff.is_owner,mfa:true,grants:rows.flatMap(row=>row.grants as Grant[]),delegation:staff.delegation};
}
