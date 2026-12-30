"use client";

import { useOptimistic, useTransition } from "react";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { SearchIcon } from "@/components/shared/Icons";
import { Spinner } from "@/components/ui/Spinner";
import { SelectField } from "@/components/ui/SelectField";
import { useApp } from "@/components/providers/AppProvider";
import { CATEGORY_META, QUALIFICATION_LABEL } from "@/lib/constants";
import { CATEGORIES, EXAM_BODIES, INDIAN_STATES, QUALIFICATIONS, SORT_OPTIONS } from "@/lib/types";
import type { Category, FilterQuery, SortOption } from "@/lib/types";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function FilterBar({ query, showCategory = false, lockedCategory }: { query: FilterQuery; showCategory?: boolean; lockedCategory?: Category }) {
  const { t } = useApp();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(query, (current, change: Partial<FilterQuery>) => ({ ...current, ...change }));
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function update(key: keyof FilterQuery, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (!value) next.delete(key); else next.set(key, value);
    next.delete("page");
    const qs = next.toString();
    if (qs === searchParams.toString()) return;
    startTransition(() => {
      setSelected({ [key]: value || undefined });
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  const sortLabels: Record<SortOption, "sortRecent" | "sortClosing" | "sortNew"> = { recent: "sortRecent", closing: "sortClosing", new: "sortNew" };
  const activeCount = [query.q, query.state, query.qualification, query.examBody, showCategory && !lockedCategory && query.category, query.sort && query.sort !== "recent"].filter(Boolean).length;
  const all = { value: "", label: t("all") };

  return (
    <form aria-busy={pending} className="surface min-w-0 overflow-hidden" onSubmit={event => { event.preventDefault(); update("q", String(new FormData(event.currentTarget).get("q") ?? "").trim()); }}>
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex min-h-6 items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold">{t("filters")}{activeCount > 0 ? <span className="rounded bg-navy-100 px-1.5 py-0.5 text-[11px] tabular-nums dark:bg-navy-800">{activeCount}</span> : null}</h2>
          {activeCount > 0 ? <button type="button" disabled={pending} onClick={() => startTransition(() => router.push(pathname, { scroll: false }))} className="min-h-9 text-xs font-semibold text-saffron-700 hover:underline dark:text-saffron-400">{t("clearFilters")}</button> : null}
        </div>
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t("search")}</span>
            <SearchIcon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
            <input key={query.q ?? ""} type="search" name="q" defaultValue={query.q ?? ""} placeholder={t("searchPlaceholder")} className="h-12 w-full min-w-0 rounded-lg border border-navy-200 bg-white pl-10 pr-3 text-base text-navy-900 focus:border-saffron-500 sm:text-sm dark:border-navy-700 dark:bg-navy-900 dark:text-white" />
          </label>
          <button type="submit" disabled={pending} className="inline-flex h-12 min-w-24 shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-700 sm:px-6 dark:bg-saffron-600 dark:hover:bg-saffron-700">{pending ? <Spinner /> : null}{t("search")}</button>
        </div>
        <div className={`grid gap-3 ${showCategory && !lockedCategory ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
          {showCategory && !lockedCategory ? <SelectField id="category" label={t("category")} value={selected.category ?? ""} disabled={pending} onChange={v => update("category", v)} options={[all, ...CATEGORIES.map(c => ({ value: c, label: t(CATEGORY_META[c].labelKey) }))]} /> : null}
          <SelectField id="state" label={t("state")} value={selected.state ?? ""} disabled={pending} onChange={v => update("state", v)} options={[all, ...INDIAN_STATES.map(s => ({ value: s, label: s === "All India" ? t("allIndia") : s === "UP" ? "Uttar Pradesh" : s === "MP" ? "Madhya Pradesh" : s }))]} />
          <SelectField id="qualification" label={t("qualification")} value={selected.qualification ?? ""} disabled={pending} onChange={v => update("qualification", v)} options={[all, ...QUALIFICATIONS.map(q => ({ value: q, label: t(QUALIFICATION_LABEL[q]) }))]} />
          <SelectField id="examBody" label={t("examBody")} value={selected.examBody ?? ""} disabled={pending} onChange={v => update("examBody", v)} options={[all, ...EXAM_BODIES.map(b => ({ value: b, label: b }))]} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-navy-100 px-4 py-3 sm:px-5 dark:border-navy-800">
        <span className="text-xs text-navy-500 dark:text-navy-300">{t("sortBy")}</span>
        <ToggleGroup.Root type="single" value={selected.sort ?? (query.q ? "relevance" : "recent")} disabled={pending} onValueChange={value => { if (value) update("sort", value === "relevance" || (value === "recent" && !query.q) ? "" : value); }} aria-label={t("sortBy")} className="flex flex-wrap gap-1">
          {query.q ? <ToggleGroup.Item value="relevance" className="min-h-10 rounded-md px-3 py-2 text-xs font-medium text-navy-500 transition-colors hover:bg-navy-50 data-[state=on]:bg-navy-100 data-[state=on]:text-navy-900 sm:text-sm dark:text-navy-300 dark:hover:bg-navy-800 dark:data-[state=on]:bg-navy-800 dark:data-[state=on]:text-white">{t("sortRelevance")}</ToggleGroup.Item> : null}
          {SORT_OPTIONS.map(sort => <ToggleGroup.Item key={sort} value={sort} className="min-h-10 rounded-md px-3 py-2 text-xs font-medium text-navy-500 transition-colors hover:bg-navy-50 data-[state=on]:bg-navy-100 data-[state=on]:text-navy-900 sm:text-sm dark:text-navy-300 dark:hover:bg-navy-800 dark:data-[state=on]:bg-navy-800 dark:data-[state=on]:text-white">{t(sortLabels[sort])}</ToggleGroup.Item>)}
        </ToggleGroup.Root>
        <span role="status" className="ml-auto inline-flex items-center gap-2 text-xs text-navy-500 dark:text-navy-300">{pending ? <><Spinner />Updating…</> : null}</span>
      </div>
    </form>
  );
}
