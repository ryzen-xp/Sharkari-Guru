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
      <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-lg font-bold tracking-tight sm:text-xl">{t("exploreCategories")}</h2><span className="eyebrow">08</span></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {CATEGORIES.map((c) => {
          const meta = CATEGORY_META[c];
          const Icon = CATEGORY_ICONS[c];
          return (
            <Link
              key={c}
              href={meta.href}
              className="surface group flex min-w-0 items-center gap-2 p-3 transition duration-200 hover:-translate-y-1 hover:border-saffron-300 hover:shadow-md sm:gap-3 sm:p-5"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${meta.accent}`}>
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
