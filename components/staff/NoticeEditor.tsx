"use client";

import { useSession } from "@/lib/session";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";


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
        {hint && <span className="ml-1 font-normal text-navy-500">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-navy-200 px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950 dark:text-white";
const textareaCls = inputCls + " min-h-[80px] resize-y";


type CategoryMeta = {
  label: string;
  description: string;
  template: "jobs" | "results" | "admit-card" | "answer-key" | "yojana" | "simple";
};

const CATEGORIES: Record<string, CategoryMeta> = {
  jobs: { label: "Jobs", description: "Government job recruitment notices", template: "jobs" },
  results: { label: "Results", description: "Exam results and merit lists", template: "results" },
  "admit-card": { label: "Admit Card", description: "Hall ticket download notices", template: "admit-card" },
  "answer-key": { label: "Answer Key", description: "Provisional / final answer keys", template: "answer-key" },
  admission: { label: "Admission", description: "College / university admissions", template: "jobs" },
  scholarship: { label: "Scholarship", description: "Scholarship schemes and applications", template: "jobs" },
  syllabus: { label: "Syllabus", description: "Official exam syllabus", template: "simple" },
  important: { label: "Important", description: "Important notices and circulars", template: "simple" },
  yojana: { label: "Yojana", description: "Government scheme guides", template: "yojana" },
  documents: { label: "Documents", description: "Document-related notices", template: "simple" },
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
          placeholder="e.g. SSC CGL 2025 Recruitment"
        />
      </Field>
      <Field label="Title (Hindi)" hint="optional">
        <input
          className={inputCls}
          value={form.titleHi ?? ""}
          onChange={e => set("titleHi", e.target.value)}
          placeholder="हिंदी शीर्षक"
        />
      </Field>
      <Field label="Summary" hint="required — 1–3 sentences about the notice">
        <textarea
          className={textareaCls}
          value={form.summary ?? ""}
          onChange={e => set("summary", e.target.value)}
          placeholder="Brief description of this notice..."
        />
      </Field>
      <Field label="Official URL" hint="required — must start with https://">
        <input
          className={inputCls}
          type="url"
          value={form.officialUrl ?? ""}
          onChange={e => set("officialUrl", e.target.value)}
          placeholder="https://ssc.gov.in/..."
        />
      </Field>
      <Field label="Source / Notification URL" hint="PDF or notification page">
        <input
          className={inputCls}
          type="url"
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
      <Field label="Eligibility (English)" hint="required">
        <textarea className={textareaCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="B.Sc. / B.Tech in relevant discipline..." />
      </Field>
      <Field label="Eligibility (Hindi)" hint="optional">
        <textarea className={textareaCls} value={form.eligibilityHi ?? ""} onChange={e => set("eligibilityHi", e.target.value)} placeholder="संबंधित विषय में बी.एससी / बी.टेक…" />
      </Field>
      <Field label="How to apply (English)" hint="paragraph or numbered steps">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Visit the official website. Click on the Apply Online link..." />
      </Field>
      <Field label="How to apply (Hindi)" hint="optional">
        <textarea className={textareaCls} value={form.howToHi ?? ""} onChange={e => set("howToHi", e.target.value)} placeholder="आधिकारिक वेबसाइट पर जाएँ…" />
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
      <Field label="Eligibility / post name (English)">
        <input className={inputCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="CGL Tier-I 2024" />
      </Field>
      <Field label="How to check result (English)">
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
      <Field label="Exam / post name (English)">
        <input className={inputCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="SSC CGL 2024 Tier-I" />
      </Field>
      <Field label="How to download (English)">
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
      <Field label="Exam / post name (English)">
        <input className={inputCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="SSC CGL 2024 Tier-I" />
      </Field>
      <Field label="How to view / raise objection (English)">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Go to official site. Download the PDF answer key..." />
      </Field>
    </>
  );
}

function YojanaFields({ form, set }: { form: Record<string, string>; set: (k: string, v: string) => void }) {
  return (
    <>
      <Field label="Scheme name (Hindi)" hint="optional">
        <input className={inputCls} value={form.titleHi ?? ""} onChange={e => set("titleHi", e.target.value)} placeholder="पीएम सूर्य घर: मुफ्त बिजली योजना" />
      </Field>
      <Field label="Benefit (English)" hint="e.g. Subsidy up to ₹78,000">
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
      <Field label="Eligibility details (English)" hint="full paragraph">
        <textarea className={textareaCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="Must be an Indian household..." />
      </Field>
      <Field label="How to apply / steps (English)">
        <textarea className={textareaCls} value={form.howToEn ?? ""} onChange={e => set("howToEn", e.target.value)} placeholder="Register on the official portal..." />
      </Field>
    </>
  );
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
      <Field label="Eligibility / details (English)">
        <textarea className={textareaCls} value={form.eligibilityEn ?? ""} onChange={e => set("eligibilityEn", e.target.value)} placeholder="Who this notice applies to..." />
      </Field>
      <Field label="How to apply / action (English)">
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
  if (form.titleHi) content.titleHi = form.titleHi;
  if (form.examBody) content.examBody = form.examBody;
  if (form.state) content.state = form.state;
  if (form.qualification) content.qualification = form.qualification;
  if (form.vacancies) content.vacancies = Number(form.vacancies);
  if (Object.keys(dates).length) content.dates = dates;
  if (form.fee) content.fee = form.fee;
  if (form.ageLimit) content.ageLimit = form.ageLimit;
  if (form.eligibilityEn) content.eligibilityEn = form.eligibilityEn;
  if (form.eligibilityHi) content.eligibilityHi = form.eligibilityHi;
  if (form.howToEn) content.howToEn = form.howToEn;
  if (form.howToHi) content.howToHi = form.howToHi;
  if (form.benefit) content.benefit = form.benefit;
  if (form.beneficiaries) content.beneficiaries = form.beneficiaries;
  return content;
}


export function NoticeEditor({ editId }: { editId?: string }) {
  const { user, loading } = useSession();
  const router = useRouter();

  const [version, setVersion] = useState<number | null>(null);
  const [category, setCategory] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({
    examBody: "Other",
    state: "All India",
    qualification: "any",
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/staff/new");
  }, [user, loading, router]);

  function set(k: string, v: string) {
    setForm(prev => ({ ...prev, [k]: v }));
    if (k === "titleEn" && !slugManual) {
      setSlug(slugify(v));
    }
  }

  useEffect(() => {
    if (!editId || !user) return;
    const controller = new AbortController();
    fetch(`/api/v1/staff/notices/${encodeURIComponent(editId)}`, {signal:controller.signal,cache:'no-store'})
      .then(async response => {if(!response.ok)throw new Error('Unable to open this notice. Check your access.');return response.json();})
      .then(data => {
        const values: Record<string,string> = {};
        for (const [key,value] of Object.entries(data.content)) {
          if(key==='dates' && value && typeof value==='object') for(const [date,day] of Object.entries(value)) values[`dates.${date}`]=String(day);
          else if(value!==null && typeof value!=='object') values[key]=String(value);
        }
        setForm(values);setCategory(data.category);setSlug(data.slug);setSlugManual(true);setVersion(data.version);
      }).catch(error => {if(!controller.signal.aborted)setError(error.message);});
    return ()=>controller.abort();
  },[editId,user]);

  const meta = category ? CATEGORIES[category] : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!category) { setError("Choose a category"); return; }
    if (!slug) { setError("Slug is required"); return; }
    if (!form.titleEn) { setError("English title is required"); return; }
    if (!form.officialUrl) { setError("Official URL is required"); return; }

    setPending(true); setError("");
    try {
      const content = buildContent(form);
      const res = await fetch(editId ? `/api/v1/staff/notices/${encodeURIComponent(editId)}` : "/api/v1/staff/notices", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editId ? {version,content} : { category, slug, content }),
      });
      const body = await res.json() as { id?: string; error?: string };
      if (!res.ok) { setError(body.error ?? "Failed to create"); return; }
      router.push("/staff");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setPending(false); }
  }

  if (loading || !user) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/staff")}
          className="text-sm text-navy-500 hover:text-navy-900 dark:hover:text-white"
        >
          ← Back
        </button>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">{editId ? "Edit notice" : "New notice"}</h1>
      </div>

      {!category && (
        <div>
          <p className="mb-4 text-sm text-navy-600 dark:text-navy-200">Choose a category to see the right template:</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Object.entries(CATEGORIES).map(([key, m]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className="rounded-2xl border border-navy-100 bg-white p-4 text-left hover:border-saffron-400 dark:border-navy-800 dark:bg-navy-900"
              >
                <p className="font-semibold text-navy-900 dark:text-white">{m.label}</p>
                <p className="mt-0.5 text-xs text-navy-500">{m.description}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {category && meta && (
        <form onSubmit={submit} className="space-y-5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-sm font-semibold text-navy-700 dark:bg-navy-800 dark:text-navy-200">
              {meta.label}
            </span>
            <button
              type="button"
              disabled={!!editId}
              onClick={() => setCategory("")}
              className="text-xs text-navy-400 hover:text-navy-700"
            >
              change
            </button>
          </div>

          <Field label="URL slug" hint="auto-filled from title; edit if needed">
            <div className="flex gap-2">
              <input
                className={inputCls}
                disabled={!!editId}
                value={slug}
                onChange={e => { setSlug(slugify(e.target.value)); setSlugManual(true); }}
                placeholder="ssc-cgl-2025"
                required
              />
              {slugManual && !editId && (
                <button
                  type="button"
                  onClick={() => { setSlug(slugify(form.titleEn ?? "")); setSlugManual(false); }}
                  className="shrink-0 rounded-xl border border-navy-200 px-3 text-xs text-navy-500 dark:border-navy-700"
                >
                  Reset
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-navy-400">
              URL: /{category}/{slug || "…"}
            </p>
          </Field>

          <CoreFields form={form} set={set} />

          {meta.template === "jobs" && <JobsFields form={form} set={set} />}
          {meta.template === "results" && <ResultsFields form={form} set={set} />}
          {meta.template === "admit-card" && <AdmitCardFields form={form} set={set} />}
          {meta.template === "answer-key" && <AnswerKeyFields form={form} set={set} />}
          {meta.template === "yojana" && <YojanaFields form={form} set={set} />}
          {meta.template === "simple" && <SimpleFields form={form} set={set} />}

          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}

          <button
            type="submit"
            disabled={pending || !!editId && version===null}
            className="w-full rounded-2xl bg-navy-900 py-3 text-sm font-bold text-white dark:bg-saffron-500 dark:text-navy-950 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save as draft"}
          </button>
          <p className="text-center text-xs text-navy-400">
            Saved as draft — go back to the dashboard to submit and publish.
          </p>
        </form>
      )}
    </div>
  );
}
