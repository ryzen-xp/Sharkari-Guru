import { cache } from 'react';
import { posts as samplePosts } from '@/data/posts';
import { sortByPublished } from '@/lib/filters';
import { CATEGORIES, EXAM_BODIES, INDIAN_STATES, QUALIFICATIONS, type Post, type Category } from '@/lib/types';

type PublishedNotice = { id: string; category: Category; slug: string; published_at: string; created_at: string; content: Record<string, unknown> };
export function toPublicPost(notice: PublishedNotice): Post {
  const content = notice.content;
  const text = (key: string, fallback = '') => typeof content[key] === 'string' ? content[key] as string : fallback;
  const choice = <T extends string>(values: readonly T[], value: string, fallback: T): T => values.includes(value as T) ? value as T : fallback;
  return {
    id: notice.id, category: notice.category, slug: notice.slug,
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
export const getPublicPosts = cache(async (category?: Category, slug?: string): Promise<Post[]> => {
  const origin = process.env.API_ORIGIN;
  if (!origin) return samplePosts.filter(post => (!category || post.category === category) && (!slug || post.slug === slug)).sort(sortByPublished);
  const posts: Post[] = [];
  for (let offset = 0; ; offset += 100) {
    const url = new URL('/api/v1/notices', origin);
    url.searchParams.set('limit', '100');
    url.searchParams.set('offset', String(offset));
    if (category) url.searchParams.set('category', category);
    if (slug) url.searchParams.set('slug', slug);
    const response = await fetch(url, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Published posts are temporarily unavailable. Please try again.');
    const { items } = await response.json() as { items: PublishedNotice[] };
    posts.push(...items.filter(item => CATEGORIES.includes(item.category)).map(toPublicPost));
    if (items.length < 100) break;
  }
  return posts.sort(sortByPublished);
});
