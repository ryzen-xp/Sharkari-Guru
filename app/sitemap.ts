import type { MetadataRoute } from "next";
import { schemes } from "@/data/yojana";
import { getPublicPosts } from "@/lib/public-posts";
import { postPath } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { CATEGORIES } from "@/lib/types";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublicPosts();
  const entries: MetadataRoute.Sitemap = [
    ...["/", "/about", "/contact", "/disclaimer", "/events", ...CATEGORIES.map(category => `/${category}`)].map(path => ({ url: siteUrl(path) })),
    ...schemes.map(scheme => ({ url: siteUrl(`/yojana/${scheme.slug}`), lastModified: scheme.reviewedAt })),
    // Do not use notice.updated_at: draft edits must not change the public modification date.
    ...posts.map(post => ({ url: siteUrl(postPath(post)), lastModified: post.publishedAt })),
  ];
  // A published CMS notice takes precedence over a bundled scheme with the same slug.
  return [...new Map(entries.map(entry => [entry.url, entry])).values()];
}
