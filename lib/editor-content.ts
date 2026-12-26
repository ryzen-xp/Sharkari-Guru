export const recruitmentFields = [
  ['organization', 'Recruiting organization'], ['advertisement', 'Advertisement number'],
  ['payScale', 'Salary / pay level'], ['jobLocation', 'Job location'], ['employmentType', 'Employment type'],
  ['feeDeadline', 'Fee payment deadline'], ['correctionDates', 'Correction window'], ['admitDate', 'Admit card availability'],
  ['ageAsOn', 'Age calculated as of'], ['ageRelaxation', 'Age relaxation'], ['paymentModes', 'Payment methods'], ['refund', 'Fee refund rules'],
  ['physicalStandards', 'Physical standards — category, gender, height, chest, weight'],
  ['physicalTests', 'Physical tests — category, distance, time'], ['examPattern', 'Exam pattern and syllabus'],
  ['reservation', 'Reservation / category conditions'], ['faq', 'Questions and answers'],
] as const;

export function renderEditorContent(form: Record<string, string>) {
  const section = (title: string, value?: string) => { const clean = cleanEmptyColumns(value ?? ''); return clean.trim() ? `## ${title}\n\n${clean.trim()}` : ''; };
  return [
    section('Important dates', Object.entries(form).filter(([key, value]) => key.startsWith('dates.') && value).map(([key, value]) => `- ${key.slice(6)}: ${value}`).join('\n')),
    section('Total vacancies', form.vacancies), section('Application fee', [form.fee, ...['General', 'OBC', 'SC/ST'].map(key => form[`fee.${key}`]?.trim() ? `${key}: ${form[`fee.${key}`]}` : '')].filter(Boolean).join('\n\n')),
    section('Age limit', form.ageLimit), section('Eligibility', form.eligibilityEn), section('Vacancy breakdown', form.vacancyDetails),
    ...recruitmentFields.map(([key, label]) => section(label, form[key])),
    section('Selection process', form.selectionProcess), section('Required documents', form.requiredDocuments),
    section('Benefits', form.benefit), section('Who can apply', form.beneficiaries), section('How to apply', form.howToEn),
    ...Object.keys(form).filter(key => key.startsWith('customTitle.')).map(key => section(form[key], form[key.replace('customTitle.', 'customValue.')])),
    cleanEmptyColumns(form.bodyMarkdown ?? '').trim(),
  ].filter(Boolean).join('\n\n');
}

export function cleanEmptyColumns(value: string): string {
  return value.replace(/(?:^\|[^\n]*\|\s*$\n?)+/gm, table => {
    const rows = table.trim().split('\n').map(line => line.trim().split('|').slice(1, -1).map(cell => cell.trim()));
    if (rows.length < 2 || !rows[1].every(cell => /^:?-{3,}:?$/.test(cell))) return table;
    const data = rows.slice(2).filter(row => row.some(cell => cell.trim()));
    const columns = rows[0].map((_, index) => index).filter(index => data.some(row => row[index]?.trim()));
    if (!columns.length) return '';
    return [rows[0], rows[1], ...data].map(row => `| ${columns.map(index => row[index] ?? '').join(' | ')} |`).join('\n') + '\n';
  });
}
