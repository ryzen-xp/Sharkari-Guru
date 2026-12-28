import { toPostPreview } from "@/lib/post-preview";
import { Suspense } from "react";
import { HomeSkeleton } from "@/components/shared/PageSkeletons";
import { HomeView } from "@/components/home/HomeView";
import { getAnnouncements } from "@/lib/announcements";
import { getPublicPosts } from "@/lib/public-posts";
import { getClosingSoon, getLatestByCategory, getUpcomingEvents } from "@/lib/filters";
import { pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { JsonLd } from "@/components/shared/JsonLd";

export const metadata = pageMetadata("Sarkari Jobs, Results & Exam Updates", "Find government jobs, exam results, admit cards, scholarships and government scheme guides with eligibility, deadlines and official links.", "/");

export const revalidate = 60;

async function HomeContent() {
  const posts = await getPublicPosts();
  const now = new Date();
  return (
    <HomeView
      portalPosts={posts.map(({ category, slug, titleEn, titleHi, publishedAt }) => ({ category, slug, titleEn, titleHi, publishedAt }))}
      jobs={getLatestByCategory(posts, "jobs", 8).map(toPostPreview)}
      results={getLatestByCategory(posts, "results", 8).map(toPostPreview)}
      closingSoon={getClosingSoon(posts, 6, now).map(toPostPreview)}
      announcements={getAnnouncements(posts, now)}
      upcoming={getUpcomingEvents(posts, now, 8)}
    />
  );
}

export default function Home() {
  return <><JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "Sharkari Guru", url: siteUrl() }} /><Suspense fallback={<HomeSkeleton />}><HomeContent /></Suspense></>;
}
