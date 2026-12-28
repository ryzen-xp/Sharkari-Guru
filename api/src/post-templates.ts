import * as z from 'zod/v4';
import { categories } from './content-schema.ts';

export const categorySchema = z.enum(categories as [string, ...string[]]);
const text = z.string().trim().min(1).max(10000);
const https = z.string().max(2048).url().startsWith('https://');
export const templateInput = z.object({
  category: categorySchema,
  slug: z.string().max(180).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string().trim().min(3).max(300), summary: text,
  officialUrl: https, sourceUrl: https,
  fields: z.object({
    organization: text.optional(), advertisement: text.optional(), eligibility: text.optional(),
    ageLimit: text.optional(), ageRelaxation: text.optional(), fees: text.optional(),
    selectionProcess: text.optional(), applicationSteps: text.optional(), requiredDocuments: text.optional(),
    payScale: text.optional(), benefit: text.optional(), beneficiaries: text.optional(),
    examDetails: text.optional(), releaseStatus: text.optional(), objectionProcess: text.optional(),
    nextSteps: text.optional(), syllabus: text.optional(),
  }).strict(),
  dates: z.object({ start: z.iso.date().optional(), last: z.iso.date().optional(), exam: z.iso.date().optional(), result: z.iso.date().optional() }).strict().optional(),
  vacancies: z.number().int().nonnegative().optional(),
  tables: z.array(z.object({ title: z.string().trim().min(1).max(120), columns: z.array(z.string().trim().min(1).max(100)).min(1).max(15), rows: z.array(z.array(z.string().max(2000))).min(1).max(100) }).strict()).max(10).optional(),
  extraSections: z.array(z.object({ title: z.string().trim().min(1).max(120), value: text }).strict()).max(15).optional(),
  links: z.array(z.object({ title: z.string().trim().min(1).max(120), url: https }).strict()).max(30).optional(),
  previewOnly: z.boolean().optional().describe('Return the assembled article without saving, for a final content check.'),
}).strict();

export const templateFields: Record<string, string[]> = {
  jobs: ['organization', 'advertisement', 'eligibility', 'ageLimit', 'ageRelaxation', 'fees', 'selectionProcess', 'applicationSteps', 'requiredDocuments', 'payScale'],
  results: ['organization', 'examDetails', 'releaseStatus', 'applicationSteps', 'nextSteps'],
  'answer-key': ['organization', 'examDetails', 'releaseStatus', 'objectionProcess', 'fees', 'applicationSteps'],
  'admit-card': ['organization', 'examDetails', 'releaseStatus', 'applicationSteps', 'requiredDocuments'],
  admission: ['organization', 'eligibility', 'fees', 'selectionProcess', 'applicationSteps', 'requiredDocuments'],
  scholarship: ['organization', 'eligibility', 'benefit', 'applicationSteps', 'requiredDocuments'],
  yojana: ['organization', 'beneficiaries', 'benefit', 'eligibility', 'applicationSteps', 'requiredDocuments'],
  syllabus: ['organization', 'examDetails', 'syllabus'],
  documents: ['organization', 'eligibility', 'fees', 'requiredDocuments', 'applicationSteps'],
  important: ['organization', 'examDetails', 'nextSteps'],
};
templateFields['10th-iti'] = templateFields.jobs!;

const names: Record<string, string> = { organization: 'Organization', advertisement: 'Advertisement number', eligibility: 'Eligibility', ageLimit: 'Age limit', ageRelaxation: 'Age relaxation', fees: 'Application fees', selectionProcess: 'Selection process', applicationSteps: 'How to apply / access', requiredDocuments: 'Required documents', payScale: 'Pay scale', benefit: 'Benefits', beneficiaries: 'Who can apply', examDetails: 'Exam details', releaseStatus: 'Release status', objectionProcess: 'Objection process', nextSteps: 'Next steps', syllabus: 'Syllabus' };

export function assembleTemplate(input: z.infer<typeof templateInput>) {
  const editorFields: Record<string, string> = { titleEn: input.title, summary: input.summary, officialUrl: input.officialUrl, sourceUrl: input.sourceUrl };
  const content: Record<string, unknown> = { ...editorFields };
  const sections: string[] = [];
  const section = (title: string, value: string) => sections.push(`## ${title}\n\n${value}`);
  let custom = 0;
  const addCustom = (title: string, value: string) => { editorFields[`customTitle.${custom}`] = title; editorFields[`customValue.${custom++}`] = value; };
  const map: Record<string, string> = { eligibility: 'eligibilityEn', fees: 'fee', applicationSteps: 'howToEn' };
  for (const [key, value] of Object.entries(input.fields)) {
    if (!value?.trim()) continue;
    const title = names[key] ?? key;
    section(title, value);
    if (['examDetails', 'releaseStatus', 'objectionProcess', 'nextSteps', 'syllabus'].includes(key)) addCustom(title, value);
    else editorFields[map[key] ?? key] = value;
    if (['eligibility', 'fees', 'applicationSteps', 'ageLimit', 'requiredDocuments', 'benefit', 'beneficiaries'].includes(key)) content[map[key] ?? key] = value;
  }
  if (input.dates && Object.keys(input.dates).length) {
    content.dates = input.dates;
    const dateLabels: Record<string, string> = { start: 'Applications / access opens', last: 'Deadline', exam: 'Exam', result: 'Result' };
    section('Important dates', Object.entries(input.dates).filter((entry): entry is [string, string] => typeof entry[1] === 'string').map(([key, day]) => { editorFields[`dates.${key}`] = day; return `- ${dateLabels[key]}: ${day}`; }).join('\n'));
  }
  if (input.vacancies !== undefined) { content.vacancies = input.vacancies; editorFields.vacancies = String(input.vacancies); section('Total vacancies', String(input.vacancies)); }
  for (const table of input.tables ?? []) {
    if (table.rows.some(row => row.length !== table.columns.length)) throw new Error(`Table "${table.title}" must have one cell per column in every row.`);
    const rows = table.rows.filter(row => row.some(cell => cell.trim()));
    const indices = table.columns.map((_, index) => index).filter(index => rows.some(row => row[index]?.trim()));
    if (!indices.length) continue;
    const line = (row: string[]) => `| ${indices.map(index => (row[index] ?? '').replaceAll('|', '/').replaceAll('\n', ' ')).join(' | ')} |`;
    const value = [line(table.columns), line(table.columns.map(() => '---')), ...rows.map(line)].join('\n');
    section(table.title, value); addCustom(table.title, value);
  }
  for (const extra of input.extraSections ?? []) { section(extra.title, extra.value); addCustom(extra.title, extra.value); }
  const links = input.links ?? [];
  section('Official links', [{ title: 'Official notice', url: input.sourceUrl }, ...links].map(link => `- [${link.title.replace(/[\[\]]/g, '')}](${link.url.replaceAll('(', '%28').replaceAll(')', '%29')})`).join('\n'));
  content.extraLinks = links;
  content.editorFields = editorFields;
  content.bodyMarkdown = sections.join('\n\n');
  return content;
}
