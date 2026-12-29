"use client";

import { useSession } from "@/lib/session";
import { useWorkspaceAccess } from "@/components/staff/WorkspaceAccess";
import Link from "next/link";
import { RichTextField } from "@/components/staff/RichTextField";
import { Markdown } from "@/components/shared/Markdown";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { recruitmentFields, renderEditorContent } from '@/lib/editor-content';


function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 180);
}

function RecruitmentTable({ title, columns: defaults, value, onChange }: { title: string; columns: string[]; value: string; onChange: (value: string) => void }) {
  const lines = value.split('\n').filter(line => line.startsWith('|'));
  const columns = lines.length ? lines[0].split('|').slice(1, -1).map(cell => cell.trim()) : defaults;
  const rows = lines.slice(2).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
  const save = (next: string[][], headers = columns) => onChange([`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`, ...next.map(row => `| ${row.map(cell => cell.replaceAll('|', '/').replaceAll('\n', ' ')).join(' | ')} |`)].join('\n'));
  return <details className="rounded-2xl border border-navy-100 p-4 dark:border-navy-700" open={rows.length > 0 || undefined}><summary className="cursor-pointer font-semibold">{title}<span className="ml-2 text-xs font-normal text-navy-500">{rows.length ? `${rows.length} entries` : 'Optional'}</span></summary>
    <p className="mt-3 text-sm text-navy-500">Add one entry at a time. We arrange it into a table for readers. Blank columns stay hidden.</p>
    {value && !lines.length && <p className="mt-3 whitespace-pre-wrap text-sm">{value}</p>}
    <div className="mt-4 space-y-4">{rows.map((row, index) => <fieldset key={index} className="rounded-xl bg-navy-50 p-4 dark:bg-navy-800"><legend className="px-1 text-sm font-semibold">Entry {index + 1}</legend><div className="grid gap-4 sm:grid-cols-2">{columns.map((column, cell) => <label key={cell} className="text-sm font-medium">{column}<input className={inputCls + ' mt-1'} value={row[cell] ?? ''} placeholder={`Enter ${column.toLowerCase()}`} onChange={e => save(rows.map((r, i) => i === index ? columns.map((_, c) => c === cell ? e.target.value : r[c] ?? '') : r))} /></label>)}</div><button type="button" className="mt-3 min-h-10 text-xs text-rose-700 dark:text-rose-300" onClick={() => save(rows.filter((_, i) => i !== index))}>Remove entry</button></fieldset>)}</div>
    <button type="button" className="mt-3 min-h-11 rounded-xl border border-navy-200 px-4 text-sm font-semibold dark:border-navy-700" onClick={() => { if (value && !lines.length && !window.confirm('Replace existing text with a table?')) return; save([...rows, columns.map(() => '')]); }}>+ Add entry</button>
    <details className="mt-4"><summary className="cursor-pointer text-xs font-semibold text-navy-500">Customize table columns</summary><div className="mt-3 space-y-2">{columns.map((column, c) => <div key={c} className="flex gap-2"><input aria-label={`Column ${c + 1} title`} className={inputCls} value={column} onChange={e => save(rows, columns.map((name, i) => i === c ? e.target.value.replaceAll('|', '/') : name))} /><button type="button" disabled={columns.length <= 1} className="text-xs disabled:opacity-40" onClick={() => save(rows.map(row => row.filter((_, i) => i !== c)), columns.filter((_, i) => i !== c))}>Remove</button></div>)}</div><button type="button" className="min-h-11 text-sm font-semibold" onClick={() => save(rows.map(row => [...row, '']), [...columns, 'New column'])}>+ Add column</button></details>
  </details>;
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
      <Field label="Post title" hint="required">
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
      <div className="grid gap-3 sm:grid-cols-3">{['General', 'OBC', 'SC/ST'].map(category => <Field key={category} label={`${category} fee`} hint="optional"><input className={inputCls} value={form[`fee.${category}`] ?? ''} onChange={e => set(`fee.${category}`, e.target.value)} placeholder="e.g. ₹100" /></Field>)}</div>
      <Field label="Age limit" hint="e.g. 18–32 years or Minimum 21 years">
        <input className={inputCls} value={form.ageLimit ?? ""} onChange={e => set("ageLimit", e.target.value)} placeholder="18–32 years" />
      </Field>
      <Field label="Eligibility" hint="as stated in the official notice">
        <RichTextField label="Eligibility" value={form.eligibilityEn ?? ''} onChange={value => set('eligibilityEn', value)} />
      </Field>
      <Field label="How to apply" hint="paragraph or numbered steps">
        <RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} />
      </Field>
      <Field label="Selection process" hint="optional">
        <RichTextField label="Selection process" value={form.selectionProcess ?? ''} onChange={value => set('selectionProcess', value)} />
      </Field>
      <Field label="Required documents" hint="optional">
        <RichTextField label="Required documents" value={form.requiredDocuments ?? ''} onChange={value => set('requiredDocuments', value)} />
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
        <RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} />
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
        <RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} />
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
        <RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} />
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
        <RichTextField label="Eligibility" value={form.eligibilityEn ?? ''} onChange={value => set('eligibilityEn', value)} />
      </Field>
      <Field label="How to apply / steps (English)">
        <RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} />
      </Field>
    </>
  );
}

