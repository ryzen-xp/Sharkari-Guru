import { cache } from 'react';
import { isJobContent } from '@/api/src/job-content';
import { sortByPublished } from '@/lib/filters';
import { CATEGORIES, EXAM_BODIES, INDIAN_STATES, QUALIFICATIONS, type Post, type Category } from '@/lib/types';

type PublishedNotice = { id: string; category: Category; slug: string; published_at: string; created_at: string; content: Record<string, unknown> };
export function toPublicPost(notice: PublishedNotice): Post {
  const content = notice.content;
  const jobContent = isJobContent(content) ? content : undefined;
  const editor = content.editorFields && typeof content.editorFields === 'object' ? content.editorFields as Record<string, unknown> : {};
  const editorText = (key: string) => typeof editor[key] === 'string' ? (editor[key] as string).trim() : '';
  const text = (key: string, fallback = '') => typeof content[key] === 'string' ? content[key] as string : fallback;
  const choice = <T extends string>(values: readonly T[], value: string, fallback: T): T => values.includes(value as T) ? value as T : fallback;
  return {
    id: notice.id, category: notice.category, slug: notice.slug,
    jobContent,
    seoTitle: text('seoTitle') || undefined, seoDescription: text('seoDescription') || undefined,
    organizationEn: jobContent?.jobDetails.organization || editorText('organization') || undefined,
    jobPosting: editorText('jobSeoEnabled') === 'true' && ['jobs', '10th-iti'].includes(notice.category) ? {
      title: editorText('jobTitle'), organization: editorText('organization'), datePosted: editorText('jobDatePosted'),
      city: editorText('jobCity'), region: editorText('jobRegion'), country: editorText('jobCountry').toUpperCase(),
    } : undefined,
    titleEn: text('titleEn'), titleHi: text('titleHi') || text('titleEn'),
    summaryEn: text('summary'), summaryHi: text('summary'),
    examBody: choice(EXAM_BODIES, text('examBody'), 'Other'),
    state: choice(INDIAN_STATES, text('state'), 'All India'),
    qualification: choice(QUALIFICATIONS, text('qualification'), 'any'),
    vacancies: typeof content.vacancies === 'number' ? content.vacancies : null,
    dates: content.dates && typeof content.dates === 'object' ? content.dates as Post['dates'] : {},
    fee: text('fee'), ageLimit: text('ageLimit'),
    eligibilityEn: text('eligibilityEn'), eligibilityHi: text('eligibilityHi') || text('eligibilityEn'),
    howToEn: text('howToEn'), howToHi: text('howToHi') || text('howToEn'),
    officialUrl: text('officialUrl'), sourceUrl: text('sourceUrl'),
    publishedAt: notice.published_at, createdAt: notice.created_at,
    bodyMarkdown: text('bodyMarkdown') || (['yojana', 'scholarship', 'admission', 'documents'].includes(notice.category) ? [
      text('benefit') && `## Details / benefits\n${text('benefit')}`,
      text('beneficiaries') && `## Who can apply\n${text('beneficiaries')}`,
      text('eligibilityEn') && `## Eligibility\n${text('eligibilityEn')}`,
      text('requiredDocuments') && `## Required documents\n${text('requiredDocuments')}`,
      text('fee') && `## Fee\n${text('fee')}`,
      content.dates && `## Important dates\n${Object.entries(content.dates as Record<string, string>).map(([key, value]) => `- **${key}:** ${value}`).join('\n')}`,
      text('howToEn') && `## How to apply\n${text('howToEn')}`,
    ].filter(Boolean).join('\n\n') : ''),
    status: notice.category === 'results' ? 'result-out' : 'open',
    links: [{ labelEn: 'Official notification', labelHi: 'Official notification', href: text('sourceUrl') }, ...(Array.isArray(content.extraLinks) ? content.extraLinks.filter((link): link is {title: string; url: string} => typeof link?.title === 'string' && typeof link?.url === 'string').map(link => ({ labelEn: link.title, labelHi: link.title, href: link.url })) : [])],
  };
}

// Cache public responses across requests; refresh stale content in the background after 60 seconds.
export const getPublicPosts = cache(async (category?: Category, slug?: string, limit?: number, search?: string): Promise<Post[]> => {
  const origin = process.env.API_ORIGIN;
  if (!origin) return [];
  const posts: Post[] = [];
  const pageSize = Math.min(limit ?? 100, 100);
  for (let offset = 0; ; offset += pageSize) {
    const url = new URL('/api/v1/notices', origin);
    url.searchParams.set('limit', String(pageSize));
    url.searchParams.set('offset', String(offset));
    if (category) url.searchParams.set('category', category);
    if (slug) url.searchParams.set('slug', slug);
    if (search) url.searchParams.set('q', search.slice(0, 200));
    const response = await fetch(url, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Published posts are temporarily unavailable. Please try again.');
    const { items } = await response.json() as { items: PublishedNotice[] };
    posts.push(...items.filter(item => CATEGORIES.includes(item.category)).map(toPublicPost));
    if (items.length < pageSize || (limit !== undefined && posts.length >= limit)) break;
  }
  return (search ? posts : posts.sort(sortByPublished)).slice(0, limit);
});
