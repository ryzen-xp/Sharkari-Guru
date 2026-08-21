"use client";

import { CATEGORY_ICONS } from "@/components/shared/Icons";
import { useApp } from "@/components/providers/AppProvider";
import { CATEGORY_META } from "@/lib/constants";
import { CATEGORIES } from "@/lib/types";
import Link from "next/link";

export function CategoryGrid() {
  const { t } = useApp();
  return (
    <section className="mx-auto max-w-6xl px-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CATEGORIES.map((c) => {
          const meta = CATEGORY_META[c];
          const Icon = CATEGORY_ICONS[c];
          return (
            <Link
              key={c}
              href={meta.href}
              className="flex items-center gap-3 rounded-2xl border border-navy-100 bg-white p-4 shadow-sm transition hover:border-saffron-300 hover:shadow-md dark:border-navy-800 dark:bg-navy-900"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.accent}`}>
                <Icon size={18} />
              </span>
              <span className="text-sm font-semibold text-navy-900 dark:text-white">
                {t(meta.labelKey)}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