function AcademicFields({ form, set, scholarship = false }: { form: Record<string, string>; set: (key: string, value: string) => void; scholarship?: boolean }) {
  return <>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Applications open"><input type="date" className={inputCls} value={form['dates.start'] ?? ''} onChange={event => set('dates.start', event.target.value)} /></Field><Field label="Application deadline"><input type="date" className={inputCls} value={form['dates.last'] ?? ''} onChange={event => set('dates.last', event.target.value)} /></Field></div>
    <Field label={scholarship ? 'Scholarship amount / benefit' : 'Course / admission details'}><textarea className={textareaCls} value={form.benefit ?? ''} onChange={event => set('benefit', event.target.value)} placeholder={scholarship ? 'Amount, duration, and payment conditions from the official notice' : 'Courses, institution, available seats, and session'} /></Field>
    <Field label="Who can apply / eligibility"><RichTextField label="Eligibility" value={form.eligibilityEn ?? ''} onChange={value => set('eligibilityEn', value)} /></Field>
    <Field label="Required documents"><RichTextField label="Required documents" value={form.requiredDocuments ?? ''} onChange={value => set('requiredDocuments', value)} /></Field>
    <Field label="Application fee"><input className={inputCls} value={form.fee ?? ''} onChange={event => set('fee', event.target.value)} placeholder="Leave blank if not stated" /></Field>
    <Field label="Application steps"><RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} /></Field>
  </>;
}

function DocumentFields({ form, set }: { form: Record<string, string>; set: (key: string, value: string) => void }) {
  return <><Field label="Who needs this document"><RichTextField label="Eligibility" value={form.eligibilityEn ?? ''} onChange={value => set('eligibilityEn', value)} /></Field><Field label="Documents / information required"><RichTextField label="Required documents" value={form.requiredDocuments ?? ''} onChange={value => set('requiredDocuments', value)} /></Field><Field label="Official fee"><input className={inputCls} value={form.fee ?? ''} onChange={event => set('fee', event.target.value)} placeholder="Leave blank if not stated" /></Field><Field label="How to apply, update, or download"><RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} /></Field></>;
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
        <RichTextField label="Eligibility" value={form.eligibilityEn ?? ''} onChange={value => set('eligibilityEn', value)} />
      </Field>
      <Field label="How to apply / action">
        <RichTextField label="Application steps" value={form.howToEn ?? ''} onChange={value => set('howToEn', value)} />
      </Field>
    </>
  );
}


