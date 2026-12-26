"use client";

import { SkeletonCard } from "@/components/shared/EmptyState";
import { useApp } from "@/components/providers/AppProvider";
import { Logo } from "@/components/shared/Logo";

export default function Loading() {
  const { t } = useApp();
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-6xl px-4 py-10">
      <span className="sr-only">{t("loading")}</span>
      <div className="mb-6 flex items-center gap-3"><div className="animate-pulse"><Logo /></div><span className="text-sm text-navy-500">Loading…</span></div>
      <div aria-hidden="true">
        <div className="skeleton h-4 w-24" />
        <div className="skeleton mt-3 h-9 w-2/3 max-w-80" />
        <div className="surface mt-8 grid gap-4 p-5 sm:grid-cols-3"><div className="skeleton h-12 sm:col-span-3" />{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-11" />)}</div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">{Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}</div>
    </div>
  );
}
