"use client";

import { useApp } from "@/components/providers/AppProvider";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm() {
  const {t}=useApp();
  const {user,loading,signIn}=useSession();
  const params=useSearchParams();
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  if (user) return <div className="mx-auto max-w-md px-4 py-12"><Link href="/profile">{t('profile')}</Link></div>;
  return <div className="mx-auto max-w-md px-4 py-12">
    <h1 className="text-2xl font-bold">{t('loginTitle')}</h1>
    <button type="button" disabled={loading||pending} onClick={async()=>{
      setError('');setPending(true);
      try {await signIn(params.get('next')??'/profile');}
      catch(error) {setError(error instanceof Error?error.message:'Sign-in failed');setPending(false);}
    }} className="mt-8 flex min-h-12 w-full items-center justify-center rounded-2xl border border-navy-200 bg-white px-4 py-3 text-sm font-bold text-navy-900 hover:border-saffron-400 disabled:opacity-50 dark:border-navy-700 dark:bg-navy-900 dark:text-white">
      {loading||pending?t('loading'):t('continueGoogle')}
    </button>
    {error&&<p role="alert" className="mt-4 text-sm text-rose-600 dark:text-rose-300">{error}</p>}
  </div>;
}
export default function LoginPage() {
  return <Suspense fallback={<div className="p-8">…</div>}><LoginForm /></Suspense>;
}
