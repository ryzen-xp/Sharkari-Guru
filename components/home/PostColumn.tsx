"use client";

import { BriefcaseIcon, TrophyIcon } from "@/components/shared/Icons";
import { UpdateColumn } from "./UpdateColumn";
import { useApp } from "@/components/providers/AppProvider";
import { daysUntil, formatDate } from "@/lib/filters";
import type { MessageKey } from "@/data/i18n";
import type { Post } from "@/lib/types";
import Link from "next/link";
import { LinkFeedback } from "@/components/ui/LinkFeedback";

export function PostColumn({
  id,
  titleKey,
  href,
  posts,
}: {
  id?: string;
  titleKey: MessageKey;
  href: string;
  posts: Post[];
}) {
  const { lang, t } = useApp();
  return (
    <UpdateColumn id={id} titleKey={titleKey} href={href} icon={href === "/jobs" ? <BriefcaseIcon /> : <TrophyIcon />}>
      {posts.length === 0 ? <p className="py-6 text-sm text-navy-500 dark:text-navy-300">No published notices yet.</p> : null}
      <ul className="mt-4 divide-y divide-navy-100 dark:divide-navy-800">
        {posts.map((post) => {
          const title = lang === "hi" ? post.titleHi : post.titleEn;
          const left = daysUntil(post.dates.last);
          return (
            <li key={post.id} className="py-3 first:pt-0 last:pb-0">
              <Link href={`/${post.category}/${post.slug}`} className="group flex items-center gap-3 rounded-xl py-1 transition hover:bg-navy-50/70 dark:hover:bg-navy-800/50">
                <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium leading-snug text-navy-900 dark:text-white">
                  {title}
                </p>
                <p className="mt-1 text-xs text-navy-500 dark:text-navy-300">
                  {post.dates.last
                    ? `${t("lastDate")} ${formatDate(post.dates.last, lang)}`
                    : post.dates.result
                      ? `${t("resultDate")} ${formatDate(post.dates.result, lang)}`
                      : post.examBody}
                  {left !== null && left >= 0 && left <= 7
                    ? ` · ${left} ${left === 1 ? t("dayLeft") : t("daysLeft")}`
                    : ""}
                </p></div><LinkFeedback />
              </Link>
            </li>
          );
        })}
      </ul>
    </UpdateColumn>
  );
}
