// Pure content contract shared by the API, browser editor and server renderer.
// No database, browser APIs, or editor-service dependencies belong in this module.
export type RichNode = { type: string; text?: string; attrs?: Record<string, unknown>; marks?: { type: string; attrs?: Record<string, unknown> }[]; content?: RichNode[] };
export const sectionLabels = {
  overview: 'Recruitment details', fees: 'Fee details and payment', ageRelaxation: 'Age relaxation',
  qualifications: 'Educational qualifications', selection: 'Selection process', howToApply: 'How to apply',
  faqs: 'Frequently asked questions', additional: 'Additional information',
} as const;
export type SectionKey = keyof typeof sectionLabels;
export const dateLabels = { start: 'Application opens', last: 'Application closes', exam: 'Examination', result: 'Result' } as const;
export type DateKey = keyof typeof dateLabels;
export type JobContent = {
  formatVersion: 2; titleEn: string; titleHi?: string; summary: string; sourceUrl: string; officialUrl: string;
  seoTitle?: string; seoDescription?: string; examBody?: string; state?: string; qualification?: string;
  vacancies?: number; dates: Partial<Record<DateKey, string>>; dateStatus: Partial<Record<DateKey, 'tba'>>;
  jobDetails: {
    organization: string; advertisement: string; websiteUrl: string; ageMin?: number; ageMax?: number;
    vacancyRows: { role: string; category: string; count: number | null }[];
    fees: { category: string; amount: number | null }[];
  };
  richSections: Partial<Record<SectionKey, RichNode>>;
};
export const emptyDoc = (): RichNode => ({ type: 'doc', content: [{ type: 'paragraph' }] });
export function blankJobContent(): JobContent {
  return { formatVersion: 2, titleEn: '', summary: '', sourceUrl: '', officialUrl: '', dates: {}, dateStatus: {},
    examBody: 'Other', state: 'All India', qualification: 'any',
    jobDetails: { organization: '', advertisement: '', websiteUrl: '', vacancyRows: [], fees: [] }, richSections: {} };
}
// Fill only missing sections. Repeated insertion never changes existing content or structured values.
export function insertJobTemplate(value: JobContent): JobContent {
  const richSections = { ...value.richSections };
  for (const key of Object.keys(sectionLabels) as SectionKey[]) richSections[key] ??= emptyDoc();
  const dateStatus = { ...value.dateStatus };
  for (const key of Object.keys(dateLabels) as DateKey[]) if (!value.dates[key] && !dateStatus[key]) dateStatus[key] = 'tba';
  return { ...value, richSections, dateStatus };
}
export function safeLink(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048 || /[\s\u0000-\u001f\u007f]/.test(value)) return false;
  try { const url = new URL(value); return ['https:', 'http:', 'mailto:'].includes(url.protocol) && !url.username && !url.password && (url.protocol !== 'mailto:' || /^[^@]+@[^@]+$/.test(url.pathname)); } catch { return false; }
}
export function httpsLink(value: unknown): value is string { return safeLink(value) && value.startsWith('https://'); }
export function safeColor(value: unknown): value is string {
  return typeof value === 'string' && (/^#[\da-f]{6}$/i.test(value) || /^rgb\(\s*\d{1,3},\s*\d{1,3},\s*\d{1,3}\s*\)$/.test(value) && (value.match(/\d+/g) ?? []).every(n => Number(n) <= 255));
}
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const allowedKeys = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).every(key => keys.includes(key));
const integer = (value: unknown, min: number, max: number) => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const text = (value: unknown, max: number, required = false) => typeof value === 'string' && value.length <= max && (!required || !!value.trim());
const validDate = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function richTextErrors(input: unknown): string[] {
  let count = 0;
  const fail = (message: string): never => { throw new Error(message); };
  const blocks = ['paragraph', 'heading', 'bulletList', 'orderedList', 'table'];
  function visit(value: unknown, parent: string, depth: number): void {
    if (++count > 2000 || depth > 20) fail('Rich text is too complex (maximum 2,000 nodes and 20 levels).');
    if (!record(value) || !allowedKeys(value, ['type', 'text', 'attrs', 'marks', 'content'])) fail('Invalid rich-text node.');
    const n = value as RichNode;
    const allowed = parent === '' ? ['doc'] : ['doc', 'listItem', 'tableCell', 'tableHeader'].includes(parent) ? blocks : ['paragraph', 'heading'].includes(parent) ? ['text', 'hardBreak'] : ['bulletList', 'orderedList'].includes(parent) ? ['listItem'] : parent === 'table' ? ['tableRow'] : parent === 'tableRow' ? ['tableCell', 'tableHeader'] : [];
    if (!allowed.includes(n.type)) fail(`Unsupported rich-text node: ${String(n.type)}.`);
    const attrs = n.attrs ?? {};
    if (!record(attrs)) fail('Invalid node attributes.');
    const keys = n.type === 'heading' ? ['level'] : n.type === 'orderedList' ? ['start', 'type'] : ['tableCell', 'tableHeader'].includes(n.type) ? ['colspan', 'rowspan', 'colwidth'] : [];
    if (!allowedKeys(attrs, keys)) fail('Unsupported node attributes.');
    if (n.type === 'heading' && ![2, 3, 4].includes(attrs.level as number)) fail('Use heading levels 2–4.');
    if (n.type === 'orderedList' && (attrs.start !== undefined && !integer(attrs.start, 1, 10000) || attrs.type != null)) fail('Invalid numbered list.');
    if (['tableCell', 'tableHeader'].includes(n.type)) {
      if (attrs.colspan !== undefined && !integer(attrs.colspan, 1, 20) || attrs.rowspan !== undefined && !integer(attrs.rowspan, 1, 100)) fail('Invalid table cell span.');
      if (attrs.colwidth != null && (!Array.isArray(attrs.colwidth) || attrs.colwidth.length !== (attrs.colspan ?? 1) || !attrs.colwidth.every(w => integer(w, 0, 2000)))) fail('Invalid column width.');
    }
    if (n.marks !== undefined) {
      if (!['text', 'hardBreak'].includes(n.type) || !Array.isArray(n.marks) || n.marks.length > 5) fail('Invalid text marks.');
      const seen = new Set<string>();
      for (const mark of n.marks) {
        if (!record(mark) || !allowedKeys(mark, ['type', 'attrs']) || !['bold', 'italic', 'underline', 'textStyle', 'link'].includes(mark.type) || seen.has(mark.type)) fail('Unsupported or repeated text mark.');
        seen.add(mark.type);
        const a = mark.attrs ?? {};
        if (!record(a)) fail('Invalid mark attributes.');
        if (mark.type === 'link') {
          if (!allowedKeys(a, ['href', 'target', 'rel', 'class', 'title']) || !safeLink(a.href) || [a.target, a.rel, a.class, a.title].some(v => v != null && !text(v, 300))) fail('Links must use a valid HTTP, HTTPS or mailto URL.');
        } else if (mark.type === 'textStyle') {
          if (!allowedKeys(a, ['color']) || a.color != null && !safeColor(a.color)) fail('Invalid text color.');
        } else if (Object.keys(a).length) fail('Unexpected text attributes.');
      }
    }
    if (n.type === 'text') {
      if ((!text(n.text, 30000) || !n.text?.length) || n.content !== undefined) fail('Invalid text content.');
      return;
    }
    if (n.text !== undefined) fail('Only text nodes may have text.');
    if (n.content !== undefined && !Array.isArray(n.content)) fail('Invalid node content.');
    const children = n.content ?? [];
    if (n.type === 'hardBreak' && children.length) fail('A line break cannot contain content.');
    if (!['paragraph', 'heading', 'hardBreak'].includes(n.type) && !children.length) fail('Empty container in rich text.');
    if (n.type === 'listItem' && children[0]?.type !== 'paragraph') fail('List items must start with a paragraph.');
    for (const child of children) visit(child, n.type, depth + 1);
    if (n.type === 'table') {
      if (children.length > 100) fail('Tables support at most 100 rows.');
      const grid: boolean[][] = children.map(() => []);
      children.forEach((row, r) => {
        let c = 0;
        for (const cell of row.content ?? []) {
          while (grid[r]?.[c]) c++;
          const width = Number(cell.attrs?.colspan ?? 1), height = Number(cell.attrs?.rowspan ?? 1);
          if (c + width > 20 || r + height > children.length) fail('Table spans exceed its boundaries.');
          for (let y = r; y < r + height; y++) for (let x = c; x < c + width; x++) {
            if (grid[y]![x]) fail('Overlapping table cells.');
            grid[y]![x] = true;
          }
          c += width;
        }
      });
      const width = grid[0]!.length;
      if (!width || grid.some(row => row.length !== width || Array.from({ length: width }, (_, i) => row[i]).some(v => !v))) fail('Table rows must form a complete rectangle.');
    }
  }
  try { visit(input, '', 0); return []; } catch (error) { return [error instanceof Error ? error.message : 'Invalid rich text.']; }
}
export function richTextPlain(doc: RichNode | undefined): string {
  if (!doc) return '';
  return doc.type === 'text' ? doc.text ?? '' : (doc.content ?? []).map(richTextPlain).join(['paragraph', 'heading'].includes(doc.type) ? '' : '\n');
}
export function jobContentErrors(input: unknown, publish = false): string[] {
  if (!record(input)) return ['Invalid notice content.'];
  if (input.formatVersion === undefined) return ['jobDetails', 'richSections', 'dateStatus'].some(key => key in input) ? ['Rich-text notices require formatVersion 2.'] : [];
  if (input.formatVersion !== 2) return ['Unsupported notice format version.'];
  const errors: string[] = [];
  const add = (condition: boolean, message: string) => { if (!condition) errors.push(message); };
  add(!['bodyMarkdown', 'editorFields', 'fee', 'ageLimit', 'eligibilityEn', 'eligibilityHi', 'howToEn', 'howToHi', 'extraLinks'].some(key => key in input), 'Rich-text notices cannot also store legacy copies of their fields.');
  add(text(input.titleEn, 300, true) && String(input.titleEn).trim().length >= 3, 'Enter a title of 3–300 characters.');
  add(text(input.summary, 1000, true), 'Enter a short introduction (maximum 1,000 characters).');
  for (const key of ['sourceUrl', 'officialUrl']) add(httpsLink(input[key]), `${key === 'sourceUrl' ? 'Official notification' : 'Application link'} must be a valid HTTPS URL.`);
  if (input.seoTitle !== undefined) add(text(input.seoTitle, 120), 'SEO title must be at most 120 characters.');
  if (input.seoDescription !== undefined) add(text(input.seoDescription, 300), 'SEO description must be at most 300 characters.');
  const dates = record(input.dates) ? input.dates : {};
  const status = record(input.dateStatus) ? input.dateStatus : {};
  add(record(input.dates) && allowedKeys(dates, Object.keys(dateLabels)), 'Invalid important dates.');
  add(record(input.dateStatus) && allowedKeys(status, Object.keys(dateLabels)), 'Invalid date status.');
  for (const key of Object.keys(dateLabels)) {
    if (dates[key] !== undefined) add(validDate(dates[key]), `Enter a valid ${key} date, or choose To be announced.`);
    if (status[key] !== undefined) add(status[key] === 'tba' && dates[key] === undefined, `The ${key} date cannot be both known and To be announced.`);
  }
  if (dates.start && dates.last) add(String(dates.start) <= String(dates.last), 'Closing date cannot be before opening date.');
  if (input.vacancies !== undefined) add(integer(input.vacancies, 0, 10000000), 'Total vacancies must be a whole non-negative number.');
  const job = input.jobDetails;
  if (!record(job)) errors.push('Job details are required.');
  else {
    add(allowedKeys(job, ['organization', 'advertisement', 'websiteUrl', 'ageMin', 'ageMax', 'vacancyRows', 'fees']), 'Unsupported job detail fields.');
    add(text(job.organization, 300, publish), 'Enter the recruiting organization (maximum 300 characters).');
    add(text(job.advertisement, 200), 'Advertisement number must be at most 200 characters.');
    add(job.websiteUrl === '' && !publish || httpsLink(job.websiteUrl), 'Official website must be a valid HTTPS URL.');
    for (const key of ['ageMin', 'ageMax']) if (job[key] !== undefined) add(integer(job[key], 0, 100), 'Age limits must be whole numbers from 0 to 100.');
    if (typeof job.ageMin === 'number' && typeof job.ageMax === 'number') add(job.ageMin <= job.ageMax, 'Maximum age cannot be less than minimum age.');
    if (!Array.isArray(job.vacancyRows) || job.vacancyRows.length > 100) errors.push('Use at most 100 vacancy rows.');
    else {
      add(job.vacancyRows.every(row => record(row) && allowedKeys(row, ['role', 'category', 'count']) && text(row.role, 200, true) && text(row.category, 100, true) && integer(row.count, 0, 10000000)), 'Each vacancy row needs a role, category and whole non-negative count.');
      if (job.vacancyRows.length) add(input.vacancies === job.vacancyRows.reduce((sum, row) => sum + (record(row) && typeof row.count === 'number' ? row.count : 0), 0), 'Total vacancies must match the vacancy breakdown.');
    }
    add(Array.isArray(job.fees) && job.fees.length <= 30 && job.fees.every(row => record(row) && allowedKeys(row, ['category', 'amount']) && text(row.category, 100, true) && typeof row.amount === 'number' && Number.isFinite(row.amount) && row.amount >= 0 && row.amount <= 1000000 && Math.abs(row.amount * 100 - Math.round(row.amount * 100)) < 1e-7), 'Each fee needs a category and a non-negative INR amount with up to two decimals.');
  }
  if (!record(input.richSections) || !allowedKeys(input.richSections, Object.keys(sectionLabels))) errors.push('Invalid descriptive sections.');
  else for (const [key, value] of Object.entries(input.richSections)) errors.push(...richTextErrors(value).map(error => `${sectionLabels[key as SectionKey]}: ${error}`));
  if (publish && record(input.richSections)) for (const key of ['qualifications', 'selection', 'howToApply'] as const) {
    if (!richTextErrors(input.richSections[key]).length) add(!!richTextPlain(input.richSections[key] as RichNode).trim(), `Add ${sectionLabels[key].toLowerCase()} before submitting for review.`);
    else if (!input.richSections[key]) errors.push(`Add ${sectionLabels[key].toLowerCase()} before submitting for review.`);
  }
  add(JSON.stringify(input).length <= 110000, 'The post is too large. Keep content under 110,000 characters.');
  return errors;
}
export function isJobContent(input: unknown): input is JobContent { return record(input) && input.formatVersion === 2 && jobContentErrors(input).length === 0; }
