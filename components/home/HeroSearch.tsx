"use client";

import { LoaderIcon, SearchIcon } from "@/components/shared/Icons";
import { useApp } from "@/components/providers/AppProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";

export function HeroSearch({ children }: { children?: ReactNode }) {
  const { t } = useApp();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    startTransition(() => router.push(query ? `/search?q=${encodeURIComponent(query)}` : "/search"));
  }

  return (
    <section className="relative text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-6 sm:gap-10 sm:px-6 sm:py-14 lg:py-16 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] xl:gap-12">
        <div className="min-w-0 max-w-3xl">
          <h1 className="max-w-2xl text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-[1.12] tracking-tight">{t("heroTitle")}</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-navy-200 sm:mt-5 sm:text-base sm:leading-7">{t("heroSubtitle")}</p>
          <form role="search" onSubmit={submit} aria-busy={pending} className="mt-5 flex min-w-0 items-center gap-1 rounded-2xl border border-white/20 bg-white p-1.5 shadow-lg focus-within:ring-2 focus-within:ring-saffron-400 sm:mt-7 sm:gap-2 sm:p-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t("search")}</span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("heroSearchPlaceholder")} enterKeyHint="search" className="min-h-11 w-full min-w-0 rounded-xl bg-white px-3 py-2.5 text-base text-navy-900 placeholder:text-navy-500" />
            </label>
            <button disabled={pending} type="submit" aria-label={pending ? t("loading") : t("searchButton")} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-saffron-600 px-3 text-sm font-semibold text-white transition hover:bg-saffron-700 sm:px-5">
              {pending ? <LoaderIcon size={18} className="animate-spin" /> : <SearchIcon size={18} />}
              <span className="hidden sm:inline">{pending ? t("loading") : t("searchButton")}</span>
            </button>
          </form>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs sm:mt-3">
            <span className="text-navy-200">{t("popularSearches")}:</span>
            {["SSC", "UPSC", "Railway", "Banking"].map((term) => <Link key={term} href={`/search?q=${term}`} className="inline-flex min-h-11 items-center rounded-md px-2 text-white/90 underline decoration-white/25 underline-offset-4 transition hover:text-saffron-300">{term}</Link>)}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