function JobSearchFields({ form, set }: { form: Record<string, string>; set: (key: string, value: string) => void }) {
  const enabled = form.jobSeoEnabled === "true";
  return <section className="surface space-y-4 p-5 sm:p-7">
    <h2 className="font-bold">Google job search</h2>
    <p className="text-sm text-navy-600 dark:text-navy-200">Use only for one genuine, currently open role at a confirmed work location. Leave off for multi-role recruitment roundups, exam notices, remote jobs or unspecified locations. Copy details from the official employer notice.</p>
    <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={enabled} onChange={event => set("jobSeoEnabled", String(event.target.checked))} />This notice describes one verified job opening</label>
    {enabled && <div className="grid gap-4 sm:grid-cols-2">
      {[["jobTitle", "Role title (without dates or promotional wording)"], ["organization", "Hiring employer's full name"], ["jobCity", "Work city / locality"], ["jobRegion", "Work state / region"], ["jobCountry", "Two-letter country code, e.g. IN"]].map(([key, label]) => <Field key={key} label={label}><input className={inputCls} required value={form[key] ?? ""} maxLength={key === "jobCountry" ? 2 : 200} pattern={key === "jobCountry" ? "[A-Za-z]{2}" : undefined} onChange={event => set(key, event.target.value)} /></Field>)}
      <Field label="Employer's original posting date"><input className={inputCls} required type="date" value={form.jobDatePosted ?? ""} onChange={event => set("jobDatePosted", event.target.value)} /></Field>
      <Field label="Confirmed application closing date"><input className={inputCls} required type="date" value={form["dates.last"] ?? ""} onChange={event => set("dates.last", event.target.value)} /></Field>
      <p className="text-sm text-navy-600 dark:text-navy-200 sm:col-span-2">Include the full duties, qualifications and application steps in the notice. These details appear publicly. Expired or incomplete notices do not receive job-search markup; Google decides eligibility and visibility.</p>
    </div>}
  </section>;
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
  const feeDetails = ['General', 'OBC', 'SC/ST'].filter(category => form[`fee.${category}`]?.trim()).map(category => `${category}: ${form[`fee.${category}`].trim()}`);
  if (feeDetails.length) content.fee = [form.fee, ...feeDetails].filter(Boolean).join('\n');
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
  content.editorFields = form;
  const completeBody = renderEditorContent(form);
  if (completeBody) content.bodyMarkdown = completeBody;
  return content;
}


