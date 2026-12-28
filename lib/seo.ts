import type { Metadata } from "next";
import type { Category, Post } from "./types";
import { siteUrl } from "./site.ts";

export const categorySeo: Record<Category, { title: string; description: string }> = {
  jobs: { title: "Latest Government Jobs & Recruitment", description: "Find government recruitment notices with vacancies, eligibility, application fees, deadlines and official application links." },
  results: { title: "Government Exam Results & Merit Lists", description: "Check government exam results, merit lists, scorecard notices and official result links with next-step guidance." },
  "admit-card": { title: "Admit Cards & Exam Hall Tickets", description: "Find admit card notices, exam dates, hall ticket download steps and official download links." },
  "answer-key": { title: "Exam Answer Keys & Objection Notices", description: "Find provisional and final answer keys, response sheets, objection deadlines and official exam links." },
  syllabus: { title: "Government Exam Syllabus & Exam Patterns", description: "Explore exam syllabus notices, subject details, selection stages and official syllabus resources." },
  admission: { title: "Admissions & Application Notices", description: "Find admission notices with eligibility, important dates, application steps and official admission links." },
  scholarship: { title: "Scholarships & Student Benefits", description: "Explore scholarships, eligibility, benefits, required documents, deadlines and official application steps." },
  important: { title: "Important Government & Exam Notices", description: "Read important government and examination updates with verified details and official sources." },
  yojana: { title: "Government Schemes — Eligibility, Documents & Benefits", description: "Understand government schemes, benefits, eligibility, required documents and costs before visiting the official portal." },
  documents: { title: "Government Documents & Application Guides", description: "Find government document guides, required paperwork, fees and official application resources." },
  "10th-iti": { title: "10th Pass & ITI Recruitment Notices", description: "Find recruitment notices for 10th pass and ITI candidates with qualifications, vacancies, deadlines and official links." },
};

export function plainDescription(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`|]/g, "").replace(/\s+/g, " ").trim().slice(0, 180);
}

export function pageMetadata(title: string, description: string, path: string): Metadata {
  const url = siteUrl(path);
  const summary = plainDescription(description);
  return {
    title, description: summary, alternates: { canonical: url },
    openGraph: { title, description: summary, url, siteName: "Sharkari Guru", type: "website", images: [{ url: siteUrl("/og.png"), width: 1200, height: 630, alt: "Sharkari Guru" }] },
    twitter: { card: "summary_large_image", title, description: summary, images: [siteUrl("/og.png")] },
  };
}

export function categoryMetadata(category: Category, params: Record<string, string | string[] | undefined> = {}): Metadata {
  const { title, description } = categorySeo[category];
  const page = typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 1;
  const paged = Number.isSafeInteger(page) && page > 1;
  const filtered = Object.entries(params).some(([key, value]) => key !== "page" && Boolean(value));
  return {
    ...pageMetadata(`${title}${paged ? ` — Page ${page}` : ""}`, description, `/${category}${paged ? `?page=${page}` : ""}`),
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export function postPath(post: Pick<Post, "category" | "slug">): string {
  return `/${post.category}/${encodeURIComponent(post.slug)}`;
}

export function postMetadata(post: Post): Metadata {
  return pageMetadata(post.seoTitle || post.titleEn, post.seoDescription || post.summaryEn || post.eligibilityEn || post.titleEn, postPath(post));
}

export function breadcrumbs(category: Category, title: string, path: string) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
      { "@type": "ListItem", position: 2, name: categorySeo[category].title, item: siteUrl(`/${category}`) },
      { "@type": "ListItem", position: 3, name: title, item: siteUrl(path) },
    ],
  };
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

export function jobPostingSchema(post: Post, now = new Date()) {
  const job = post.jobPosting;
  if (!job || !["jobs", "10th-iti"].includes(post.category) || post.status === "closed" || !post.bodyMarkdown?.trim() || !/^https:\/\//.test(post.officialUrl)) return null;
  if (![job.title, job.organization, job.city, job.region].every(value => value.trim()) || !/^[A-Z]{2}$/.test(job.country)) return null;
  if (!isDate(job.datePosted) || !post.dates.last || !isDate(post.dates.last)) return null;
  // Date-only deadlines on this Indian portal remain valid through the end of the day in IST.
  const validThrough = `${post.dates.last}T23:59:59+05:30`;
  if (Date.parse(`${job.datePosted}T00:00:00+05:30`) > now.getTime() || Date.parse(validThrough) <= now.getTime()) return null;
  const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return {
    "@context": "https://schema.org", "@type": "JobPosting",
    title: job.title,
    description: `<p>${escapeHtml([post.summaryEn, post.bodyMarkdown].filter(Boolean).join("\n\n")).replace(/\n/g, "<br/>")}</p>`,
    datePosted: job.datePosted, validThrough,
    hiringOrganization: { "@type": "Organization", name: job.organization },
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: job.city, addressRegion: job.region, addressCountry: job.country } },
    url: siteUrl(postPath(post)),
  };
}

export function postStructuredData(post: Post, now = new Date()) {
  const path = postPath(post);
  const job = jobPostingSchema(post, now);
  return [
    breadcrumbs(post.category, post.titleEn, path),
    job || {
      "@context": "https://schema.org", "@type": "Article",
      headline: post.titleEn, description: plainDescription(post.summaryEn || post.eligibilityEn || post.titleEn),
      mainEntityOfPage: siteUrl(path), datePublished: post.publishedAt,
      publisher: { "@type": "Organization", name: "Sharkari Guru", url: siteUrl() },
    },
  ];
}
