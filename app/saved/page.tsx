import { toPostPreview } from "@/lib/post-preview";
export const revalidate = 60;
import { SavedView } from "@/components/home/SavedView";
import { getPublicPosts } from "@/lib/public-posts";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  return <SavedView posts={(await getPublicPosts()).map(toPostPreview)} />;
}
