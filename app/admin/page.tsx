"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { SearchIcon, UserIcon } from "@/components/shared/Icons";

type StaffMember = { user_id: string; name: string; email: string; image?: string | null; active: boolean; is_owner: boolean; roles: string[]; role_ids: string[] };
type Role = { id: string; name: string };
const categories = ['jobs', 'results', 'admit-card', 'answer-key', 'admission', 'scholarship', 'important', 'syllabus', 'yojana', 'documents', '10th-iti'];
const templates = [
  { name: 'Writer', description: 'Create, edit, and submit their own posts.', actions: ['read', 'create', 'edit', 'submit'], ownership: 'own' },
  { name: 'Reviewer', description: 'Read posts and approve work from other authors.', actions: ['read', 'review'], ownership: 'any' },
  { name: 'Content manager', description: 'Manage content, including publishing and deletion.', actions: ['read', 'create', 'edit', 'submit', 'review', 'publish', 'unpublish', 'delete'], ownership: 'any' },
];
const input = 'min-h-11 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950';
const button = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold transition hover:bg-navy-50 dark:border-navy-700 dark:hover:bg-navy-800';
const primary = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-800 dark:bg-saffron-600 dark:hover:bg-saffron-700';

async function checkResponse(response: Response) {
  if (response.ok) return;
  if (response.status === 401 || response.status === 403) throw new Error('Your access has changed. Refresh the page to check your permissions.');
  if (response.status === 404) throw new Error('Account not found. Ask this person to sign in with Google first.');
  if (response.status === 409) throw new Error('That role already exists. Refresh the team and try again.');
  throw new Error('Could not save this change. Please try again.');
}

