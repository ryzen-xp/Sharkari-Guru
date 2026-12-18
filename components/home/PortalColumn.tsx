"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, BookIcon, BriefcaseIcon, CardIcon, ExternalIcon, GraduationIcon, GrantIcon, KeyIcon } from "@/components/shared/Icons";
import { useApp } from "@/components/providers/AppProvider";
import type { MessageKey } from "@/data/i18n";
import { UpdateColumn } from "./UpdateColumn";

export type PortalEntry = { title: string; titleHi?: string; href: string; detailPath?: string; source: string };
export type PortalCategory = "yojana" | "answer-key" | "admit-card" | "admission" | "documents" | "10th-iti" | "syllabus";
const categories: Record<PortalCategory, { titleKey: MessageKey; Icon: typeof BookIcon }> = {
  yojana: { titleKey: "latestYojana", Icon: GrantIcon },
  "answer-key": { titleKey: "answerKey", Icon: KeyIcon },
  "admit-card": { titleKey: "admitCard", Icon: CardIcon },
  admission: { titleKey: "admission", Icon: GraduationIcon },
  documents: { titleKey: "documents", Icon: CardIcon },
  "10th-iti": { titleKey: "tradeJobs", Icon: BriefcaseIcon },
  syllabus: { titleKey: "syllabus", Icon: BookIcon },
};

export function PortalColumn({ category, entries, fetchedAt }: { category: PortalCategory; entries: PortalEntry[]; fetchedAt: string }) {
  const { t, lang } = useApp();
  const [expanded, setExpanded] = useState(false);
  const { titleKey, Icon } = categories[category];
  const visible = expanded ? entries : entries.slice(0, 6);
  const date = new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(fetchedAt));
  return (
    <UpdateColumn id={`updates-${category}`} titleKey={titleKey} icon={<Icon />} action={<span className="rounded-full bg-navy-50 px-2 py-1 text-xs font-semibold tabular-nums text-navy-600 dark:bg-navy-800 dark:text-navy-200">{entries.length}</span>}
      footer={<>
        {entries.length > 6 ? <button type="button" aria-expanded={expanded} aria-controls={`updates-list-${category}`} onClick={() => setExpanded(!expanded)} className="mb-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-50 px-3 py-2 text-sm font-semibold text-navy-700 transition hover:bg-navy-100 dark:bg-navy-800 dark:text-navy-100 dark:hover:bg-navy-700">{expanded ? t("showLessUpdates") : `${t("viewAll")} (${entries.length})`}<span aria-hidden="true">{expanded ? "−" : "+"}</span></button> : null}
        <p className="text-[11px] leading-5 text-navy-500 dark:text-navy-300">{t("linksUpdated")} <time dateTime={fetchedAt}>{date}</time></p>
      </>}
    >
      <ul id={`updates-list-${category}`} className="divide-y divide-navy-100 dark:divide-navy-800">
        {visible.map((entry) => {
          const EntryLink = entry.detailPath ? Link : "a";
          return <li key={entry.href} className="py-3 last:pb-0">
          <EntryLink href={entry.detailPath ?? entry.href} target={entry.detailPath ? undefined : "_blank"} rel={entry.detailPath ? undefined : "noopener noreferrer"} className="group flex min-h-11 items-center gap-3 rounded-xl py-1 transition hover:bg-navy-50/70 dark:hover:bg-navy-800/50">
            <div className="min-w-0 flex-1"><p lang={lang === "hi" && entry.titleHi ? "hi" : "en"} className="break-words text-sm font-medium leading-6 text-navy-900 group-hover:text-saffron-700 dark:text-white dark:group-hover:text-saffron-400">{lang === "hi" && entry.titleHi ? entry.titleHi : entry.title}</p><p className="mt-1 text-xs text-navy-500 dark:text-navy-300">{entry.source}</p></div>
            {entry.detailPath ? <ArrowRightIcon size={16} className="shrink-0 text-navy-400 transition group-hover:translate-x-1" /> : <><ExternalIcon size={15} className="shrink-0 text-navy-400 transition group-hover:text-saffron-600" /><span className="sr-only">{t("opensNewTab")}</span></>}
          </EntryLink>
        </li>;
        })}
      </ul>
    </UpdateColumn>
  );
}