export function NoticeEditor({ editId }: { editId?: string }) {
  const access = useWorkspaceAccess();
  const { user } = useSession();
  const router = useRouter();
  const [version, setVersion] = useState<number | null>(null);
  const [category, setCategory] = useState("");
  const [preview, setPreview] = useState(true);
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ examBody: 'Other', state: 'All India', qualification: 'any' });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [extraLinks, setExtraLinks] = useState<{title: string; url: string}[]>([]);
  const [dirty, setDirty] = useState(false);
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
        setExtraLinks(Array.isArray(data.content.extraLinks) ? data.content.extraLinks : []);
        if (data.content.editorFields) { for (const key of Object.keys(values)) delete values[key]; Object.assign(values, data.content.editorFields); }
        setForm(values); setCategory(data.category); setSlug(data.slug); setSlugManual(true); setVersion(data.version);
      }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [editId, user]);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError('');
    if (!category || (!editId && !access.createCategories.includes(category))) { setError('Choose an allowed category.'); return; }
    if (!slug || !form.titleEn?.trim() || !form.summary?.trim()) { setError('Add a title, summary, and URL slug.'); return; }
    if (renderEditorContent(form).length > 30000) { setError('Keep the complete post under 30,000 characters.'); return; }
    if (form['dates.start'] && form['dates.last'] && form['dates.last'] < form['dates.start']) { setError('The closing date cannot be before the opening date.'); return; }
    setPending(true);
    try {
      const content = buildContent(form);

      const links = extraLinks.filter(link => link.title.trim() || link.url.trim());
      if (links.some(link => !link.title.trim() || !/^https:\/\//.test(link.url))) { setError('Each extra link needs a title and an HTTPS URL.'); setPending(false); return; }
      if (links.length) content.extraLinks = links.map(link => ({ title: link.title.trim(), url: link.url.trim() }));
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

  const templatePreview = [form.summary, renderEditorContent(form)].filter(Boolean).join('\n\n');
  return <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
    {error && <div role="alert" className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-800 shadow-xl dark:border-rose-800 dark:bg-navy-900 dark:text-rose-200">{error}<button type="button" aria-label="Dismiss error" className="ml-4 font-bold" onClick={() => setError('')}>×</button></div>}
    <header className="mb-6"><p className="eyebrow">Content studio</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold tracking-tight">{editId ? 'Edit post' : 'Create a post'}</h1><button type="button" className="min-h-11 text-sm font-semibold text-navy-600 dark:text-navy-200" onClick={() => { if (!dirty || window.confirm('Leave without saving your changes?')) router.push('/staff'); }}>← Back to posts</button></div><p className="mt-2 text-sm leading-6 text-navy-600 dark:text-navy-200">Fill in the guided form, preview your post, and save it for review.</p></header>
    {!category ? <section className="surface p-5 sm:p-8"><h2 className="text-lg font-bold">1. Choose a category</h2><p className="mt-2 text-sm text-navy-500 dark:text-navy-200">Only categories available to your role are shown.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(CATEGORIES).filter(([key]) => access.createCategories.includes(key)).map(([key, item]) => <button key={key} onClick={() => setCategory(key)} className="rounded-2xl border border-navy-100 p-5 text-left transition hover:border-saffron-400 hover:bg-saffron-50 dark:border-navy-700 dark:hover:bg-navy-800"><span className="block font-semibold">{item.label}</span><span className="mt-2 block text-xs leading-5 text-navy-500 dark:text-navy-200">{item.description}</span></button>)}</div></section> : meta && <form onSubmit={submit} className="space-y-6">
      <section className="surface p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">{meta.label}</h2><p className="mt-1 text-xs text-navy-500 dark:text-navy-200">{meta.description}</p></div>{!editId && <button type="button" onClick={() => setCategory('')} className="min-h-11 text-sm font-semibold text-saffron-700 dark:text-saffron-300">Change category</button>}</div>
      </section>
      <section className="surface space-y-5 p-5 sm:p-7"><h2 className="text-lg font-bold">2. Post information</h2><CoreFields form={form} set={set} /><details className="rounded-xl border border-navy-100 p-4 dark:border-navy-700"><summary className="cursor-pointer text-sm font-semibold">Post URL · {slug || 'generated from your title'}</summary><div className="mt-4"><Field label="URL slug" hint="lowercase letters, numbers, and hyphens"><input className={inputCls} value={slug} disabled={!!editId} onChange={event => { setSlug(slugify(event.target.value)); setSlugManual(true); setDirty(true); }} maxLength={180} /><p className="mt-2 break-all text-xs text-navy-500 dark:text-navy-200">/{category}/{slug || 'your-post-title'}</p></Field></div></details></section>
      <section className="surface space-y-5 p-5 sm:p-7"><h2 className="text-lg font-bold">{meta.label} details</h2>{meta.template === 'jobs' && <JobsFields form={form} set={set} />}{meta.template === 'results' && <ResultsFields form={form} set={set} />}{meta.template === 'admit-card' && <AdmitCardFields form={form} set={set} />}{meta.template === 'answer-key' && <AnswerKeyFields form={form} set={set} />}{meta.template === 'yojana' && <YojanaFields form={form} set={set} />}{meta.template === 'admission' && <AcademicFields form={form} set={set} />}{meta.template === 'scholarship' && <AcademicFields form={form} set={set} scholarship />}{meta.template === 'documents' && <DocumentFields form={form} set={set} />}{meta.template === 'simple' && <SimpleFields form={form} set={set} />}</section>
      {["jobs", "10th-iti"].includes(category) && <JobSearchFields form={form} set={set} />}
      <section className="surface space-y-3 p-5 sm:p-7"><h2 className="font-bold">Additional links</h2>{extraLinks.map((link, index) => <div key={index} className="flex flex-wrap gap-2"><input aria-label="Link title" className={`${inputCls} flex-1`} placeholder="Link title" value={link.title} onChange={e => { setDirty(true); setExtraLinks(current => current.map((item, i) => i === index ? {...item, title: e.target.value} : item)); }} /><input aria-label="Link URL" type="url" className={`${inputCls} flex-1`} placeholder="https://..." value={link.url} onChange={e => { setDirty(true); setExtraLinks(current => current.map((item, i) => i === index ? {...item, url: e.target.value} : item)); }} /><button type="button" onClick={() => { setDirty(true); setExtraLinks(current => current.filter((_, i) => i !== index)); }}>Remove</button></div>)}<button type="button" className="min-h-11 font-semibold text-saffron-700" onClick={() => { setDirty(true); setExtraLinks(current => [...current, {title:'', url:''}]); }}>+ Add link</button></section>
      <details className="surface space-y-5 p-5 sm:p-7"><summary className="cursor-pointer text-lg font-bold">Additional details & custom sections <span className="text-xs font-normal text-navy-500">Optional</span></summary><p className="text-sm text-navy-500">Optional: fill only what the official notice confirms. Empty sections are omitted.</p><div className="grid gap-5 sm:grid-cols-2">{recruitmentFields.filter(([key]) => !['physicalStandards', 'physicalTests'].includes(key)).map(([key, label]) => <Field key={key} label={label}><textarea className={textareaCls} value={form[key] ?? ''} maxLength={5000} placeholder={`Enter ${label.toLowerCase()}`} onChange={event => set(key, event.target.value)} /></Field>)}</div>
      <h3 className="font-semibold">Custom sections</h3>{Object.keys(form).filter(key => key.startsWith('customTitle.')).map(key => <div key={key} className="grid gap-3 rounded-xl border border-navy-100 p-4"><Field label="Section title"><input className={inputCls} value={form[key]} onChange={event => set(key, event.target.value)} /></Field><RichTextField label="Section content" value={form[key.replace('customTitle.', 'customValue.')] ?? ''} onChange={value => set(key.replace('customTitle.', 'customValue.'), value)} /><button type="button" onClick={() => { setDirty(true); setForm(current => { const next = {...current}; delete next[key]; delete next[key.replace('customTitle.', 'customValue.')]; return next; }); }}>Remove section</button></div>)}<button type="button" className="min-h-11 font-semibold text-saffron-700" onClick={() => set(`customTitle.${crypto.randomUUID()}`, '')}>+ Add section</button></details>
      <section className="surface space-y-6 p-5 sm:p-7"><h2 className="text-lg font-bold">Vacancies & physical requirements</h2><p className="text-sm text-navy-500">Open only the sections that apply to this recruitment.</p>{([
        ['vacancyDetails', 'Post-wise vacancies', ['Post', 'Category', 'Vacancies', 'Qualification']],
        ['physicalStandards', 'Physical standards', ['Gender / category', 'Height', 'Chest', 'Weight']],
        ['physicalTests', 'Physical efficiency tests', ['Gender / category', 'Test / distance', 'Time limit']],
      ] as [string, string, string[]][]).map(([key, title, columns]) => <RecruitmentTable key={key} title={title} columns={columns} value={form[key] ?? ''} onChange={value => set(key, value)} />)}</section>
      <section className="surface p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Ready for review?</h2><p className="mt-1 text-xs leading-5 text-navy-500 dark:text-navy-200">Check dates, eligibility, and links against the official source.</p></div><button type="button" onClick={() => setPreview(value => !value)} aria-expanded={preview} className="min-h-11 rounded-xl border border-navy-200 px-4 text-sm font-semibold dark:border-navy-700">{preview ? 'Hide preview' : 'Preview post'}</button></div>{preview && <div className="mt-5 border-t border-navy-100 pt-5 dark:border-navy-700"><h2 className="mb-5 text-2xl font-bold">{form.titleEn || 'Your post title'}</h2><Markdown>{templatePreview}</Markdown></div>}{error && <p role="alert" className="mt-4 text-sm text-rose-700 dark:text-rose-300">{error}</p>}<button type="submit" disabled={pending} className="mt-5 min-h-12 w-full rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800 dark:bg-saffron-600">{pending ? 'Saving draft…' : 'Save draft'}</button><p className="mt-3 text-center text-xs text-navy-500 dark:text-navy-200">{access.isOwner ? 'Saving creates a draft. You can publish it directly from the workspace without a separate reviewer.' : 'Saving creates a draft. It will appear publicly after review and publication.'}</p></section>
    </form>}
  </div>;
}
