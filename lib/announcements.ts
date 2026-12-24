import type { MessageKey } from "@/data/i18n";
import portalUpdates from "@/data/home-updates.json";
import { CATEGORY_META } from "@/lib/constants";
import type { Post } from "@/lib/types";

export type Announcement = {
  id: string;
  titleEn: string;
  titleHi?: string;
  href: string;
  badge: MessageKey;
};

/** Build one server-side snapshot so time-dependent badges hydrate consistently. */
export function getAnnouncements(posts: Post[], now = new Date()): Announcement[] {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
  const active = posts.filter((post) =>
    (post.category === "jobs" || post.category === "admission" || post.category === "scholarship") &&
    post.status !== "closed" && post.publishedAt <= today &&
    post.dates.start && post.dates.last && post.dates.start <= today && post.dates.last >= today,
  ).sort((a, b) => a.dates.last!.localeCompare(b.dates.last!)).slice(0, 3);

  const items: Announcement[] = active.map((post) => ({
    id: post.id, titleEn: post.titleEn, titleHi: post.titleHi,
    href: `/${post.category}/${post.slug}`, badge: "open",
  }));

  // Source headlines lead to their on-site category column, where the source
  // links can be reviewed. They do not imply verified application availability.
  for (const category of ["admit-card", "answer-key"] as const) {
    const entry = portalUpdates.groups[category][0];
    if (entry) items.push({ id: `portal-${category}`, titleEn: entry.title, href: `/#updates-${category}`, badge: CATEGORY_META[category].labelKey });
  }
  for (const entry of portalUpdates.groups.yojana.slice(0, 2)) {
    items.push({ id: entry.detailPath, titleEn: entry.title, titleHi: entry.titleHi, href: entry.detailPath, badge: "latestYojana" });
  }
  items.push(
    { id: "calendar", titleEn: "Plan ahead: check upcoming exam dates", titleHi: "तैयारी रखें: आगामी परीक्षाओं की तारीखें देखें", href: "/calendar", badge: "important" },
    { id: "documents", titleEn: "Aadhaar, DigiLocker and essential document services", titleHi: "आधार, डिजिलॉकर और ज़रूरी दस्तावेज़ सेवाएँ", href: "/#updates-documents", badge: "documents" },
    { id: "jobs", titleEn: "Browse job notices by state and qualification", titleHi: "राज्य और योग्यता के अनुसार नौकरी सूचनाएँ देखें", href: "/jobs", badge: "jobs" },
  );
  return items;
}
