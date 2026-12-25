import test from 'node:test';
import assert from 'node:assert/strict';
import { requirePermission, requireDelegation } from '../dist/policy.js';
const writer = { id:'writer',active:true,owner:false,mfa:true,grants:[{ permission:'content.create',categories:['jobs'],ownership:'own' }],delegation:[] };
test('deny unauthenticated scope, ownership and elevated actions', () => {
  assert.doesNotThrow(() => requirePermission(writer,'content.create',{category:'jobs',authorId:'writer'}));
  for (const actor of [{...writer,active:false},{...writer,mfa:false}]) assert.throws(() => requirePermission(actor,'content.create',{category:'jobs',authorId:'writer'}));
  assert.throws(() => requirePermission(writer,'content.create',{category:'yojana',authorId:'writer'}));
  assert.throws(() => requirePermission(writer,'content.create',{category:'jobs',authorId:'other'}));
  assert.throws(() => requirePermission(writer,'content.publish',{category:'jobs',authorId:'writer'}));
});
test('managers cannot widen delegation categories or ownership', () => {
  const manager = {...writer,grants:[{permission:'roles.manage',categories:['staff'],ownership:'any'}],delegation:writer.grants};
  assert.doesNotThrow(() => requireDelegation(manager,writer.grants));
  assert.throws(() => requireDelegation(manager,[{...writer.grants[0],ownership:'any'}]));
  assert.throws(() => requireDelegation(manager,[{...writer.grants[0],categories:['jobs','yojana']}]));
  assert.throws(() => requireDelegation(manager,[{...writer.grants[0],permission:'staff.manage'}]));
});
