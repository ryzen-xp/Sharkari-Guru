"use client";

import { useApp } from "@/components/providers/AppProvider";
import { useSession } from "@/lib/session";
import type { NotificationPrefs } from "@/lib/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type StaffStatus = { isStaff: boolean; isOwner: boolean; active: boolean };

export default function ProfilePage() {
  const { t, savedIds } = useApp();
  const { user, loading, notify, signOut, saveNotify } = useSession();
  const router = useRouter();
  const [local, setLocal] = useState<NotificationPrefs | null>(null);
  const [saving,setSaving]=useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [staffStatus, setStaffStatus] = useState<StaffStatus | null>(null);
  const prefs = local ?? notify;

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/profile");
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/v1/me/staff-status")
      .then(r => r.ok ? r.json() as Promise<StaffStatus> : null)
      .then(s => setStaffStatus(s))
      .catch(() => null);
  }, [user]);

  if (loading || !user) return <p className="p-8 text-center">Loading your profile…</p>;

  function updateTopic(key: keyof NotificationPrefs["topics"], value: boolean) {
    setSaved(false);
    setLocal({ ...prefs, topics: { ...prefs.topics, [key]: value } });
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
<header className="rounded-3xl bg-navy-900 p-6 text-white"><p className="text-xs font-semibold uppercase tracking-widest text-saffron-300">Your account</p><h1 className="mt-2 text-2xl font-bold">{t("profile")}</h1><p className="mt-2 text-sm text-navy-200">Manage your account and content workspace.</p></header>

      <div className="mt-6 flex min-w-0 items-center gap-4 rounded-2xl border border-navy-100 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xl font-bold text-white dark:bg-saffron-500 dark:text-navy-950">
          {user.name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-navy-900 dark:text-white">{user.name}</p>
          <p className="break-all text-sm text-navy-600 dark:text-navy-200">{user.email}</p>
          <p className="mt-1 text-xs text-navy-500">
            {t("signedInAs")} {user.provider}
          </p>
        </div>
      </div>
      <p className="mt-4 text-sm text-navy-600">
        {t("saved")}: {savedIds.length} ·{" "}
        <Link href="/saved" className="font-semibold text-saffron-600">
          {t("viewAll")}
        </Link>
      </p>

      {staffStatus?.isStaff && staffStatus.active && (
        <div className="mt-6 rounded-2xl border border-saffron-300 bg-saffron-50 p-4 dark:border-saffron-700 dark:bg-navy-900">
          <p className="mb-3 text-sm font-semibold text-saffron-800 dark:text-saffron-300">
            {staffStatus.isOwner ? "🛡 Owner access" : "⚡ Staff access"}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/staff"
              className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-bold text-white dark:bg-saffron-500 dark:text-navy-950"
            >
              Staff dashboard
            </Link>
            {staffStatus.isOwner && (
              <Link
                href="/admin"
                className="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-900 dark:border-navy-700 dark:text-white"
              >
                Manage staff
              </Link>
            )}
          </div>
        </div>
      )}

      <h2 className="mt-10 text-lg font-bold text-navy-900 dark:text-white">{t("notifyTitle")}</h2>
      <p className="mt-1 text-sm text-navy-600 dark:text-navy-200">Preferences are saved to your account. Notification delivery is not active yet.</p>
      <form
        className="mt-4 space-y-4 rounded-2xl border border-navy-100 bg-white p-4 dark:border-navy-800 dark:bg-navy-900"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");setSaving(true);setSaved(false);
          try { await saveNotify(prefs); setSaved(true); }
          catch (error) { setError(error instanceof Error ? error.message : "Save failed"); }
          finally {setSaving(false);}
        }}
      >
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          {t("notifyEmail")}
          <input
            type="checkbox"
            checked={prefs.emailEnabled}
            onChange={(e) => setLocal({ ...prefs, emailEnabled: e.target.checked })}
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          {t("notifyWhatsapp")}
          <input
            type="checkbox"
            checked={prefs.whatsappEnabled}
            onChange={(e) => setLocal({ ...prefs, whatsappEnabled: e.target.checked })}
          />
        </label>
        {prefs.whatsappEnabled ? (
          <label className="block text-sm font-medium">
            {t("phone")}
            <input
              value={prefs.phone}
              onChange={(e) => setLocal({ ...prefs, phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-navy-200 px-3 py-2 dark:border-navy-700 dark:bg-navy-950"
              placeholder="+91 …"
            />
          </label>
        ) : null}
        <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">{t("category")}</p>
        {(
          [
            ["jobs", "notifyJobs"],
            ["results", "notifyResults"],
            ["admitCard", "notifyAdmit"],
            ["exams", "notifyExams"],
            ["closingSoon", "notifyClosing"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center justify-between gap-3 text-sm">
            {t(label)}
            <input
              type="checkbox"
              checked={prefs.topics[key]}
              onChange={(e) => updateTopic(key, e.target.checked)}
            />
          </label>
        ))}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-2xl bg-navy-900 py-3 text-sm font-bold text-white dark:bg-saffron-500 dark:text-navy-950"
        >
          {saving?t("loading"):t("savePrefs")}
        </button>
        {saved ? <p className="text-center text-sm text-emerald-700">{t("prefsSaved")}</p> : null}
      </form>
      {error ? <p role="alert" className="mt-4 text-sm text-rose-600">{error}</p> : null}
      <button
        type="button"
        onClick={async () => {
          try { await signOut(); router.push("/"); }
          catch (error) { setError(error instanceof Error ? error.message : "Sign-out failed"); }
        }}
        className="mt-6 w-full rounded-2xl border border-navy-200 py-2.5 text-sm font-semibold dark:border-navy-700"
      >
        {t("logout")}
      </button>
    </div>
  );
}
