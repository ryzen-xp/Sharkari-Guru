"use client";

import { JobArticle } from "@/components/post/JobArticle";
import { isJobContent } from "@/api/src/job-content";
import { useSession } from "@/lib/session";
import { useWorkspaceAccess } from "@/components/staff/WorkspaceAccess";
import { BriefcaseIcon, SearchIcon } from "@/components/shared/Icons";
import Link from "next/link";
import { startTransition, useCallback, useEffect, useState } from "react";

type Notice = { id: string; category: string; version: number; title: string; state: string; published: boolean; author_name: string; updated_at: string; actions: string[]; revision_author_id: string; content: Record<string, unknown> };
const button = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold transition hover:bg-navy-50 dark:border-navy-700 dark:hover:bg-navy-800';
const statuses: Record<string, string> = { all: 'All posts', draft: 'Drafts', submitted: 'Needs review', approved: 'Ready to publish', live: 'Live' };
const stateLabels: Record<string, string> = { draft: 'Draft', submitted: 'Needs review', approved: 'Approved', published: 'Published revision' };

export default function StaffPage() {
  const { user } = useSession();
  const access = useWorkspaceAccess();
  const canCreate = access.createCategories.length > 0;
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState('');
  const [fetching, setFetching] = useState(true);
  const [pending, setPending] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [success, setSuccess] = useState('');
  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/staff/notices', { cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 403 || response.status === 401 ? 'Your access has changed. Refresh the page to check your permissions.' : 'Could not load posts. Please try again.');
      setNotices((await response.json()).items); setError('');
    } catch (error) { setNotices([]); setError(error instanceof Error ? error.message : 'Unable to load posts'); }
    finally { setFetching(false); }
  }, []);
  useEffect(() => { startTransition(() => { void load(); }); }, [load]);

  async function action(notice: Notice, name: string) {
    if (name === 'delete' && !window.confirm(`Delete “${notice.title}”? It will be removed from the site. Its history will be kept.`)) return;
    setPending(notice.id); setError(''); setSuccess('');
    try {
      const response = await fetch(`/api/v1/staff/notices/${notice.id}${name === 'delete' ? '' : `/${name}`}`, { method: name === 'delete' ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: notice.version }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(response.status === 422 ? data.error || 'Complete the required content before submitting.' : response.status === 409 ? 'This post changed. Refresh the list before trying again.' : response.status === 403 ? 'Your role cannot perform this action. Refresh the page to check your access.' : 'Unable to save this change.'); }
      setSuccess({ submit: 'Post sent for review.', review: 'Post approved.', publish: 'Post published.', unpublish: 'Post taken offline.', delete: 'Post deleted.' }[name] || 'Post updated.');
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : 'Action failed'); }
    finally { setPending(''); }
  }

  const visible = notices.filter(notice => (filter === 'all' || (filter === 'live' ? notice.published : notice.state === filter)) && `${notice.title} ${notice.category}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
    <header className="flex flex-wrap items-start justify-between gap-5"><div><p className="eyebrow">Content workspace</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Manage posts</h1><p className="mt-3 text-sm leading-6 text-navy-600 dark:text-navy-200">Your assigned content and the actions available to you.</p></div>{canCreate && <Link href="/staff/new" className="inline-flex min-h-11 items-center rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 dark:bg-saffron-600">+ Create post</Link>}</header>
    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{[['all', 'Accessible posts', notices.length], ['draft', 'Drafts', notices.filter(notice => notice.state === 'draft').length], ['submitted', 'Needs review', notices.filter(notice => notice.state === 'submitted').length], ['live', 'Live', notices.filter(notice => notice.published).length]].map(([key, label, count]) => <button key={key} onClick={() => setFilter(String(key))} aria-pressed={filter === key} className={`surface p-4 text-left transition sm:p-5 ${filter === key ? 'ring-2 ring-saffron-400' : 'hover:border-navy-300'}`}><span className="block text-xs text-navy-500 dark:text-navy-200">{label}</span><span className="mt-2 block text-2xl font-bold">{fetching ? '…' : count}</span></button>)}</div>
    <section className="surface mt-6 overflow-hidden" aria-label="Posts">
      <div className="flex flex-wrap gap-3 border-b border-navy-100 p-4 sm:p-5 dark:border-navy-800"><label className="relative min-w-48 flex-1"><span className="sr-only">Search posts</span><SearchIcon size={18} className="absolute left-3 top-3 text-navy-400" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title or category" className="min-h-11 w-full rounded-xl border border-navy-200 bg-white py-2 pl-10 pr-3 text-sm dark:border-navy-700 dark:bg-navy-950" /></label><label><span className="sr-only">Filter post status</span><select value={filter} onChange={event => setFilter(event.target.value)} className="min-h-11 rounded-xl border border-navy-200 bg-white px-3 text-sm dark:border-navy-700 dark:bg-navy-950">{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><button onClick={() => { setFetching(true); setSuccess(''); void load(); }} disabled={fetching || !!pending} className={button}>Refresh</button></div>
      {error && <p role="alert" className="m-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 dark:bg-rose-950 dark:text-rose-200">{error}</p>}
      {success && <p role="status" className="m-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{success}</p>}
      {fetching ? <p role="status" className="py-12 text-center text-sm">Loading posts…</p> : <ul className="divide-y divide-navy-100 dark:divide-navy-800">{visible.map(notice => <li key={notice.id} className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-navy-50 px-2.5 py-1 capitalize text-navy-700 dark:bg-navy-800 dark:text-navy-100">{notice.category.replaceAll('-', ' ')}</span><span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-800 dark:bg-amber-950 dark:text-amber-200">{stateLabels[notice.state] || notice.state}</span>{notice.published && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Live on site</span>}</div>
        <h2 className="mt-3 text-lg font-semibold">{notice.title}</h2><p className="mt-2 text-xs text-navy-500 dark:text-navy-200">{notice.author_name ? `${notice.author_name} · ` : ''}Updated {new Date(notice.updated_at).toLocaleDateString()}</p>
        <details className="mt-4"><summary className="w-fit cursor-pointer py-2 text-sm font-semibold text-navy-600 dark:text-navy-200">View post details</summary><div className="mt-2">{isJobContent(notice.content) ? <JobArticle content={notice.content} /> : <dl className="mt-2 grid gap-4 rounded-2xl bg-navy-50 p-4 sm:grid-cols-2 dark:bg-navy-950">{Object.entries(notice.content).map(([field, value]) => <div key={field} className="min-w-0"><dt className="text-xs font-semibold capitalize text-navy-500 dark:text-navy-200">{field.replace(/([A-Z])/g, ' $1')}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{typeof value === 'object' && value !== null ? Object.entries(value).map(([key, date]) => `${key}: ${date}`).join(' · ') : String(value)}</dd></div>)}</dl>}</div></details>
        <div className="mt-3 flex flex-wrap gap-2">{notice.actions.includes('content.edit') && <Link href={`/staff/${notice.id}`} className={button}>Edit post</Link>}{([
          ['submit', 'Send for review', notice.state === 'draft'],
          ['review', 'Approve post', notice.state === 'submitted' && (access.isOwner || notice.revision_author_id !== user?.id)],
          ['publish', 'Publish', notice.state === 'approved' || (access.isOwner && ['draft', 'submitted'].includes(notice.state))],
          ['unpublish', 'Take offline', notice.published],
          ['delete', 'Delete', true],
        ] as const).map(([key, label, show]) => show && notice.actions.includes(`content.${key}`) ? <button key={key} disabled={!!pending} onClick={() => void action(notice, key)} className={`${button} ${key === 'delete' ? 'text-rose-700 dark:text-rose-300' : ''}`}>{pending === notice.id ? 'Working…' : label}</button> : null)}</div>
        {!access.isOwner && notice.state === 'submitted' && notice.revision_author_id === user?.id && notice.actions.includes('content.review') && <p className="mt-3 text-xs text-navy-500 dark:text-navy-200">Another reviewer must approve your work.</p>}
      </li>)}</ul>}
      {!fetching && !visible.length && !error && <div className="px-5 py-12 text-center"><BriefcaseIcon size={32} className="mx-auto text-navy-400" /><h2 className="mt-4 font-semibold">{query || filter !== 'all' ? 'No matching posts' : 'No posts to show yet'}</h2><p className="mt-2 text-sm text-navy-500 dark:text-navy-200">{query || filter !== 'all' ? 'Try a different search or status.' : canCreate ? 'Create your first draft to get started.' : 'Posts will appear here when they are available for your role.'}</p></div>}
    </section>
    <p className="mt-4 text-xs text-navy-500 dark:text-navy-200">Showing up to 200 posts available to your account.</p>
  </div>;
}
