import { toPostPreview } from "@/lib/post-preview";
import { PostDetail } from "@/components/post/PostDetail";
import { getPublicPosts } from "@/lib/public-posts";
import { getRelated, isCategory } from "@/lib/filters";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { postMetadata, postStructuredData } from "@/lib/seo";
import { JsonLd } from "@/components/shared/JsonLd";
import { PublishedJob } from "@/components/post/PublishedJob";

export const revalidate = 60;

type Params = Promise<{ category: string; slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { category, slug } = await params;
  if (!isCategory(category)) notFound();
  const [post] = await getPublicPosts(category, slug, 1);
  if (!post) notFound();
  return postMetadata(post);
}

export default async function PostPage({ params }: { params: Params }) {
  const { category, slug } = await params;
  if (!isCategory(category)) notFound();
  const [[post], posts] = await Promise.all([
    getPublicPosts(category, slug, 1),
    getPublicPosts(category, undefined, 8),
  ]);
  if (!post) notFound();
  if (post.jobContent) return <><JsonLd data={postStructuredData(post)} /><PublishedJob post={post} related={getRelated(posts, post).map(toPostPreview)} /></>;
  return <><JsonLd data={postStructuredData(post)} /><PostDetail post={post} related={getRelated(posts, post).map(toPostPreview)} /></>;
}
