"use client";

import Link from "next/link";
import { useApp } from "@/components/providers/AppProvider";
import { ArrowRightIcon } from "@/components/shared/Icons";
import type { Announcement } from "@/lib/announcements";

export function UrgentTicker({ items }: { items: Announcement[] }) {
  const { lang, t } = useApp();
  if (!items.length) return null;

  function notice(item: Announcement, duplicate = false) {
    return <Link href={item.href} tabIndex={duplicate ? -1 : undefined} className="announcement-link inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-navy-50 transition hover:bg-white/10 hover:text-saffron-300">
      <span className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-bold ${item.badge === "important" ? "announcement-important border border-red-400/60 bg-red-600 text-white" : item.badge === "open" ? "border border-emerald-400/30 text-emerald-300" : "border border-white/20 text-navy-100"}`}>{t(item.badge)}</span>
      <span lang={lang === "hi" && item.titleHi ? "hi" : "en"}>{lang === "hi" && item.titleHi ? item.titleHi : item.titleEn}</span>
      <ArrowRightIcon size={14} className="shrink-0 text-saffron-300" />
    </Link>;
  }

  return (
    <section aria-label={t("announcementTitle")} className="bg-transparent text-navy-50">
      <div className="w-full py-2">
        <div className="announcement-viewport min-w-0 w-full">
          <div className="announcement-track" style={{ animationDuration: `${items.length * 10}s` }}>
            <ul className="announcement-group">{items.map((item) => <li key={item.id}>{notice(item)}</li>)}</ul>
            <ul className="announcement-group announcement-copy" aria-hidden="true">{items.map((item) => <li key={item.id}>{notice(item, true)}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  );
}
