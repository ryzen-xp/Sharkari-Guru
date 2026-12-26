"use client";

import { useTransition } from "react";
import { LoaderIcon, SearchIcon } from "@/components/shared/Icons";
import { useApp } from "@/components/providers/AppProvider";
import { CATEGORY_META, QUALIFICATION_LABEL } from "@/lib/constants";
import { CATEGORIES, EXAM_BODIES, INDIAN_STATES, QUALIFICATIONS, SORT_OPTIONS } from "@/lib/types";
import type { Category, FilterQuery, SortOption } from "@/lib/types";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

function Select({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0 text-xs font-semibold text-navy-600 dark:text-navy-200">
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 h-11 w-full min-w-0 rounded-xl border border-navy-200 bg-navy-50/50 px-3 text-sm font-normal text-navy-900 transition hover:border-navy-300 focus:border-saffron-500 focus:outline-none focus:ring-2 focus:ring-saffron-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
      >
        {children}
      </select>
    </label>
  );
}

export function FilterBar({
  query,
  showCategory = false,
  lockedCategory,
}: {
  query: FilterQuery;
  showCategory?: boolean;
  lockedCategory?: Category;
}) {
  const { t } = useApp();
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function update(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    const qs = next.toString();
    if (qs === searchParams.toString()) return;
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  const sort = query.sort ?? "recent";
  const sortLabels: Record<SortOption, "sortRecent" | "sortLiked" | "sortClosing" | "sortNew"> = {
    recent: "sortRecent",
    liked: "sortLiked",
    closing: "sortClosing",
    new: "sortNew",
  };

  const hasFilters = Boolean(
    query.q ||
      query.state ||
      query.qualification ||
      query.examBody ||
      (showCategory && query.category) ||
      (query.sort && query.sort !== "recent"),
  );

  return (
    <form
      aria-busy={pending}
      className="surface min-w-0 overflow-hidden !rounded-2xl"
      onSubmit={(e) => { e.preventDefault(); update('q', String(new FormData(e.currentTarget).get('q') ?? '').trim()); }}
    >
      <div className="space-y-5 p-4 sm:p-5">
        <div className="flex min-h-6 items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-navy-900 dark:text-white">{t("filters")}</h2>
          <div className="flex items-center gap-3">
            <span role="status" className="inline-flex items-center gap-2 text-xs text-navy-500 dark:text-navy-200">
              {pending ? <><LoaderIcon size={14} className="animate-spin" />{t("loading")}</> : null}
            </span>
            {hasFilters ? <button type="button" onClick={() => startTransition(() => router.push(pathname, { scroll: false }))} className="min-h-9 text-xs font-semibold text-saffron-700 underline-offset-4 hover:underline dark:text-saffron-400">{t("clearFilters")}</button> : null}
          </div>
        </div>
        <div className="flex items-stretch gap-2 sm:gap-3">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">{t("search")}</span>
            <SearchIcon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
            <input
              key={query.q ?? ""}
              type="search"
              name="q"
              defaultValue={query.q ?? ""}
              placeholder={t("searchPlaceholder")}
              className="h-12 w-full min-w-0 rounded-xl border border-navy-200 bg-navy-50/50 pl-10 pr-3 text-base text-navy-900 transition placeholder:text-navy-400 focus:border-saffron-500 focus:outline-none focus:ring-2 focus:ring-saffron-500/20 sm:text-sm dark:border-navy-700 dark:bg-navy-950 dark:text-white"
            />
          </label>
          <button type="submit" disabled={pending} className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white transition hover:bg-navy-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-500 sm:px-7 dark:bg-saffron-600 dark:hover:bg-saffron-700">{t("search")}</button>
        </div>
        <div className={`grid grid-cols-1 gap-4 ${showCategory && !lockedCategory ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
          {showCategory && !lockedCategory ? (
            <Select
              id="category"
              label={t("category")}
              value={query.category ?? ""}
              onChange={(v) => update("category", v)}
            >
              <option value="">{t("all")}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(CATEGORY_META[c].labelKey)}
                </option>
              ))}
            </Select>
          ) : null}
          <Select
            id="state"
            label={t("state")}
            value={query.state ?? ""}
            onChange={(v) => update("state", v)}
          >
            <option value="">{t("all")}</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s === "All India" ? t("allIndia") : s}
              </option>
            ))}
          </Select>
          <Select
            id="qualification"
            label={t("qualification")}
            value={query.qualification ?? ""}
            onChange={(v) => update("qualification", v)}
          >
            <option value="">{t("all")}</option>
            {QUALIFICATIONS.map((q) => (
              <option key={q} value={q}>
                {t(QUALIFICATION_LABEL[q])}
              </option>
            ))}
          </Select>
          <Select
            id="examBody"
            label={t("examBody")}
            value={query.examBody ?? ""}
            onChange={(v) => update("examBody", v)}
          >
            <option value="">{t("all")}</option>
            {EXAM_BODIES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-navy-100 bg-navy-50/60 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5 dark:border-navy-800 dark:bg-navy-950/40">
        <span className="shrink-0 text-xs font-semibold text-navy-500 dark:text-navy-300">{t("sortBy")}</span>
        <div role="group" aria-label={t("sortBy")} className="flex flex-wrap gap-1.5">
          {SORT_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sort === s}
              onClick={() => update("sort", s === "recent" ? "" : s)}
              className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-500 sm:text-sm ${
                sort === s
                  ? "border-navy-900 bg-navy-900 text-white shadow-sm dark:border-saffron-500 dark:bg-saffron-500 dark:text-navy-950"
                  : "border-transparent text-navy-600 hover:border-navy-200 hover:bg-white dark:text-navy-200 dark:hover:border-navy-700 dark:hover:bg-navy-800"
              }`}
            >
              {t(sortLabels[s])}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
