"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { KeyIcon } from "@/components/shared/Icons";

export type WorkspaceAccess = { isOwner: boolean; roles: string[]; createCategories: string[] };
const AccessContext = createContext<WorkspaceAccess | null>(null);
export function useWorkspaceAccess() {
  const access = useContext(AccessContext);
  if (!access) throw new Error("Workspace access is required");
  return access;
}

export function WorkspaceGuard({ children, ownerOnly = false }: { children: React.ReactNode; ownerOnly?: boolean }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [result, setResult] = useState<{ userId: string; path: string; access?: WorkspaceAccess; denied?: boolean; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!loading && !userId) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, userId, router, pathname]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    void fetch("/api/v1/staff/access", { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]) })
      .then(async response => {
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) {
          setResult({ userId, path: pathname, denied: true });
          return;
        }
        if (!response.ok) throw new Error("We couldn’t load your workspace access. Please try again.");
        const access = await response.json() as WorkspaceAccess;
        if (!controller.signal.aborted) setResult({ userId, path: pathname, access });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ userId, path: pathname, error: "We couldn’t load your workspace access. Please try again." });
      });
    return () => controller.abort();
  }, [userId, pathname, attempt]);

  const current = result?.userId === userId && result?.path === pathname ? result : null;
  if (loading || !user || !current) return <p role="status" className="px-4 py-16 text-center text-sm">Checking workspace access…</p>;
  if (current.error || current.denied || (ownerOnly && !current.access?.isOwner)) return (
    <div className="mx-auto max-w-lg px-4 py-12"><section className="surface p-8">
      <KeyIcon className="text-saffron-600" size={28} />
      <h1 className="mt-4 text-xl font-bold">{current.error ? "Workspace unavailable" : "Access restricted"}</h1>
      <p role="status" className="mt-3 text-sm leading-6 text-navy-600 dark:text-navy-200">{current.error || (ownerOnly ? "Only the site owner can manage the team and roles." : "Ask the site owner to give your account a staff role.")}</p>
      <div className="mt-5 flex flex-wrap gap-4"><Link href="/profile" className="inline-flex min-h-11 items-center text-sm font-semibold">Back to profile</Link>{current.error && <button className="min-h-11 text-sm font-semibold text-saffron-700 dark:text-saffron-300" onClick={() => { setResult(null); setAttempt(value => value + 1); }}>Try again</button>}</div>
    </section></div>
  );
  if (!current.access) return null;
  return <AccessContext.Provider value={current.access}>
    <div className="mx-auto max-w-6xl px-4 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 pb-4 dark:border-navy-800">
        <nav aria-label="Workspace" className="flex flex-wrap gap-1">
          {[['/profile', 'Profile'], ['/staff', 'Manage posts'], ...(current.access.isOwner ? [['/admin', 'Team & permissions']] : []), ['/staff/integrations', 'AI connections']].map(([href, label]) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} className={`rounded-xl px-4 py-3 text-sm font-semibold ${pathname === href ? 'bg-navy-900 text-white dark:bg-navy-800' : 'text-navy-600 hover:bg-navy-50 dark:text-navy-200 dark:hover:bg-navy-800'}`}>{label}</Link>)}
        </nav>
        <div className="flex flex-wrap gap-2" aria-label="Your roles">{(current.access.isOwner ? ['Owner'] : current.access.roles.length ? current.access.roles : ['No roles assigned']).map(role => <span key={role} className="rounded-full bg-saffron-50 px-3 py-1.5 text-xs font-semibold text-saffron-800 dark:bg-navy-800 dark:text-saffron-300">{role}</span>)}</div>
      </div>
    </div>
    {children}
  </AccessContext.Provider>;
}
