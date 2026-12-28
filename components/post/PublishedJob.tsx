import Link from 'next/link';
import { JobArticle } from '@/components/post/JobArticle';
import { SaveButton } from '@/components/shared/SaveButton';
import { ShareButtons } from '@/components/shared/ShareButtons';
import { postPath } from '@/lib/seo';
import type { Post } from '@/lib/types';

// Server component: the article is fully rendered without loading Tiptap or requiring JavaScript.
export function PublishedJob({ post, related = [] }: { post: Post; related?: Post[] }) {
  if (!post.jobContent) return null;
  return <div className="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8">
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap gap-2 text-sm"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href={`/${post.category}`}>Recruitment notices</Link></nav>
    <p className="mb-3 text-sm">Published: <time dateTime={post.publishedAt}>{post.publishedAt.slice(0, 10)}</time></p>
    <JobArticle content={post.jobContent} />
    <div className="mt-6 flex flex-wrap gap-3"><SaveButton id={post.id} /><ShareButtons title={post.titleEn} path={postPath(post)} /></div>
    {related.length > 0 && <section className="mt-8"><h2 className="text-xl font-bold">Related notices</h2><ul className="mt-3 space-y-2">{related.map(item => <li key={item.id}><Link href={postPath(item)} className="underline">{item.titleEn}</Link></li>)}</ul></section>}
  </div>;
}