export default function AdminPage() {
  const { user } = useSession();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [nameEdit, setNameEdit] = useState<string | null>(null);
  const [editedName, setEditedName] = useState('');

  const load = useCallback(async () => {
    try {
      const responses = await Promise.all([fetch('/api/v1/staff/users', { cache: 'no-store' }), fetch('/api/v1/staff/roles', { cache: 'no-store' })]);
      for (const response of responses) await checkResponse(response);
      const [members, roleData] = await Promise.all(responses.map(response => response.json()));
      setStaff(members.items); setRoles(roleData.items); setLoadError('');
    } catch (error) { setLoadError(error instanceof Error ? error.message : 'Could not load your team.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { startTransition(() => { void load(); }); }, [load]);

  async function mutate(key: string, url: string, method: string, body: unknown, message: string) {
    setBusy(key); setError(''); setSuccess('');
    try {
      await checkResponse(await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
      setSuccess(message); setEditing(null); setNameEdit(null);
      if (key === 'add') { setEmail(''); setRoleId(''); }
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not save this change.'); }
    finally { setBusy(''); }
  }

  const visible = staff.filter(member => `${member.name} ${member.email}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
    <header><p className="eyebrow">Administration</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Team & permissions</h1><p className="mt-3 text-sm leading-6 text-navy-600 dark:text-navy-200">Give each person the access they need. Manage your team in one place.</p></header>
    {loading ? <p role="status" className="surface mt-6 p-8 text-center text-sm">Loading your team…</p> : loadError ? <div role="alert" className="surface mt-6 p-6"><p className="text-sm text-rose-700 dark:text-rose-300">{loadError}</p><button className={`${button} mt-4`} onClick={() => { setLoading(true); void load(); }}>Try again</button></div> : <>
      <div className="mt-6 grid grid-cols-3 gap-3">{[['Members', staff.length], ['Active', staff.filter(member => member.active).length], ['Roles', roles.length]].map(([label, value]) => <div key={label} className="surface p-4 sm:p-5"><p className="text-xs text-navy-500 dark:text-navy-200">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></div>)}</div>
      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 dark:bg-rose-950 dark:text-rose-200">{error}</p>}
      {success && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{success}</p>}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <section className="surface p-5 sm:p-6" aria-labelledby="team-heading">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="team-heading" className="text-lg font-bold">Your team</h2><button disabled={!!busy} className={button} onClick={() => { setLoading(true); void load(); }}>Refresh</button></div>
          <label className="relative mt-4 block"><span className="sr-only">Search team by name or email</span><SearchIcon className="absolute left-3 top-3 text-navy-400" size={18} /><input type="search" className={`${input} pl-10`} placeholder="Search by name or email" value={query} onChange={event => setQuery(event.target.value)} /></label>
          <ul className="mt-3 divide-y divide-navy-100 dark:divide-navy-800">{visible.map(member => <li key={member.user_id} className="py-5">
            <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-navy-50 font-bold text-navy-700 dark:bg-navy-800 dark:text-navy-100" style={member.image ? { backgroundImage: `url(${member.image})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>{!member.image && (member.name.slice(0, 1).toUpperCase() || <UserIcon />)}</span><div className="min-w-0 flex-1"><p className="break-words font-semibold">{member.name}{member.user_id === user?.id && <span className="ml-2 text-xs font-normal text-navy-500 dark:text-navy-200">You</span>}</p><p className="mt-1 break-all text-xs text-navy-500 dark:text-navy-200">{member.email}</p><div className="mt-3 flex flex-wrap gap-2">{(member.is_owner ? ['Owner'] : member.roles.length ? member.roles : ['No role']).map(role => <span key={role} className="rounded-full bg-navy-50 px-2.5 py-1 text-xs text-navy-700 dark:bg-navy-800 dark:text-navy-100">{role}</span>)}{!member.active && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs text-rose-700">Inactive</span>}</div></div></div>
            {!member.is_owner && member.user_id !== user?.id && <div className="mt-4 flex flex-wrap gap-2"><button disabled={!!busy} className={button} onClick={() => { setNameEdit(member.user_id); setEditedName(member.name); setEditing(null); setError(''); setSuccess(''); }}>Edit name</button><button disabled={!!busy} className={button} onClick={() => { setEditing(member.user_id); setSelectedRoles(member.role_ids); setNameEdit(null); setError(''); setSuccess(''); }}>Edit access</button><button disabled={!!busy} className={`${button} text-rose-700 dark:text-rose-300`} onClick={() => { if (window.confirm(`Remove access for ${member.name}? Their posts will be kept.`)) void mutate(`remove:${member.user_id}`, `/api/v1/staff/users/${encodeURIComponent(member.user_id)}`, 'DELETE', undefined, 'Staff access removed.'); }}>{busy === `remove:${member.user_id}` ? 'Removing…' : 'Remove'}</button></div>}
            {nameEdit === member.user_id && <form className="mt-4 flex gap-2 rounded-2xl bg-navy-50 p-4 dark:bg-navy-950" onSubmit={event => { event.preventDefault(); void mutate('name', `/api/v1/staff/users/${encodeURIComponent(member.user_id)}`, 'PUT', { name: editedName }, 'Name updated.'); }}><input required maxLength={120} className={input} value={editedName} onChange={event => setEditedName(event.target.value)} /><button className={primary}>{busy === 'name' ? 'Saving…' : 'Save'}</button></form>}
            {editing === member.user_id && <form className="mt-4 rounded-2xl bg-navy-50 p-4 dark:bg-navy-950" onSubmit={event => { event.preventDefault(); void mutate('roles', `/api/v1/staff/users/${encodeURIComponent(member.user_id)}/roles`, 'PUT', { roleIds: selectedRoles }, 'Roles updated.'); }}><fieldset disabled={!!busy}><legend className="text-sm font-semibold">Roles for {member.name}</legend><div className="mt-3 space-y-2">{roles.map(role => <label key={role.id} className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" checked={selectedRoles.includes(role.id)} onChange={event => setSelectedRoles(current => event.target.checked ? [...current, role.id] : current.filter(id => id !== role.id))} className="h-4 w-4 accent-saffron-600" />{role.name}</label>)}</div></fieldset><p className="mt-2 text-xs text-navy-500 dark:text-navy-200">{selectedRoles.length ? 'Selected roles replace the current assignments.' : 'No roles selected: this person will have no content permissions.'}</p><div className="mt-4 flex gap-2"><button disabled={!!busy || selectedRoles.length > 20} className={primary}>{busy === 'roles' ? 'Saving…' : 'Save roles'}</button><button type="button" disabled={!!busy} className={button} onClick={() => setEditing(null)}>Cancel</button></div></form>}
          </li>)}</ul>
          {!visible.length && <p className="py-8 text-center text-sm text-navy-500 dark:text-navy-200">{query ? 'No team members match your search.' : 'Your team members will appear here.'}</p>}
        </section>
        <aside className="space-y-6">
          <form className="surface p-5 sm:p-6" onSubmit={event => { event.preventDefault(); if (staff.some(member => member.email.toLowerCase() === email.trim().toLowerCase())) { setSuccess(''); setError('This person is already on your team. Use Edit roles to change their access.'); return; } if (roleId) void mutate('add', '/api/v1/staff/users', 'POST', { email: email.trim(), roleIds: [roleId] }, 'Staff access saved.'); }}>
            <h2 className="text-lg font-bold">Add a team member</h2><p className="mt-2 text-sm leading-6 text-navy-600 dark:text-navy-200">They must sign in with Google once before you add them. Use “Edit roles” for existing members.</p>
            <fieldset disabled={!!busy || !roles.length} className="mt-5 space-y-4"><label className="block text-sm font-medium">Email address<input type="email" required className={`${input} mt-2`} placeholder="name@example.com" value={email} onChange={event => setEmail(event.target.value)} /></label><label className="block text-sm font-medium">Assign a role<select required className={`${input} mt-2`} value={roleId} onChange={event => setRoleId(event.target.value)}><option value="">Choose a role</option>{roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label><button disabled={!roleId || !!busy} className={`${primary} w-full`}>{busy === 'add' ? 'Saving…' : 'Add member'}</button></fieldset>
            {!roles.length && <p className="mt-3 text-sm text-saffron-700 dark:text-saffron-300">Create a role below to get started.</p>}
          </form>
          <section className="surface p-5 sm:p-6" aria-labelledby="role-heading"><h2 id="role-heading" className="text-lg font-bold">Role templates</h2><p className="mt-2 text-xs leading-5 text-navy-500 dark:text-navy-200">Create a reusable role for all content categories. Team administration stays with the owner.</p><div className="mt-4 space-y-4">{templates.map(template => { const exists = roles.some(role => role.name.toLowerCase() === template.name.toLowerCase()); return <div key={template.name} className="rounded-xl border border-navy-100 p-4 dark:border-navy-700"><h3 className="text-sm font-semibold">{template.name}</h3><p className="mt-1 text-xs leading-5 text-navy-500 dark:text-navy-200">{template.description}</p><button disabled={!!busy || exists} className={`${button} mt-3 w-full`} onClick={() => void mutate(`template:${template.name}`, '/api/v1/staff/roles', 'POST', { name: template.name, grants: template.actions.map(action => ({ permission: `content.${action}`, categories, ownership: template.ownership })) }, `${template.name} role created.`)}>{exists ? 'Already available' : busy === `template:${template.name}` ? 'Creating…' : 'Create role'}</button></div>; })}</div></section>
        </aside>
      </div>
    </>}
  </div>;
}
