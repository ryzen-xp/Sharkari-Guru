"use client";

import { useApp } from "@/components/providers/AppProvider";
import { ArrowRightIcon, BriefcaseIcon, GrantIcon } from "@/components/shared/Icons";
import Link from "next/link";
import type { Post } from "@/lib/types";
import type { PortalEntry } from "./PortalColumn";

const COLORS = [
  "border-amber-300/25 bg-gradient-to-br from-amber-800 to-orange-950 hover:border-amber-300/70",
  "border-blue-300/25 bg-gradient-to-br from-blue-800 to-indigo-950 hover:border-blue-300/70",
  "border-teal-300/25 bg-gradient-to-br from-teal-800 to-emerald-950 hover:border-teal-300/70",
  "border-violet-300/25 bg-gradient-to-br from-violet-800 to-indigo-950 hover:border-violet-300/70",
  "border-rose-300/25 bg-gradient-to-br from-rose-800 to-red-950 hover:border-rose-300/70",
  "border-emerald-300/25 bg-gradient-to-br from-emerald-800 to-teal-950 hover:border-emerald-300/70",
  "border-cyan-300/25 bg-gradient-to-br from-cyan-800 to-blue-950 hover:border-cyan-300/70",
  "border-fuchsia-300/25 bg-gradient-to-br from-fuchsia-800 to-purple-950 hover:border-fuchsia-300/70",
];

export function HeroHighlights({ jobs, schemes }: { jobs: Post[]; schemes: PortalEntry[] }) {
  const { lang, t } = useApp();
  const cards = [
    ...jobs.slice(0, 5).map((post) => ({ id: post.id, title: lang === "hi" ? post.titleHi : post.titleEn, href: `/${post.category}/${post.slug}`, label: t("jobs"), Icon: BriefcaseIcon, lang })),
    ...schemes.slice(0, 3).map((entry) => ({ id: entry.href, title: lang === "hi" && entry.titleHi ? entry.titleHi : entry.title, href: entry.detailPath ?? entry.href, label: t("latestYojana"), Icon: GrantIcon, lang: lang === "hi" && entry.titleHi ? "hi" : "en" })),
  ];
  if (!cards.length) return null;

  return (
    <aside aria-label={t("heroHighlights")} className="min-w-0 w-full">
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {cards.map(({ id, title, href, label, Icon, lang: titleLang }, index) => (
          <Link key={id} href={href} className={`group flex min-w-0 min-h-24 flex-col justify-start gap-2 rounded-xl border p-2.5 text-white shadow-lg transition motion-safe:hover:-translate-y-0.5 sm:min-h-28 sm:gap-3 sm:rounded-2xl sm:p-4 ${COLORS[index % COLORS.length]}`}>
            <span className="flex items-center justify-between gap-2 text-[10px] font-semibold text-white/80"><span className="flex items-center gap-1.5"><Icon size={13} className="shrink-0" />{label}</span><ArrowRightIcon size={14} className="shrink-0 transition motion-safe:group-hover:translate-x-0.5" /></span>
            <span lang={titleLang} className="break-words text-sm font-semibold leading-6">{title}</span>
          </Link>
        ))}
      </div>
    </aside>
  );
}
