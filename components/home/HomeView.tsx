"use client";

import { PostCard } from "@/components/listing/PostCard";
import { useApp } from "@/components/providers/AppProvider";
import { EXAM_BODY_HREF, FEATURED_BODIES } from "@/lib/constants";
import type { Announcement } from "@/lib/announcements";
import type { CalendarEvent } from "@/lib/filters";
import type { Post } from "@/lib/types";
import Link from "next/link";
import { CategoryGrid } from "./CategoryGrid";
import { HeroHighlights } from "./HeroHighlights";
import { HeroSearch } from "./HeroSearch";
import { PortalColumn, type PortalCategory } from "./PortalColumn";
import portalUpdates from "@/data/home-updates.json";
import { PostColumn } from "./PostColumn";
import { UpcomingEvents } from "./UpcomingEvents";
import { UrgentTicker } from "./UrgentTicker";

export function HomeView({
  portalPosts,
  jobs,
  results,
  closingSoon,
  announcements,
  upcoming,
}: {
  portalPosts: Pick<Post, "category" | "slug" | "titleEn" | "titleHi" | "publishedAt">[];
  jobs: Post[];
  results: Post[];
  closingSoon: Post[];
  announcements: Announcement[];
  upcoming: CalendarEvent[];
}) {
  const { t } = useApp();
  const schemes = portalPosts.filter(post => post.category === "yojana").map(post => ({
    title: post.titleEn,
    titleHi: post.titleHi,
    href: `/${post.category}/${post.slug}`,
    detailPath: `/${post.category}/${post.slug}`,
    source: "Sharkari Guru",
  }));
  const highlightedSchemes = [
    ...schemes,
    ...portalUpdates.groups.yojana.filter(entry => !schemes.some(scheme => scheme.detailPath === entry.detailPath)),
  ];
  return (
    <>
      <div className="relative isolate overflow-hidden bg-navy-900">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(58,102,164,0.45),transparent_65%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-64 -z-10 size-[650px] rounded-full border border-white/10 shadow-[0_0_0_70px_rgba(255,255,255,0.025),0_0_0_140px_rgba(255,255,255,0.02)]" />
        <UrgentTicker items={announcements} />
        <HeroSearch>
          <HeroHighlights jobs={jobs} schemes={highlightedSchemes} />
        </HeroSearch>
      </div>
      <div className="mx-auto max-w-6xl space-y-8 px-0 py-8 sm:space-y-10 sm:py-10">
        <CategoryGrid />

        <div className="grid min-w-0 items-start gap-4 px-4 md:grid-cols-2 xl:grid-cols-3">
          <PostColumn id="updates-jobs" titleKey="latestJobs" href="/jobs" posts={jobs} />
          <PostColumn titleKey="latestResults" href="/results" posts={results} />
          {(["yojana", "admit-card", "answer-key", "admission", "documents", "10th-iti", "syllabus"] satisfies PortalCategory[]).map((category) => (
            <PortalColumn key={category} category={category} entries={[...portalPosts.filter(post => post.category === category).map(post => ({ title: post.titleEn, titleHi: post.titleHi, href: `/${post.category}/${post.slug}`, detailPath: `/${post.category}/${post.slug}`, source: "Sharkari Guru" })), ...portalUpdates.groups[category].filter(entry => !portalPosts.some(post => `/${post.category}/${post.slug}` === ("detailPath" in entry ? entry.detailPath : entry.href)))]} fetchedAt={portalPosts.find(post => post.category === category)?.publishedAt ?? portalUpdates.fetchedAt} />
          ))}
        </div>

        {closingSoon.length > 0 ? (
          <section className="px-4">
            <div className="flex items-end justify-between gap-3">
              <h2 className="text-lg font-bold text-navy-900 dark:text-white">{t("closingSoon")}</h2>
              <Link href="/jobs" className="text-sm font-semibold text-saffron-600">
                {t("viewAll")}
              </Link>
            </div>
            <div className="scrollbar-thin mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
              {closingSoon.map((post) => (
                <div key={post.id} className="w-[min(85vw,20rem)] shrink-0 snap-start">
                  <PostCard post={post} compact />
                </div>
              ))}
            </div>
          </section>
        ) : null}


        <UpcomingEvents events={upcoming} />

        <section className="px-4">
          <h2 className="text-lg font-bold text-navy-900 dark:text-white">{t("popularBodies")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {FEATURED_BODIES.map((b) => (
              <Link
                key={b}
                href={EXAM_BODY_HREF[b]}
                className="rounded-full border border-navy-200 bg-white px-4 py-2 text-sm font-semibold text-navy-800 hover:border-saffron-400 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-50"
              >
                {b}
              </Link>
            ))}
          </div>
        </section>

      </div>
    </>
  );
}
