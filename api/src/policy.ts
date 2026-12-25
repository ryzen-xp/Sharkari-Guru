export const permissions = ['content.create', 'content.edit', 'content.submit', 'content.review', 'content.publish', 'content.unpublish', 'roles.manage', 'staff.manage', 'audit.read'] as const;
export type Permission = typeof permissions[number];
export type Grant = { permission: Permission; categories: string[]; ownership: 'own' | 'any' };
export type Actor = { id: string; active: boolean; owner: boolean; mfa: boolean; grants: Grant[]; delegation: Grant[] };
export class HttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) { super(message); this.statusCode = statusCode; }
}
export function requirePermission(actor: Actor, permission: Permission, resource: { category: string; authorId: string }) {
  if (!actor.active || !actor.mfa) throw new HttpError(403, 'Access denied');
  if (actor.owner) return;
  if (!actor.grants.some(grant => grant.permission === permission && grant.categories.includes(resource.category) &&
    (grant.ownership === 'any' || resource.authorId === actor.id))) throw new HttpError(403, 'Access denied');
}
export function requireDelegation(actor: Actor, grants: Grant[]) {
  if (!actor.active || !actor.mfa) throw new HttpError(403, 'Access denied');
  if (grants.some(grant => !permissions.includes(grant.permission) || !grant.categories.length || !['own','any'].includes(grant.ownership))) {
    throw new HttpError(400, 'Invalid grants');
  }
  if (actor.owner) return;
  requirePermission(actor, 'roles.manage', { category: 'staff', authorId: '' });
  for (const grant of grants) {
    if (!grant.categories.every(category => actor.delegation.some(ceiling => ceiling.permission === grant.permission &&
      ceiling.categories.includes(category) && (ceiling.ownership === 'any' || grant.ownership === 'own')))) {
      throw new HttpError(403, 'Delegation exceeds ceiling');
    }
  }
}
