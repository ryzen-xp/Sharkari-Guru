"use client";
import { useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { useWorkspaceAccess } from '@/components/staff/WorkspaceAccess';
import { useDraftProtection } from '@/components/staff/useDraftProtection';
import { JobArticle } from '@/components/post/JobArticle';
import { blankJobContent, insertJobTemplate, emptyDoc, jobContentErrors, sectionLabels, dateLabels, type JobContent, type SectionKey, type DateKey } from '@/api/src/job-content';
import { EXAM_BODIES, INDIAN_STATES, QUALIFICATIONS } from '@/lib/types';
const TiptapEditor = dynamic(() => import('./TiptapEditor'), { ssr: false, loading: () => <p className="p-4">Loading editor…</p> });
export type EditableJob = { id: string; category: string; slug: string; version: number; content: JobContent };
const input = 'min-h-11 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950';
const button = 'min-h-11 rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold dark:border-navy-700 disabled:opacity-50';
const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180).replace(/-$/g, '');
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) { return <label className="block text-sm font-semibold"><span className="mb-2 block">{label}</span>{children}{hint && <span className="mt-1 block text-xs font-normal text-navy-500">{hint}</span>}</label>; }

export function JobNoticeEditor({ initial }: { initial?: EditableJob }) {
  const router = useRouter();
  const { user } = useSession();
  const access = useWorkspaceAccess();
  const allowed = access.createCategories.filter(c => ['jobs', '10th-iti'].includes(c));
  const [content, setContent] = useState<JobContent>(() => initial?.content ?? blankJobContent());
  const [category, setCategory] = useState(initial?.category ?? allowed[0] ?? 'jobs');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [manualSlug, setManualSlug] = useState(!!initial);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const recoveryKey = `sharkari-job-draft:${user?.id}:${initial?.id ?? 'new'}`;
  const [recovery, setRecovery] = useState<{ content: JobContent; slug: string; category: string } | null>(() => {
    try {
      const raw = sessionStorage.getItem(recoveryKey);
      if (!raw) return null;
      const data = JSON.parse(raw);
      // Recovery is local and untrusted; the server will still validate on save.
      if (data?.content?.formatVersion === 2 && data.content.jobDetails && data.content.richSections && data.content.dates && data.content.dateStatus && typeof data.slug === 'string' && ['jobs', '10th-iti'].includes(data.category)) return data;
    } catch { /* Browser storage can be disabled. */ }
    return null;
  });
  useDraftProtection(dirty, recoveryKey, { content, category, slug });
  function change(next: JobContent) { setContent(next); setDirty(true); setMessage(''); }
  function set<K extends keyof JobContent>(key: K, value: JobContent[K]) { change({ ...content, [key]: value }); }
  function job<K extends keyof JobContent['jobDetails']>(key: K, value: JobContent['jobDetails'][K]) { change({ ...content, jobDetails: { ...content.jobDetails, [key]: value } }); }
  function vacancyRows(rows: JobContent['jobDetails']['vacancyRows']) {
    change({ ...content, vacancies: rows.every(row => typeof row.count === 'number' && Number.isFinite(row.count)) ? rows.reduce((sum, row) => sum + (row.count ?? 0), 0) : undefined, jobDetails: { ...content.jobDetails, vacancyRows: rows } });
  }
  function setDate(key: DateKey, value: string) {
    const dates = { ...content.dates }, dateStatus = { ...content.dateStatus };
    delete dates[key]; delete dateStatus[key];
    if (value === 'tba') dateStatus[key] = 'tba'; else if (value) dates[key] = value;
    change({ ...content, dates, dateStatus });
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const issues = jobContentErrors(content);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 180) issues.push('Use a URL slug with lowercase letters, numbers and single hyphens (maximum 180 characters).');
    if (!initial && !allowed.includes(category)) issues.push('You do not have permission to create this category.');
    // HTTP limits count bytes, not JavaScript characters (important for Hindi text).
    const body = JSON.stringify(initial ? { version: initial.version, content } : { category, slug, content });
    if (new TextEncoder().encode(body).length > 125000) issues.push('This draft is too large to save. Shorten a section or table.');
    setErrors(issues);
    if (issues.length) return;
    setPending(true);
    try {
      const response = await fetch(initial ? `/api/v1/staff/notices/${initial.id}` : '/api/v1/staff/notices', { method: initial ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(response.status === 409 ? 'The slug already exists or a newer revision was saved. Your changes are kept here; reopen the latest revision before saving again.' : response.status === 403 || response.status === 401 ? 'Your permission or session changed. Sign in again before saving.' : data.error && data.error !== 'invalid_request' ? data.error : 'Could not save. Check the required fields and URLs.');
      }
      try { sessionStorage.removeItem(recoveryKey); } catch { /* No stored draft. */ }
      setDirty(false); router.push('/staff'); router.refresh();
    } catch (error) { setErrors([error instanceof Error ? error.message : 'Could not save the draft.']); }
    finally { setPending(false); }
  }
  if (!user) return null;
  const textField = (key: 'titleEn' | 'summary' | 'officialUrl' | 'sourceUrl' | 'seoTitle' | 'seoDescription', label: string, maxLength: number, multiline = false) => <Field label={label} key={key}>{multiline ? <textarea className={input} rows={3} maxLength={maxLength} value={content[key] ?? ''} onChange={e => set(key, e.target.value)} /> : <input className={input} maxLength={maxLength} value={content[key] ?? ''} onChange={e => { set(key, e.target.value); if (key === 'titleEn' && !manualSlug && !initial) setSlug(slugify(e.target.value)); }} />}</Field>;
  return <div className="mx-auto max-w-5xl px-4 py-8">
    <header className="mb-6"><p className="eyebrow">Content studio</p><h1 className="mt-2 text-3xl font-bold">{initial ? 'Edit recruitment draft' : 'Create recruitment post'}</h1><p className="mt-3 text-sm">Enter verified facts once. The preview and published template use these same fields.</p><Link href="/staff" className="mt-3 inline-flex min-h-11 items-center underline">Back to posts</Link></header>
    {recovery && <section className="surface mb-5 p-4"><p>A recovery copy from this tab is available. Restoring it replaces the form on this page; saved database revisions stay unchanged.</p><button type="button" className={button} onClick={() => { if (dirty && !window.confirm('Replace your current unsaved form with the recovery copy?')) return; setContent(recovery.content); if (!initial) { setSlug(recovery.slug); setCategory(recovery.category); } setDirty(true); setRecovery(null); }}>Restore recovery copy</button><button type="button" className={button} onClick={() => { try { sessionStorage.removeItem(recoveryKey); } catch {} setRecovery(null); }}>Discard recovery copy</button></section>}
    <form onSubmit={save} noValidate className="space-y-6">
      <fieldset disabled={pending} className="space-y-6">
        <section className="surface space-y-4 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Post information</h2><button type="button" className={button} onClick={() => { change(insertJobTemplate(content)); setMessage('Missing template sections added. Existing content and facts were kept.'); }}>Insert job template</button></div>
          {message && <p role="status">{message}</p>}
          <Field label="Category"><select className={input} disabled={!!initial} value={category} onChange={e => { setCategory(e.target.value); setDirty(true); }}>{(initial ? [initial.category] : allowed).map(c => <option key={c} value={c}>{c === 'jobs' ? 'Government jobs' : '10th / ITI jobs'}</option>)}</select></Field>
          {textField('titleEn', 'Post title', 300)}{textField('summary', 'Short introduction', 1000, true)}
          <Field label="URL slug" hint={initial ? 'Published URLs remain stable. The slug is fixed after creation.' : 'Generated from the title until you edit it.'}><input className={input} disabled={!!initial} value={slug} maxLength={180} onChange={e => { setSlug(e.target.value); setManualSlug(true); setDirty(true); }} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">{(['organization', 'advertisement'] as const).map(key => <Field key={key} label={key === 'organization' ? 'Recruiting organization' : 'Advertisement number'}><input className={input} value={content.jobDetails[key]} maxLength={key === 'organization' ? 300 : 200} onChange={e => job(key, e.target.value)} /></Field>)}</div>
          <div className="grid gap-4 sm:grid-cols-3">{([['examBody', 'Exam body', EXAM_BODIES], ['state', 'State', INDIAN_STATES], ['qualification', 'Qualification filter', QUALIFICATIONS]] as const).map(([key, label, values]) => <Field key={key} label={label}><select className={input} value={content[key]} onChange={e => set(key, e.target.value)}>{values.map(v => <option key={v}>{v}</option>)}</select></Field>)}</div>
        </section>
        <section className="surface space-y-4 p-5"><h2 className="text-xl font-bold">Important dates</h2><div className="grid gap-4 sm:grid-cols-2">{(Object.keys(dateLabels) as DateKey[]).map(key => <div key={key}><Field label={`${dateLabels[key]} status`}><select className={input} value={content.dateStatus[key] ?? (content.dates[key] !== undefined ? 'known' : 'omit')} onChange={e => setDate(key, e.target.value === 'known' ? ' ' : e.target.value === 'tba' ? 'tba' : '')}><option value="omit">Not applicable / omit</option><option value="tba">To be announced</option><option value="known">Confirmed date</option></select></Field>{content.dates[key] !== undefined && <Field label={`${dateLabels[key]} date`}><input className={input} type="date" value={content.dates[key]?.trim()} onChange={e => setDate(key, e.target.value || ' ')} /></Field>}</div>)}</div></section>
        <section className="surface space-y-4 p-5"><h2 className="text-xl font-bold">Application fees (INR)</h2><p className="text-sm">Use 0 for a confirmed free application. Leave the list empty when fees are to be announced.</p>{content.jobDetails.fees.map((row, i) => <div key={i} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><Field label={`Fee category ${i + 1}`}><input className={input} value={row.category} onChange={e => job('fees', content.jobDetails.fees.map((r, index) => index === i ? { ...r, category: e.target.value } : r))} /></Field><Field label={`Fee amount ${i + 1}`}><input className={input} type="number" min={0} step="0.01" value={row.amount ?? ''} onChange={e => job('fees', content.jobDetails.fees.map((r, index) => index === i ? { ...r, amount: e.target.value === '' ? null : Number(e.target.value) } : r))} /></Field><button type="button" className={button} onClick={() => job('fees', content.jobDetails.fees.filter((_, index) => index !== i))}>Remove fee</button></div>)}<button type="button" className={button} onClick={() => job('fees', [...content.jobDetails.fees, { category: '', amount: null }])}>Add fee category</button></section>
        <section className="surface space-y-4 p-5"><h2 className="text-xl font-bold">Age limits</h2><p className="text-sm">Leave unknown limits blank. Describe the cutoff date and relaxation in the Age relaxation section.</p><div className="grid gap-4 sm:grid-cols-2">{(['ageMin', 'ageMax'] as const).map(key => <Field key={key} label={key === 'ageMin' ? 'Minimum age' : 'Maximum age'}><input type="number" min={0} max={100} step={1} className={input} value={content.jobDetails[key] ?? ''} onChange={e => job(key, e.target.value === '' ? undefined : Number(e.target.value))} /></Field>)}</div></section>
        <section className="surface space-y-4 p-5"><h2 className="text-xl font-bold">Vacancies</h2><Field label="Total vacancies" hint="Calculated from the breakdown when rows exist. Leave blank for To be announced."><input className={input} type="number" min={0} step={1} readOnly={!!content.jobDetails.vacancyRows.length} value={content.vacancies ?? ''} onChange={e => set('vacancies', e.target.value === '' ? undefined : Number(e.target.value))} /></Field>
          {content.jobDetails.vacancyRows.map((row, i) => <fieldset key={i} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-3"><legend>Vacancy row {i + 1}</legend>{(['role', 'category'] as const).map(key => <Field key={key} label={key === 'role' ? 'Role' : 'Reservation category'}><input className={input} value={row[key]} onChange={e => vacancyRows(content.jobDetails.vacancyRows.map((r, index) => index === i ? { ...r, [key]: e.target.value } : r))} /></Field>)}<Field label="Count"><input className={input} type="number" min={0} step={1} value={row.count ?? ''} onChange={e => vacancyRows(content.jobDetails.vacancyRows.map((r, index) => index === i ? { ...r, count: e.target.value === '' ? null : Number(e.target.value) } : r))} /></Field><button type="button" className={button} onClick={() => vacancyRows(content.jobDetails.vacancyRows.filter((_, index) => index !== i))}>Remove vacancy row</button></fieldset>)}
          <button type="button" className={button} onClick={() => { if (!content.jobDetails.vacancyRows.length && content.vacancies !== undefined && !window.confirm('Adding a breakdown will calculate the total from its rows. Continue?')) return; vacancyRows([...content.jobDetails.vacancyRows, { role: '', category: '', count: null }]); }}>Add vacancy row</button>
        </section>
        <section className="surface space-y-5 p-5"><h2 className="text-xl font-bold">Descriptive content</h2><p className="text-sm">Use these sections for explanations. Maintain dates, vacancy counts, fees and official links in their fields above and below.</p>{(Object.keys(sectionLabels) as SectionKey[]).map(key => <details key={key} className="rounded-xl border border-navy-200 p-3 dark:border-navy-700"><summary className="cursor-pointer py-2 font-semibold">{sectionLabels[key]}</summary><TiptapEditor label={sectionLabels[key]} value={content.richSections[key] ?? emptyDoc()} onChange={value => set('richSections', { ...content.richSections, [key]: value })} /></details>)}</section>
        <section className="surface space-y-4 p-5"><h2 className="text-xl font-bold">Important links</h2>{textField('officialUrl', 'Application URL (HTTPS)', 2048)}{textField('sourceUrl', 'Official notification / PDF URL (HTTPS)', 2048)}<Field label="Official website URL (HTTPS)"><input className={input} value={content.jobDetails.websiteUrl} maxLength={2048} onChange={e => job('websiteUrl', e.target.value)} /></Field></section>
        <section className="surface space-y-4 p-5"><h2 className="text-xl font-bold">Search appearance</h2><p className="text-sm">Leave these blank to use the post title and introduction.</p>{textField('seoTitle', 'SEO title', 120)}{textField('seoDescription', 'SEO description', 300, true)}</section>
        <section className="surface space-y-4 p-5"><div className="flex flex-wrap gap-3"><button type="button" className={button} aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Preview post'}</button><button type="submit" className="min-h-12 rounded-xl bg-navy-900 px-6 py-3 font-semibold text-white dark:bg-saffron-600">{pending ? 'Saving…' : 'Save draft'}</button></div><p className="text-sm">{access.isOwner ? 'After saving, you can publish directly from the workspace. No separate reviewer is required for owners.' : 'After saving, use Submit for review in the workspace. Another reviewer must approve before an authorized publisher can publish.'}</p>{errors.length > 0 && <div role="alert" className="rounded-xl border border-red-300 p-4 text-red-700 dark:text-red-300"><h3 className="font-bold">Please fix these issues</h3><ul className="list-disc whitespace-pre-line pl-5">{errors.map((error, i) => <li key={i}>{error}</li>)}</ul></div>}</section>
      </fieldset>
      {preview && <section aria-label="Post preview" className="surface p-5 sm:p-8"><p className="mb-4 text-xs font-bold uppercase">Preview — unsaved content</p><JobArticle content={content} preview /></section>}
    </form>
  </div>;
}
