import { toPostPreview } from "@/lib/post-preview";
export const revalidate = 60;
import { EventsView } from "@/components/home/EventsView";
import { getPublicPosts } from "@/lib/public-posts";
export default async function EventsPage() { return <EventsView posts={(await getPublicPosts()).map(toPostPreview)} />; }
