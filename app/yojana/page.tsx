import { toPostPreview } from "@/lib/post-preview";
export const revalidate = 60;
import { getPublicPosts } from "@/lib/public-posts";
import { PostList } from "@/components/listing/PostList";
import type { Metadata } from "next";
import { SchemeIndex } from "@/components/yojana/SchemeDetail";
import { schemes } from "@/data/yojana";

export const metadata: Metadata = { title: "Yojana — Eligibility, Documents & Fees", description: "Understand government schemes, benefits, eligibility, required documents and costs before visiting the official portal." };

export default async function YojanaPage() {
  const posts = await getPublicPosts("yojana");
  return <>{posts.length > 0 && <section className="mx-auto max-w-6xl px-4 pt-8"><h1 className="mb-5 text-2xl font-bold">Latest scheme updates</h1><PostList posts={posts.map(toPostPreview)} /></section>}<SchemeIndex schemes={schemes} /></>;
}
