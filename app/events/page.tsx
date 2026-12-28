import { pageMetadata } from "@/lib/seo";
import { toPostPreview } from "@/lib/post-preview";
export const revalidate = 60;
import { EventsView } from "@/components/home/EventsView";
import { getPublicPosts } from "@/lib/public-posts";
export default async function EventsPage() { return <EventsView posts={(await getPublicPosts()).map(toPostPreview)} />; }

export const metadata = pageMetadata("Upcoming Exams & Application Deadlines", "Track exam dates, application deadlines and upcoming events from published government notices.", "/events");
