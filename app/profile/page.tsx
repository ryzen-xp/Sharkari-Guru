"use client";

import { useApp } from "@/components/providers/AppProvider";
import { ArrowRightIcon, BookmarkIcon, BriefcaseIcon, KeyIcon, UserIcon } from "@/components/shared/Icons";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type StaffStatus = { isStaff: boolean; isOwner: boolean; active: boolean };
type AccessResult = { userId: string; status: StaffStatus | null; failed: boolean };

export default function ProfilePage() {
  const { t, savedIds } = useApp();
  const { user, loading, signOut } = useSession();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [access, setAccess] = useState<AccessResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/profile");
  }, [user, loading, router]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    void fetch("/api/v1/me/staff-status", {
      cache: "no-store",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)]),
    })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to check access");
        return await response.json() as StaffStatus;
      })
      .then(status => {
        if (!controller.signal.aborted) setAccess({ userId, status, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setAccess({ userId, status: null, failed: true });
      });
    return () => controller.abort();
  }, [userId, attempt]);

  if (loading || !user) return (
    <div role="status" className="mx-auto max-w-4xl px-4 py-12">
      <div className="surface p-8"><div className="skeleton h-20 w-20 rounded-2xl" /><p className="mt-5 text-sm text-navy-500 dark:text-navy-200">Loading your profile…</p></div>
    </div>
  );

  const currentAccess = access?.userId === user.id ? access : null;
  const staffStatus = currentAccess?.status;
  const isStaff = staffStatus?.isStaff && staffStatus.active;
  const isOwner = isStaff && staffStatus.isOwner;
  const role = !currentAccess ? "Checking access…" : currentAccess.failed ? "Access unavailable" : isOwner ? "Owner" : isStaff ? "Staff" : "Member";
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "U";
  const linkStyle = "group flex items-center gap-4 rounded-2xl border border-navy-100 p-4 transition hover:border-saffron-300 hover:bg-saffron-50/50 dark:border-navy-700 dark:hover:border-saffron-500 dark:hover:bg-navy-800";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <header className="mb-6 sm:mb-8">
        <p className="eyebrow">Your account</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t("profile")}</h1>
        <p className="mt-3 text-sm leading-6 text-navy-600 dark:text-navy-200">Your details, saved updates, and workspace. All in one place.</p>
      </header>

      <section aria-label="Profile overview" className="surface overflow-hidden">
        <div className="relative h-24 overflow-hidden bg-navy-900 sm:h-32 dark:bg-navy-800">
          <div aria-hidden="true" className="absolute -right-8 -top-24 h-64 w-64 rounded-full border-[36px] border-white/5" />
          <div aria-hidden="true" className="absolute right-40 top-12 h-28 w-28 rounded-full border border-saffron-300/25" />
          <span className="absolute left-6 top-6 text-xs font-semibold uppercase tracking-[0.2em] text-navy-200 sm:left-8">Sharkari Guru</span>
        </div>
        <div className="px-5 pb-6 sm:px-8 sm:pb-8">
          <div className="relative -mt-8 flex flex-wrap items-end justify-between gap-3">
            <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-saffron-100 text-2xl font-bold text-saffron-800 shadow-sm dark:border-navy-900" style={user.image ? { backgroundImage: `url(${user.image})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>{!user.image && initials}</span>
            <span className="mb-1 inline-flex items-center gap-2 rounded-full bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-700 dark:bg-navy-800 dark:text-navy-100">
              {isOwner ? <KeyIcon size={14} /> : <UserIcon size={14} />}{role}
            </span>
          </div>
          <h2 className="mt-4 break-words text-2xl font-bold tracking-tight">{user.name}</h2>
          <p className="mt-1 break-all text-sm text-navy-600 dark:text-navy-200">{user.email}</p>
          <p className="mt-3 text-xs text-navy-500 dark:text-navy-300">{t("signedInAs")} <span className="capitalize">{user.provider}</span></p>
        </div>
      </section>

      <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
        <section aria-labelledby="activity-heading" className="surface p-5 sm:p-6">
          <h2 id="activity-heading" className="text-lg font-bold">Your activity</h2>
          <p className="mt-1 text-sm text-navy-600 dark:text-navy-200">Pick up where you left off.</p>
          <Link href="/saved" className={`${linkStyle} mt-5`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-700 dark:bg-navy-800 dark:text-saffron-300"><BookmarkIcon size={23} /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{t("saved")} <span className="ml-1 text-saffron-700 dark:text-saffron-300">{savedIds.length}</span></span><span className="mt-1 block text-xs leading-5 text-navy-500 dark:text-navy-200">{savedIds.length ? "Revisit your bookmarked updates" : "Save updates to find them here"}</span></span>
            <ArrowRightIcon size={18} className="shrink-0 text-navy-400 group-hover:text-saffron-600" />
          </Link>
          <Link href="/jobs" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy-700 hover:text-saffron-700 dark:text-navy-100 dark:hover:text-saffron-300">Browse latest jobs <ArrowRightIcon size={16} /></Link>
        </section>

        {isStaff ? (
          <section aria-labelledby="workspace-heading" className="surface border-saffron-200 p-5 sm:p-6 dark:border-saffron-800">
            <div className="flex items-center gap-2 text-saffron-700 dark:text-saffron-300"><KeyIcon size={20} /><h2 id="workspace-heading" className="text-lg font-bold">{isOwner ? "Owner workspace" : "Staff workspace"}</h2></div>
            <p className="mt-2 text-sm leading-6 text-navy-600 dark:text-navy-200">{isOwner ? "Manage site content and your team's access." : "Manage content and keep your updates moving."}</p>
            <div className="mt-5 space-y-3">
              <Link href="/staff" className={linkStyle}><BriefcaseIcon className="shrink-0 text-navy-500 dark:text-navy-200" /><span className="flex-1 text-sm font-semibold">Staff dashboard</span><ArrowRightIcon size={17} className="shrink-0" /></Link>
              {isOwner && <Link href="/admin" className={linkStyle}><UserIcon className="shrink-0 text-navy-500 dark:text-navy-200" /><span className="flex-1"><span className="block text-sm font-semibold">Manage staff</span><span className="mt-1 block text-xs text-navy-500 dark:text-navy-200">Team members, roles, and permissions</span></span><ArrowRightIcon size={17} className="shrink-0" /></Link>}
            </div>
          </section>
        ) : currentAccess?.failed ? (
          <section className="surface p-5 sm:p-6" aria-label="Workspace access"><p role="status" className="text-sm text-navy-600 dark:text-navy-200">We couldn’t check your workspace access.</p><button type="button" onClick={() => { setAccess(null); setAttempt(value => value + 1); }} className="mt-3 min-h-11 text-sm font-semibold text-saffron-700 dark:text-saffron-300">Try again</button></section>
        ) : null}

        <section aria-labelledby="preferences-heading" className="surface p-5 sm:p-6 md:col-span-2">
          <h2 id="preferences-heading" className="text-lg font-bold">Make it yours</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-8">
            <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-semibold">Appearance</p><p className="mt-1 text-xs text-navy-500 dark:text-navy-200">Switch between light and dark</p></div><ThemeToggle /></div>
            <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-semibold">Language</p><p className="mt-1 text-xs text-navy-500 dark:text-navy-200">English or हिन्दी</p></div><LanguageToggle /></div>
          </div>
        </section>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 pt-5 dark:border-navy-800">
        <Link href="/contact" className="inline-flex min-h-11 items-center text-sm text-navy-600 hover:text-saffron-700 dark:text-navy-200">Need help? Contact us</Link>
        <button type="button" disabled={signingOut} onClick={async () => {
          setError("");
          setSigningOut(true);
          try { await signOut(); router.replace("/"); }
          catch (error) { setError(error instanceof Error ? error.message : "Sign-out failed"); setSigningOut(false); }
        }} className="min-h-11 rounded-xl border border-navy-200 px-5 py-2.5 text-sm font-semibold transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-navy-700 dark:hover:bg-rose-950 dark:hover:text-rose-200">
          {signingOut ? "Signing out…" : t("logout")}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
  );
}
