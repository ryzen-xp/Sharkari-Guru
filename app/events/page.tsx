export const dynamic = "force-dynamic";
import { EventsView } from "@/components/home/EventsView";
import { getPublicPosts } from "@/lib/public-posts";
export default async function EventsPage() { return <EventsView posts={await getPublicPosts()} />; }
