"use client";
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { useWorkspaceAccess } from '@/components/staff/WorkspaceAccess';
import { isJobContent } from '@/api/src/job-content';
import type { EditableJob } from './JobNoticeEditor';
const JobEditor = dynamic(() => import('./JobNoticeEditor').then(m => m.JobNoticeEditor), { ssr: false });
const LegacyEditor = dynamic(() => import('./NoticeEditor').then(m => m.NoticeEditor));

export function NoticeEditorEntry({ editId }: { editId?: string }) {
  const { user } = useSession();
  const access = useWorkspaceAccess();
  const [choice, setChoice] = useState<'job' | 'legacy' | null>(null);
  const [loaded, setLoaded] = useState<{ id: string; job?: EditableJob; legacy?: boolean; error?: string } | null>(null);
  useEffect(() => {
    if (!editId || !user) return;
    const controller = new AbortController();
    void fetch(`/api/v1/staff/notices/${encodeURIComponent(editId)}`, { signal: controller.signal, cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('Unable to open this post. Check your sign-in and editing permission.');
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (data.content?.formatVersion === 2) {
        if (!isJobContent(data.content)) throw new Error('This rich-text revision has invalid content. It has not been changed.');
        setLoaded({ id: editId, job: data });
      } else setLoaded({ id: editId, legacy: true });
    }).catch(error => { if (!controller.signal.aborted) setLoaded({ id: editId, error: error.message }); });
    return () => controller.abort();
  }, [editId, user]);
  if (!user) return null;
  if (editId) {
    if (loaded?.id !== editId) return <p className="p-8" role="status">Loading post…</p>;
    if (loaded.error) return <div className="p-8"><p role="alert">{loaded.error}</p><Link href="/staff">Back to posts</Link></div>;
    if (loaded.job) return <JobEditor key={editId} initial={loaded.job} />;
    return <LegacyEditor editId={editId} />;
  }
  if (choice === 'job') return <JobEditor />;
  if (choice === 'legacy') return <LegacyEditor />;
  return <div className="mx-auto max-w-3xl space-y-5 px-4 py-8"><h1 className="text-3xl font-bold">Create a post</h1><p>Choose the format for this draft.</p><div className="grid gap-4 sm:grid-cols-2">
    {access.createCategories.some(c => ['jobs', '10th-iti'].includes(c)) && <button className="surface min-h-36 p-6 text-left" onClick={() => setChoice('job')}><strong className="block text-lg">Government job template</strong><span className="mt-2 block text-sm">Structured recruitment details and rich text with headings, lists and tables.</span></button>}
    {access.createCategories.length > 0 && <button className="surface min-h-36 p-6 text-left" onClick={() => setChoice('legacy')}><strong className="block text-lg">Other notices / existing format</strong><span className="mt-2 block text-sm">Results, admit cards, schemes and the existing Markdown workflow.</span></button>}
  </div>{!access.createCategories.length && <p>Your role does not allow creating posts.</p>}<Link href="/staff" className="inline-block py-3 underline">Back to posts</Link></div>;
}
