"use client";

import { ArrowRightIcon, BookmarkIcon, CalendarIcon, LoaderIcon, SearchIcon, SparklesIcon } from "@/components/shared/Icons";
import { useApp } from "@/components/providers/AppProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useTransition } from "react";

export function HeroSearch() {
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
    <section className="relative isolate overflow-hidden bg-navy-900 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(58,102,164,0.45),transparent_65%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-64 -z-10 size-[650px] rounded-full border border-white/10 shadow-[0_0_0_70px_rgba(255,255,255,0.025),0_0_0_140px_rgba(255,255,255,0.02)]" />
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.55fr_1fr] lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-saffron-300">
            <SparklesIcon size={15} />{t("heroEyebrow")}
          </p>
          <h1 className="mt-6 max-w-2xl text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-[1.12] tracking-tight">{t("heroTitle")}</h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-navy-200 sm:text-base">{t("heroSubtitle")}</p>
          <form onSubmit={submit} aria-busy={pending} className="mt-7 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t("search")}</span>
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy-500" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="min-h-12 w-full rounded-xl bg-white py-3 pl-10 pr-3 text-sm text-navy-900 placeholder:text-navy-500" />
            </label>
            <button disabled={pending} type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-saffron-600 px-5 text-sm font-semibold text-white transition hover:bg-saffron-700">
              {pending ? <LoaderIcon size={18} className="animate-spin" /> : <SearchIcon size={18} />}
              {pending ? t("loading") : t("searchButton")}
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
            <span className="text-navy-200">{t("popularSearches")}:</span>
            {["SSC", "UPSC", "Railway", "Banking"].map((term) => <Link key={term} href={`/search?q=${term}`} className="rounded-md px-1 py-1 text-white/90 underline decoration-white/25 underline-offset-4 transition hover:text-saffron-300">{term}</Link>)}
          </div>
        </div>
        <aside className="min-w-0 rounded-3xl border border-white/15 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-sm sm:p-6">
          <span className="mb-5 inline-flex size-11 items-center justify-center rounded-2xl bg-saffron-400/15 text-saffron-300"><SparklesIcon size={23} /></span>
          <h2 className="text-xl font-semibold tracking-tight">{t("quickAccess")}</h2>
          <p className="mt-2 text-sm leading-6 text-navy-200">{t("quickAccessHint")}</p>
          <div className="mt-6 space-y-3">
            {[{ href: "/calendar", Icon: CalendarIcon, title: t("calendar"), subtitle: t("upcomingEvents") }, { href: "/saved", Icon: BookmarkIcon, title: t("saved"), subtitle: t("noSavedHint") }].map(({ href, Icon, title, subtitle }) => (
              <Link key={href} href={href} className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-navy-900/40 p-4 transition hover:border-white/25 hover:bg-white/10">
                <Icon size={22} className="shrink-0 text-saffron-300" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs leading-5 text-navy-200">{subtitle}</span></span>
                <ArrowRightIcon size={17} className="shrink-0 text-navy-200 transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
          <p className="mt-5 text-xs leading-5 text-navy-200">{t("heroAccent")}</p>
        </aside>
      </div>
    </section>
  );
}
