import { Suspense } from "react";
import { HomeSkeleton } from "@/components/shared/PageSkeletons";
import { HomeView } from "@/components/home/HomeView";
import { getAnnouncements } from "@/lib/announcements";
import { getPublicPosts } from "@/lib/public-posts";
import { getClosingSoon, getLatestByCategory, getUpcomingEvents } from "@/lib/filters";

export const revalidate = 60;

async function HomeContent() {
  const posts = await getPublicPosts();
  const now = new Date();
  return (
    <HomeView
      portalPosts={posts}
      jobs={getLatestByCategory(posts, "jobs", 8)}
      results={getLatestByCategory(posts, "results", 8)}
      closingSoon={getClosingSoon(posts, 6, now)}
      announcements={getAnnouncements(posts, now)}
      upcoming={getUpcomingEvents(posts, now, 8)}
    />
  );
}

export default function Home() {
  return <Suspense fallback={<HomeSkeleton />}><HomeContent /></Suspense>;
}
