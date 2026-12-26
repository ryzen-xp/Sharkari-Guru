export const dynamic = "force-dynamic";
import { getPublicPosts } from "@/lib/public-posts";
import { PostDetail } from "@/components/post/PostDetail";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SchemeDetail } from "@/components/yojana/SchemeDetail";
import { getScheme } from "@/data/yojana";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const [post] = await getPublicPosts("yojana", slug);
  if (post) return { title: post.titleEn, description: post.summaryEn };
  const scheme = getScheme(slug);
  if (!scheme) return { title: "Not found" };
  return { title: `${scheme.title.en} — Eligibility, Documents & Fees`, description: scheme.summary.en };
}

export default async function SchemePage({ params }: Props) {
  const slug = (await params).slug;
  const [post] = await getPublicPosts("yojana", slug);
  if (post) return <PostDetail post={post} related={[]} />;
  const scheme = getScheme(slug);
  if (!scheme) notFound();
  return <SchemeDetail scheme={scheme} />;
}
