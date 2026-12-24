import { HomeView } from "@/components/home/HomeView";
import { getAnnouncements } from "@/lib/announcements";
import { posts } from "@/data/posts";
import { getClosingSoon, getLatestByCategory, getUpcomingEvents } from "@/lib/filters";

export const revalidate = 3600;

export default function Home() {
  const now = new Date();
  return (
    <HomeView
      jobs={getLatestByCategory(posts, "jobs", 8)}
      results={getLatestByCategory(posts, "results", 8)}
      closingSoon={getClosingSoon(posts, 6, now)}
      announcements={getAnnouncements(posts, now)}
      upcoming={getUpcomingEvents(posts, now, 8)}
    />
  );
}
