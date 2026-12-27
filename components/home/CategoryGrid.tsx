"use client";

import { ArrowRightIcon, CATEGORY_ICONS } from "@/components/shared/Icons";
import { useApp } from "@/components/providers/AppProvider";
import { CATEGORY_META } from "@/lib/constants";
import { CATEGORIES } from "@/lib/types";
import Link from "next/link";

export function CategoryGrid() {
  const { t } = useApp();
  return (
    <section className="mx-auto max-w-6xl px-4">
      <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-lg font-bold tracking-tight sm:text-xl">{t("exploreCategories")}</h2></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {CATEGORIES.map((c) => {
          const meta = CATEGORY_META[c];
          const Icon = CATEGORY_ICONS[c];
          return (
            <Link
              key={c}
              href={meta.href}
              className="group flex min-w-0 items-center gap-2 rounded-lg border border-navy-100 bg-white p-3 transition-colors hover:border-navy-300 sm:gap-3 dark:border-navy-800 dark:bg-navy-900 dark:hover:border-navy-600"
            >
              <span className="flex size-8 shrink-0 items-center justify-center text-navy-500 dark:text-navy-300">
                <Icon size={18} />
              </span>
              <span className="min-w-0 text-xs font-semibold leading-snug text-navy-900 sm:text-sm dark:text-white">
                {t(meta.labelKey)}
              </span>
              <ArrowRightIcon size={15} className="ml-auto hidden shrink-0 text-navy-400 transition group-hover:translate-x-1 sm:block" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
