export const revalidate = 60;
import { getPublicPosts } from "@/lib/public-posts";
import { PostDetail } from "@/components/post/PostDetail";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SchemeDetail } from "@/components/yojana/SchemeDetail";
import { getScheme } from "@/data/yojana";
import { breadcrumbs, pageMetadata, postMetadata, postStructuredData } from "@/lib/seo";
import { JsonLd } from "@/components/shared/JsonLd";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const [post] = await getPublicPosts("yojana", slug);
  if (post) return postMetadata(post);
  const scheme = getScheme(slug);
  if (!scheme) notFound();
  return pageMetadata(`${scheme.title.en} — Eligibility, Documents & Fees`, scheme.summary.en, `/yojana/${scheme.slug}`);
}

export default async function SchemePage({ params }: Props) {
  const slug = (await params).slug;
  const [post] = await getPublicPosts("yojana", slug);
  if (post) return <><JsonLd data={postStructuredData(post)} /><PostDetail post={post} related={[]} /></>;
  const scheme = getScheme(slug);
  if (!scheme) notFound();
  return <><JsonLd data={breadcrumbs("yojana", scheme.title.en, `/yojana/${scheme.slug}`)} /><SchemeDetail scheme={scheme} /></>;
}
