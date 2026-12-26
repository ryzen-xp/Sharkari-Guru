import type { FastifyRequest } from 'fastify';
import { fromNodeHeaders } from 'better-auth/node';
import type pg from 'pg';
import type { Auth } from './auth.ts';
import { HttpError, type Actor, type Grant } from './policy.ts';

export async function getStaff(pool: pg.Pool, auth: Auth, request: FastifyRequest): Promise<Actor> {
  const session=await auth.api.getSession({headers:fromNodeHeaders(request.headers)});
  if (!session || !session.user.emailVerified) throw new HttpError(401,'Unauthenticated');
  return getStaffById(pool, session.user.id);
}

export async function getStaffById(pool: pg.Pool, userId: string): Promise<Actor> {
  const {rows:[staff]}=await pool.query(
    'SELECT * FROM staff WHERE user_id=$1 AND active',
    [userId]
  );
  if (!staff) throw new HttpError(403,'Staff access required');
  const {rows}=await pool.query('SELECT r.grants FROM roles r JOIN staff_roles sr ON sr.role_id=r.id WHERE sr.user_id=$1',[staff.user_id]);
  return {id:staff.user_id,active:true,owner:staff.is_owner,grants:rows.flatMap(row=>row.grants as Grant[]),delegation:staff.delegation};
}
