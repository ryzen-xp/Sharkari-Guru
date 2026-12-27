"use client";

import { useApp } from "@/components/providers/AppProvider";
import { formatDate, type CalendarEvent } from "@/lib/filters";
import Link from "next/link";

const KIND_KEY = {
  exam: "eventExam",
  last: "eventLast",
  result: "eventResult",
  start: "eventStart",
} as const;

export function UpcomingEvents({
  events,
  showHeader = true,
  limit = 6,
}: {
  events: CalendarEvent[];
  showHeader?: boolean;
  limit?: number;
}) {
  const { lang, t } = useApp();
  const list = events.slice(0, limit);
  return (
    <section className="px-4">
      {showHeader ? (
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-lg font-bold text-navy-900 dark:text-white">{t("upcomingEvents")}</h2>
          <Link href="/events" className="text-sm font-semibold text-saffron-600">
            {t("viewAll")}
          </Link>
        </div>
      ) : null}
      {list.length === 0 && <div className="mt-4 rounded-[20px] border border-blue-100 bg-white p-6 dark:border-navy-700 dark:bg-navy-900"><p className="font-semibold text-navy-900 dark:text-white">No upcoming dates announced yet</p><p className="mt-2 text-sm text-navy-500 dark:text-navy-300">Exam and result dates will appear here when they are added to published notices.</p></div>}
      <ul className={`${showHeader ? "mt-4" : ""} grid gap-2 sm:grid-cols-2`}>
        {list.map((e) => {
          const title = lang === "hi" ? e.post.titleHi : e.post.titleEn;
          return (
            <li key={`${e.post.id}-${e.kind}-${e.iso}`}>
              <Link
                href={`/${e.post.category}/${e.post.slug}`}
                className="flex h-full min-h-24 items-center gap-3 rounded-[20px] border border-blue-100 bg-white p-4 transition-colors hover:border-saffron-300 focus-visible:outline-2 focus-visible:outline-saffron-500 sm:px-6 dark:border-navy-700 dark:bg-navy-900"
              >
                <span className="w-16 shrink-0 text-center">
                  <span className="block text-2xl font-bold text-navy-900 dark:text-white">
                    {e.iso.slice(8)}
                  </span>
                  <span className="mt-1 block text-xs font-semibold uppercase text-saffron-600 dark:text-saffron-400">
                    {formatDate(e.iso, lang).split(" ")[1]}
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-300">
                    {t(KIND_KEY[e.kind])}
                  </span>
                  <span className="mt-0.5 block min-w-0 break-words text-sm font-medium leading-snug text-navy-900 dark:text-white">
                    {title}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
