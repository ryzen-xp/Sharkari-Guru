import type { ReactNode } from 'react';
import { dateLabels, sectionLabels, richTextPlain, httpsLink, type JobContent, type SectionKey, type DateKey } from '@/api/src/job-content';
import { RichText } from '@/components/shared/RichText';

function Table({ caption, headers, rows }: { caption: string; headers: string[]; rows: ReactNode[][] }) {
  return <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto"><table><caption className="sr-only">{caption}</caption><thead><tr>{headers.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => j === 0 ? <th scope="row" key={j}>{cell}</th> : <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>;
}
export function JobArticle({ content, preview = false }: { content: JobContent; preview?: boolean }) {
  const j = content.jobDetails;
  const section = (key: SectionKey) => {
    const doc = content.richSections[key];
    if (!doc || !richTextPlain(doc).trim()) return preview ? <section key={key}><h2>{sectionLabels[key]}</h2><p className="text-navy-500">No details entered yet.</p></section> : null;
    return <section key={key}><h2>{sectionLabels[key]}</h2><RichText value={doc} /></section>;
  };
  const dates = (Object.keys(dateLabels) as DateKey[]).filter(key => content.dates[key] || content.dateStatus[key]).map(key => [dateLabels[key], content.dates[key] ? <time dateTime={content.dates[key]} key={key}>{content.dates[key]}</time> : 'To be announced']);
  const links = [['Apply online', content.officialUrl], ['Official notification / PDF', content.sourceUrl], ['Official website', j.websiteUrl]].filter(([, url]) => httpsLink(url));
  return <article className="markdown-body rich-content job-article">
    <header><h1>{content.titleEn || (preview ? 'Your recruitment title' : '')}</h1><p>{content.summary}</p></header>
    <section><h2>Recruitment overview</h2><dl className="grid gap-3 sm:grid-cols-2">
      <div><dt className="font-semibold">Recruiting organization</dt><dd>{j.organization || 'Not specified'}</dd></div>
      {j.advertisement && <div><dt className="font-semibold">Advertisement number</dt><dd>{j.advertisement}</dd></div>}
      <div><dt className="font-semibold">Total vacancies</dt><dd>{content.vacancies ?? 'To be announced'}</dd></div>
    </dl>{section('overview')}</section>
    {dates.length > 0 && <section><h2>Important dates</h2><Table caption="Important recruitment dates" headers={['Event', 'Date']} rows={dates} /></section>}
    <section><h2>Application fees</h2>{j.fees.length ? <Table caption="Application fees in Indian rupees" headers={['Category', 'Fee (INR)']} rows={j.fees.map(fee => [fee.category, typeof fee.amount === 'number' ? `₹${fee.amount.toFixed(2)}` : 'Not entered'])} /> : <p>To be announced.</p>}{section('fees')}</section>
    <section><h2>Age limits</h2><p>{j.ageMin === undefined && j.ageMax === undefined ? 'To be announced.' : [j.ageMin !== undefined ? `Minimum: ${j.ageMin} years` : '', j.ageMax !== undefined ? `Maximum: ${j.ageMax} years` : ''].filter(Boolean).join(' · ')}</p>{section('ageRelaxation')}</section>
    {j.vacancyRows.length > 0 && <section><h2>Vacancy breakdown</h2><Table caption="Vacancies by role and category" headers={['Role', 'Category', 'Vacancies']} rows={j.vacancyRows.map(row => [row.role, row.category, row.count ?? 'Not entered'])} /></section>}
    {section('qualifications')}{section('selection')}{section('howToApply')}
    <section><h2>Important links</h2><ul>{links.map(([label, url]) => <li key={label}><a href={url} rel="noopener noreferrer">{label}</a></li>)}</ul></section>
    {section('faqs')}{section('additional')}
    <p className="text-xs">Sharkari Guru is an independent information portal. Applications are handled by the recruiting organization. Verify details using the official notice.</p>
  </article>;
}
