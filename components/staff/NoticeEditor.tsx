"use client";

import { useSession } from "@/lib/session";
import { useWorkspaceAccess } from "@/components/staff/WorkspaceAccess";
import Link from "next/link";
import { Markdown } from "@/components/shared/Markdown";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";


function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 180);
}

function Field({
  label, hint, children,
}: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-navy-900 dark:text-white">
        {label}
        {hint && <span className="ml-1 font-normal text-navy-500 dark:text-navy-300">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950 dark:text-white";
const textareaCls = inputCls + " min-h-[80px] resize-y";


type CategoryMeta = {
  label: string;
  description: string;
  template: "jobs" | "results" | "admit-card" | "answer-key" | "yojana" | "simple" | "admission" | "scholarship" | "documents";
};

const CATEGORIES: Record<string, CategoryMeta> = {
  jobs: { label: "Jobs", description: "Government job recruitment posts", template: "jobs" },
  results: { label: "Results", description: "Exam results and merit lists", template: "results" },
  "admit-card": { label: "Admit Card", description: "Hall ticket download posts", template: "admit-card" },
  "answer-key": { label: "Answer Key", description: "Provisional / final answer keys", template: "answer-key" },
  admission: { label: "Admission", description: "College / university admissions", template: "admission" },
  scholarship: { label: "Scholarship", description: "Scholarship schemes and applications", template: "scholarship" },
  syllabus: { label: "Syllabus", description: "Official exam syllabus", template: "simple" },
  important: { label: "Important", description: "Important posts and circulars", template: "simple" },
  yojana: { label: "Yojana", description: "Government scheme guides", template: "yojana" },
  documents: { label: "Documents", description: "Document-related posts", template: "documents" },
  "10th-iti": { label: "10th / ITI", description: "Jobs requiring 10th or ITI qualification", template: "jobs" },
};

const EXAM_BODIES = ["SSC", "UPSC", "Railway", "Banking", "Police", "Teaching", "Defence", "State", "Other"];
const STATES = ["All India", "UP", "Bihar", "MP", "Rajasthan", "Delhi", "Haryana", "Jharkhand"];
const QUALIFICATIONS = ["10th", "12th", "graduate", "postgraduate", "any"];


function CoreFields({
  form, set,
}: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <Field label="Title (English)" hint="required">
        <input
          className={inputCls}
          value={form.titleEn ?? ""}
          onChange={e => set("titleEn", e.target.value)}
          placeholder="e.g. SSC CGL Recruitment"
          required minLength={3} maxLength={300}
        />
      </Field>
      <Field label="Summary" hint="required — 1–3 sentences about the post">
        <textarea
          className={textareaCls}
          value={form.summary ?? ""}
          onChange={e => set("summary", e.target.value)}
          placeholder="Brief description of this post..." required maxLength={10000}
        />
      </Field>
      <Field label="Official URL" hint="required — must start with https://">
        <input
          className={inputCls}
          type="url" required maxLength={2048} pattern="https://.*"
          value={form.officialUrl ?? ""}
          onChange={e => set("officialUrl", e.target.value)}
          placeholder="https://ssc.gov.in/..."
        />
      </Field>
      <Field label="Source / Notification URL" hint="PDF or notification page">
        <input
          className={inputCls}
          type="url" required maxLength={2048} pattern="https://.*"
          value={form.sourceUrl ?? ""}
          onChange={e => set("sourceUrl", e.target.value)}
          placeholder="https://..."
        />
      </Field>
    </>
  );
}

function JobsFields({
  form, set,
}: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exam body">
          <select className={inputCls} value={form.examBody ?? "Other"} onChange={e => set("examBody", e.target.value)}>
            {EXAM_BODIES.map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="State">
          <select className={inputCls} value={form.state ?? "All India"} onChange={e => set("state", e.target.value)}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Qualification">
          <select className={inputCls} value={form.qualification ?? "any"} onChange={e => set("qualification", e.target.value)}>
            {QUALIFICATIONS.map(q => <option key={q}>{q}</option>)}
          </select>
        </Field>
        <Field label="Vacancies" hint="leave blank if unknown">
          <input className={inputCls} type="number" min={0} value={form.vacancies ?? ""} onChange={e => set("vacancies", e.target.value)} placeholder="e.g. 1200" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Apply start date" hint="YYYY-MM-DD">
          <input className={inputCls} type="date" value={form["dates.start"] ?? ""} onChange={e => set("dates.start", e.target.value)} />
        </Field>
        <Field label="Last date to apply" hint="YYYY-MM-DD">
          <input className={inputCls} type="date" value={form["dates.last"] ?? ""} onChange={e => set("dates.last", e.target.value)} />
        </Field>
        <Field label="Exam date" hint="optional">
          <input className={inputCls} type="date" value={form["dates.exam"] ?? ""} onChange={e => set("dates.exam", e.target.value)} />
        </Field>
        <Field label="Result date" hint="optional">
          <input className={inputCls} type="date" value={form["dates.result"] ?? ""} onChange={e => set("dates.result", e.target.value)} />
        </Field>
      </div>
      <Field label="Application fee" hint="e.g. ₹100 · SC/ST: ₹0  or  Nil">
        <input className={inputCls} value={form.fee ?? ""} onChange={e => set("fee", e.target.value)} placeholder="Gen: ₹100 · SC/ST/PH: ₹0" />
      </Field>
      <Field label="Age limit" hint="e.g. 18–32 years or Minimum 21 years">
        <input className={inputCls} value={form.ageLimit ?? ""} onChange={e => set("ageLimit", e.target.value)} placeholder="18–32 years" />
      </Field>
      <Field label="Eligibility" hint="as stated in the official notice">
        <textarea className={textareaCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="B.Sc. / B.Tech in relevant discipline..." />
      </Field>
      <Field label="How to apply" hint="paragraph or numbered steps">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Visit the official website. Click on the Apply Online link..." />
      </Field>
      <Field label="Vacancy breakdown" hint="optional — one post per line">
        <textarea className={textareaCls} value={form.vacancyDetails ?? ""} onChange={e => set("vacancyDetails", e.target.value)} placeholder="Track Maintainer — 14,000\nPointsman-B — 12,000" />
      </Field>
      <Field label="Selection process" hint="optional">
        <textarea className={textareaCls} value={form.selectionProcess ?? ""} onChange={e => set("selectionProcess", e.target.value)} placeholder="CBT → Physical test → Document verification → Medical examination" />
      </Field>
      <Field label="Required documents" hint="optional">
        <textarea className={textareaCls} value={form.requiredDocuments ?? ""} onChange={e => set("requiredDocuments", e.target.value)} placeholder="Photo, signature, ID proof, certificates" />
      </Field>
    </>
  );
}

function ResultsFields({ form, set }: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exam body">
          <select className={inputCls} value={form.examBody ?? "Other"} onChange={e => set("examBody", e.target.value)}>
            {EXAM_BODIES.map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="State">
          <select className={inputCls} value={form.state ?? "All India"} onChange={e => set("state", e.target.value)}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Result date" hint="YYYY-MM-DD">
          <input className={inputCls} type="date" value={form["dates.result"] ?? ""} onChange={e => set("dates.result", e.target.value)} />
        </Field>
        <Field label="Exam date" hint="when was the exam held">
          <input className={inputCls} type="date" value={form["dates.exam"] ?? ""} onChange={e => set("dates.exam", e.target.value)} />
        </Field>
      </div>
      <Field label="Eligibility / post name">
        <input className={inputCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="CGL Tier-I 2024" />
      </Field>
      <Field label="How to check result">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Go to the official site. Click Check Result..." />
      </Field>
    </>
  );
}

function AdmitCardFields({ form, set }: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exam body">
          <select className={inputCls} value={form.examBody ?? "Other"} onChange={e => set("examBody", e.target.value)}>
            {EXAM_BODIES.map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="State">
          <select className={inputCls} value={form.state ?? "All India"} onChange={e => set("state", e.target.value)}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Exam date" hint="YYYY-MM-DD">
          <input className={inputCls} type="date" value={form["dates.exam"] ?? ""} onChange={e => set("dates.exam", e.target.value)} />
        </Field>
        <Field label="Admit card available from">
          <input className={inputCls} type="date" value={form["dates.start"] ?? ""} onChange={e => set("dates.start", e.target.value)} />
        </Field>
      </div>
      <Field label="Exam / post name">
        <input className={inputCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="SSC CGL 2024 Tier-I" />
      </Field>
      <Field label="How to download">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Go to the official site. Enter registration no and DOB..." />
      </Field>
    </>
  );
}

function AnswerKeyFields({ form, set }: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exam body">
          <select className={inputCls} value={form.examBody ?? "Other"} onChange={e => set("examBody", e.target.value)}>
            {EXAM_BODIES.map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="State">
          <select className={inputCls} value={form.state ?? "All India"} onChange={e => set("state", e.target.value)}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Answer key release date">
          <input className={inputCls} type="date" value={form["dates.start"] ?? ""} onChange={e => set("dates.start", e.target.value)} />
        </Field>
        <Field label="Objection last date" hint="optional">
          <input className={inputCls} type="date" value={form["dates.last"] ?? ""} onChange={e => set("dates.last", e.target.value)} />
        </Field>
      </div>
      <Field label="Exam / post name">
        <input className={inputCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="SSC CGL 2024 Tier-I" />
      </Field>
      <Field label="How to view / raise objection">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Go to official site. Download the PDF answer key..." />
      </Field>
    </>
  );
}

function YojanaFields({ form, set }: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <Field label="Benefit" hint="e.g. Subsidy up to ₹78,000">
        <input className={inputCls} value={form.benefit ?? ""} onChange={e => set("benefit", e.target.value)} placeholder="Subsidy up to ₹78,000" />
      </Field>
      <Field label="Beneficiaries" hint="who can apply">
        <input className={inputCls} value={form.beneficiaries ?? ""} onChange={e => set("beneficiaries", e.target.value)} placeholder="Residential households with rooftop" />
      </Field>
      <Field label="Age / eligibility">
        <input className={inputCls} value={form.ageLimit ?? ""} onChange={e => set("ageLimit", e.target.value)} placeholder="No age limit / Minimum 18 years" />
      </Field>
      <Field label="Fee summary">
        <input className={inputCls} value={form.fee ?? ""} onChange={e => set("fee", e.target.value)} placeholder="₹0 registration fee" />
      </Field>
      <Field label="Eligibility details" hint="full paragraph">
        <textarea className={textareaCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="Must be an Indian household..." />
      </Field>
      <Field label="How to apply / steps (English)">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Register on the official portal..." />
      </Field>
    </>
  );
}

function AcademicFields({ form, set, scholarship = false }: { form: Record<string, string>; set: (key: string, value: string) => void; scholarship?: boolean }) {
  return <>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Applications open"><input type="date" className={inputCls} value={form['dates.start'] ?? ''} onChange={event => set('dates.start', event.target.value)} /></Field><Field label="Application deadline"><input type="date" className={inputCls} value={form['dates.last'] ?? ''} onChange={event => set('dates.last', event.target.value)} /></Field></div>
    <Field label={scholarship ? 'Scholarship amount / benefit' : 'Course / admission details'}><textarea className={textareaCls} value={form.benefit ?? ''} onChange={event => set('benefit', event.target.value)} placeholder={scholarship ? 'Amount, duration, and payment conditions from the official notice' : 'Courses, institution, available seats, and session'} /></Field>
    <Field label="Who can apply / eligibility"><textarea className={textareaCls} value={form.eligibilityEn ?? ''} onChange={event => set('eligibilityEn', event.target.value)} placeholder="Education, income, domicile, or other official requirements" /></Field>
    <Field label="Required documents"><textarea className={textareaCls} value={form.requiredDocuments ?? ''} onChange={event => set('requiredDocuments', event.target.value)} placeholder="List documents requested by the official source" /></Field>
    <Field label="Application fee"><input className={inputCls} value={form.fee ?? ''} onChange={event => set('fee', event.target.value)} placeholder="Leave blank if not stated" /></Field>
    <Field label="Application steps"><textarea className={textareaCls} value={form.howToEn ?? ''} onChange={event => set('howToEn', event.target.value)} /></Field>
  </>;
}

function DocumentFields({ form, set }: { form: Record<string, string>; set: (key: string, value: string) => void }) {
  return <><Field label="Who needs this document"><textarea className={textareaCls} value={form.eligibilityEn ?? ''} onChange={event => set('eligibilityEn', event.target.value)} /></Field><Field label="Documents / information required"><textarea className={textareaCls} value={form.requiredDocuments ?? ''} onChange={event => set('requiredDocuments', event.target.value)} /></Field><Field label="Official fee"><input className={inputCls} value={form.fee ?? ''} onChange={event => set('fee', event.target.value)} placeholder="Leave blank if not stated" /></Field><Field label="How to apply, update, or download"><textarea className={textareaCls} value={form.howToEn ?? ''} onChange={event => set('howToEn', event.target.value)} /></Field></>;
}

function SimpleFields({ form, set }: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exam body">
          <select className={inputCls} value={form.examBody ?? "Other"} onChange={e => set("examBody", e.target.value)}>
            {EXAM_BODIES.map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="State">
          <select className={inputCls} value={form.state ?? "All India"} onChange={e => set("state", e.target.value)}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Date" hint="YYYY-MM-DD">
          <input className={inputCls} type="date" value={form["dates.start"] ?? ""} onChange={e => set("dates.start", e.target.value)} />
        </Field>
      </div>
      <Field label="Eligibility / details">
        <textarea className={textareaCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="Who this post applies to..." />
      </Field>
      <Field label="How to apply / action">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Steps to follow..." />
      </Field>
    </>
  );
}


function buildContent(form: Record<string, string>) {
  const dates: Record<string, string> = {};
  for (const key of ["start", "last", "exam", "result"]) {
    if (form[`dates.${key}`]) dates[key] = form[`dates.${key}`];
  }
  const content: Record<string, unknown> = {
    titleEn: form.titleEn ?? "",
    summary: form.summary ?? "",
    officialUrl: form.officialUrl ?? "",
  };
  const sourceUrl = form.sourceUrl || form.officialUrl || "";
  if (sourceUrl) content.sourceUrl = sourceUrl;
  if (form.examBody) content.examBody = form.examBody;
  if (form.state) content.state = form.state;
  if (form.qualification) content.qualification = form.qualification;
  if (form.vacancies) content.vacancies = Number(form.vacancies);
  if (Object.keys(dates).length) content.dates = dates;
  if (form.fee) content.fee = form.fee;
  if (form.ageLimit) content.ageLimit = form.ageLimit;
  if (form.eligibilityEn) content.eligibilityEn = form.eligibilityEn;
  if (form.howToEn) content.howToEn = form.howToEn;
  if (form.benefit) content.benefit = form.benefit;
  if (form.beneficiaries) content.beneficiaries = form.beneficiaries;
  if (form.requiredDocuments) content.requiredDocuments = form.requiredDocuments;
  const sections = [
    form.vacancyDetails && `## Vacancy breakdown\n${form.vacancyDetails}`,
    form.selectionProcess && `## Selection process\n${form.selectionProcess}`,
  ].filter(Boolean);
  if (sections.length) content.bodyMarkdown = sections.join("\n\n");
  return content;
}


export function NoticeEditor({ editId }: { editId?: string }) {
  const access = useWorkspaceAccess();
  const { user } = useSession();
  const router = useRouter();
  const markdownInput = useRef<HTMLTextAreaElement>(null);
  const [version, setVersion] = useState<number | null>(null);
  const [category, setCategory] = useState("");
  const [mode, setMode] = useState<'template' | 'markdown'>('template');
  const [preview, setPreview] = useState(true);
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ examBody: 'Other', state: 'All India', qualification: 'any' });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const body = form.bodyMarkdown ?? '';
  const meta = category ? CATEGORIES[category] : null;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function set(key: string, value: string) {
    setDirty(true);
    setForm(current => ({ ...current, [key]: value }));
    if (key === 'titleEn' && !slugManual && !editId) setSlug(slugify(value));
  }

  useEffect(() => {
    if (!editId || !user) return;
    const controller = new AbortController();
    void fetch(`/api/v1/staff/notices/${encodeURIComponent(editId)}`, { signal: controller.signal, cache: 'no-store' })
      .then(async response => { if (!response.ok) throw new Error('Unable to open this post. Check your access.'); return response.json(); })
      .then(data => {
        if (controller.signal.aborted) return;
        const values: Record<string, string> = {};
        for (const [key, value] of Object.entries(data.content)) {
          if (key === 'dates' && value && typeof value === 'object') for (const [date, day] of Object.entries(value)) values[`dates.${date}`] = String(day);
          else if (value !== null && typeof value !== 'object') values[key] = String(value);
        }
        setForm(values); setCategory(data.category); setSlug(data.slug); setSlugManual(true); setVersion(data.version);
        setMode(values.bodyMarkdown ? 'markdown' : 'template');
      }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [editId, user]);

  function insertMarkdown(before: string, after = '') {
    const input = markdownInput.current;
    const start = input?.selectionStart ?? body.length;
    const end = input?.selectionEnd ?? start;
    set('bodyMarkdown', body.slice(0, start) + before + body.slice(start, end) + after + body.slice(end));
    requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(start + before.length, end + before.length); });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError('');
    if (!category || (!editId && !access.createCategories.includes(category))) { setError('Choose an allowed category.'); return; }
    if (!slug || !form.titleEn?.trim() || !form.summary?.trim()) { setError('Add a title, summary, and URL slug.'); return; }
    if (mode === 'markdown' && !body.trim()) { setError('Write or import the Markdown content first.'); return; }
    if (mode === 'markdown' && body.length > 30000) { setError('Keep Markdown under 30,000 characters.'); return; }
    if (form['dates.start'] && form['dates.last'] && form['dates.last'] < form['dates.start']) { setError('The closing date cannot be before the opening date.'); return; }
    setPending(true);
    try {
      const content = buildContent(form);
      if (mode === 'markdown') content.bodyMarkdown = body;
      const response = await fetch(editId ? `/api/v1/staff/notices/${encodeURIComponent(editId)}` : '/api/v1/staff/notices', {
        method: editId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editId ? { version, content } : { category, slug, content }),
      });
      if (!response.ok) throw new Error(response.status === 409 ? 'This slug already exists or the post has changed. Use another slug for a new post, or reopen an existing post.' : response.status === 403 ? 'Your role no longer allows this change.' : response.status === 413 ? 'This post is too large. Shorten its content and try again.' : 'Could not save. Check the fields and try again.');
      setDirty(false); router.push('/staff'); router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not save draft.'); }
    finally { setPending(false); }
  }

  if (!user) return null;
  if ((!editId && !access.createCategories.length) || (editId && version === null)) return <div className="mx-auto max-w-2xl px-4 py-10"><section className="surface p-6"><h1 className="text-xl font-bold">{editId ? error ? 'Post unavailable' : 'Loading post…' : 'Creation access required'}</h1><p role="status" className="mt-3 text-sm text-navy-600 dark:text-navy-200">{error || (editId ? 'Checking your permission to edit this post.' : 'Ask the owner for a role that can create posts.')}</p><Link href="/staff" className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold">Back to posts</Link></section></div>;

  const templatePreview = [form.summary, form.eligibilityEn && `## Eligibility\n${form.eligibilityEn}`, form.fee && `## Application fee\n${form.fee}`, form.ageLimit && `## Age limit\n${form.ageLimit}`, form.benefit && `## Benefits\n${form.benefit}`, form.requiredDocuments && `## Required documents\n${form.requiredDocuments}`, form.beneficiaries && `## Who can apply\n${form.beneficiaries}`, Object.keys(form).some(key => key.startsWith('dates.') && form[key]) && `## Important dates\n${Object.entries(form).filter(([key, value]) => key.startsWith('dates.') && value).map(([key, value]) => `- **${key.replace('dates.', '')}:** ${value}`).join('\n')}`, form.howToEn && `## How to apply / next steps\n${form.howToEn}`].filter(Boolean).join('\n\n');
  return <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
    <header className="mb-6"><p className="eyebrow">Content studio</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold tracking-tight">{editId ? 'Edit post' : 'Create a post'}</h1><button type="button" className="min-h-11 text-sm font-semibold text-navy-600 dark:text-navy-200" onClick={() => { if (!dirty || window.confirm('Leave without saving your changes?')) router.push('/staff'); }}>← Back to posts</button></div><p className="mt-2 text-sm leading-6 text-navy-600 dark:text-navy-200">Start with a guided form or write freely in Markdown. Save a draft, then send it for review.</p></header>
    {!category ? <section className="surface p-5 sm:p-8"><h2 className="text-lg font-bold">1. Choose a category</h2><p className="mt-2 text-sm text-navy-500 dark:text-navy-200">Only categories available to your role are shown.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(CATEGORIES).filter(([key]) => access.createCategories.includes(key)).map(([key, item]) => <button key={key} onClick={() => setCategory(key)} className="rounded-2xl border border-navy-100 p-5 text-left transition hover:border-saffron-400 hover:bg-saffron-50 dark:border-navy-700 dark:hover:bg-navy-800"><span className="block font-semibold">{item.label}</span><span className="mt-2 block text-xs leading-5 text-navy-500 dark:text-navy-200">{item.description}</span></button>)}</div></section> : meta && <form onSubmit={submit} className="space-y-6">
      <section className="surface p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">{meta.label}</h2><p className="mt-1 text-xs text-navy-500 dark:text-navy-200">{meta.description}</p></div>{!editId && <button type="button" onClick={() => setCategory('')} className="min-h-11 text-sm font-semibold text-saffron-700 dark:text-saffron-300">Change category</button>}</div>
        <fieldset className="mt-5"><legend className="text-sm font-semibold">2. Choose how to write</legend><div className="mt-3 grid gap-3 sm:grid-cols-2">{([['template', 'Guided template', 'Category-specific fields for a complete notice.'], ['markdown', 'Markdown editor', 'Write or paste a full post, just like a README.']] as const).map(([value, label, hint]) => <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${mode === value ? 'border-saffron-400 bg-saffron-50 dark:bg-navy-800' : 'border-navy-100 dark:border-navy-700'}`}><input type="radio" name="editor-mode" value={value} checked={mode === value} onChange={() => { setMode(value); setDirty(true); }} className="mt-1 accent-saffron-600" /><span><span className="block text-sm font-semibold">{label}</span><span className="mt-1 block text-xs leading-5 text-navy-500 dark:text-navy-200">{hint}</span></span></label>)}</div></fieldset>
      </section>
      <section className="surface space-y-5 p-5 sm:p-7"><h2 className="text-lg font-bold">3. Post information</h2><CoreFields form={form} set={set} /><details className="rounded-xl border border-navy-100 p-4 dark:border-navy-700"><summary className="cursor-pointer text-sm font-semibold">Post URL · {slug || 'generated from your title'}</summary><div className="mt-4"><Field label="URL slug" hint="lowercase letters, numbers, and hyphens"><input className={inputCls} value={slug} disabled={!!editId} onChange={event => { setSlug(slugify(event.target.value)); setSlugManual(true); setDirty(true); }} maxLength={180} /><p className="mt-2 break-all text-xs text-navy-500 dark:text-navy-200">/{category}/{slug || 'your-post-title'}</p></Field></div></details></section>
      {mode === 'template' ? <section className="surface space-y-5 p-5 sm:p-7"><h2 className="text-lg font-bold">{meta.label} details</h2>{meta.template === 'jobs' && <JobsFields form={form} set={set} />}{meta.template === 'results' && <ResultsFields form={form} set={set} />}{meta.template === 'admit-card' && <AdmitCardFields form={form} set={set} />}{meta.template === 'answer-key' && <AnswerKeyFields form={form} set={set} />}{meta.template === 'yojana' && <YojanaFields form={form} set={set} />}{meta.template === 'admission' && <AcademicFields form={form} set={set} />}{meta.template === 'scholarship' && <AcademicFields form={form} set={set} scholarship />}{meta.template === 'documents' && <DocumentFields form={form} set={set} />}{meta.template === 'simple' && <SimpleFields form={form} set={set} />}</section> : <section className="surface overflow-hidden" aria-label="Markdown workspace">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 p-4 dark:border-navy-700"><h2 className="font-bold">Markdown workspace</h2><label className="cursor-pointer rounded-xl border border-navy-200 px-3 py-2 text-xs font-semibold dark:border-navy-700">Import .md<input type="file" accept=".md,.markdown,text/markdown,text/plain" className="sr-only" onChange={async event => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 120000) { setError('Choose a Markdown file smaller than 120 KB.'); return; } try { const text = await file.text(); if (text.length > 30000) { setError('Keep Markdown under 30,000 characters.'); return; } if (!body || window.confirm('Replace your current Markdown with this file?')) { set('bodyMarkdown', text); setError(''); } } catch { setError('Could not read this file.'); } finally { event.target.value = ''; } }} /></label></div>
        <div className="flex flex-wrap gap-2 border-b border-navy-100 p-3 dark:border-navy-700">{[['Heading', '\n## ', ''], ['Bold', '**', '**'], ['List', '\n- ', ''], ['Link', '[', '](https://)'], ['Table', '\n| Detail | Information |\n| --- | --- || Example | Add details |\n', '']].map(([label, before, after]) => <button key={label} type="button" onClick={() => insertMarkdown(before, after)} className="min-h-10 rounded-lg px-3 text-xs font-semibold hover:bg-navy-50 dark:hover:bg-navy-800">{label}</button>)}</div>
        <div className="grid lg:grid-cols-2"><div className="border-b border-navy-100 dark:border-navy-700 lg:border-b-0 lg:border-r"><label htmlFor="markdown-source" className="block px-4 pt-4 text-xs font-semibold text-navy-500 dark:text-navy-200">EDITOR</label><textarea id="markdown-source" ref={markdownInput} value={body} maxLength={30000} onChange={event => set('bodyMarkdown', event.target.value)} onKeyDown={event => { if (event.key === 'Tab') { event.preventDefault(); insertMarkdown('  '); } }} className="min-h-[440px] w-full resize-y bg-transparent p-4 font-mono text-sm leading-7 outline-offset-[-2px]" placeholder={'## Overview\nWrite the verified details here.\n\n## Important dates\n- Application deadline: …\n\n## Eligibility\n…'} spellCheck={false} /><p className="px-4 pb-4 text-xs text-navy-500 dark:text-navy-200">{body.length.toLocaleString()} / 30,000 characters · Markdown, lists, links, and tables</p></div><div className="max-h-[650px] overflow-auto p-5"><p className="mb-5 text-xs font-semibold text-navy-500 dark:text-navy-200">LIVE PREVIEW</p>{body ? <Markdown>{body}</Markdown> : <p className="text-sm text-navy-400 dark:text-navy-300">Your formatted post appears here as you write.</p>}</div></div>
      </section>}
      <section className="surface p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Ready for review?</h2><p className="mt-1 text-xs leading-5 text-navy-500 dark:text-navy-200">Check dates, eligibility, and links against the official source.</p></div><button type="button" onClick={() => setPreview(value => !value)} aria-expanded={preview} className="min-h-11 rounded-xl border border-navy-200 px-4 text-sm font-semibold dark:border-navy-700">{preview ? 'Hide preview' : 'Preview post'}</button></div>{preview && <div className="mt-5 border-t border-navy-100 pt-5 dark:border-navy-700"><h2 className="mb-5 text-2xl font-bold">{form.titleEn || 'Your post title'}</h2><Markdown>{mode === 'markdown' ? `${form.summary || ''}\n\n${body}` : templatePreview}</Markdown></div>}{error && <p role="alert" className="mt-4 text-sm text-rose-700 dark:text-rose-300">{error}</p>}<button type="submit" disabled={pending} className="mt-5 min-h-12 w-full rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800 dark:bg-saffron-600">{pending ? 'Saving draft…' : 'Save draft'}</button><p className="mt-3 text-center text-xs text-navy-500 dark:text-navy-200">Saving creates a draft. It will appear publicly after review and publication.</p></section>
    </form>}
  </div>;
}
