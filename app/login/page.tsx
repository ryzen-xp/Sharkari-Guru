"use client";

import { Logo } from '@/components/shared/Logo';
import { useApp } from '@/components/providers/AppProvider';
import { useSession } from '@/lib/session';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense,useState } from 'react';

function LoginForm(){
  const {t}=useApp();
  const {user,loading,signIn}=useSession();
  const params=useSearchParams();
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  return <div className="mx-auto max-w-md px-4 py-10 sm:py-16"><div className="surface p-6 sm:p-8">
    <Logo />
    <p className="mt-8 text-xs font-semibold uppercase tracking-widest text-saffron-600">Welcome to Sharkari Guru</p>
    <h1 className="mt-2 text-2xl font-bold">{user?'You’re signed in':t('loginTitle')}</h1>
    {user?<><p className="mt-3 break-all text-sm text-navy-500">{user.email}</p><Link href="/profile" className="mt-6 inline-flex rounded-xl bg-saffron-600 px-5 py-3 font-semibold text-white">{t('profile')}</Link></>:<>
      <p className="mt-3 text-sm leading-6 text-navy-600 dark:text-navy-200">Sign in to manage your profile. Staff members use the Google account assigned by the site owner.</p>
      <button type="button" disabled={loading||pending} onClick={async()=>{
        setError('');setPending(true);
        try{await signIn(params.get('next')??'/profile');}
        catch(error){setError(error instanceof Error?error.message:'Sign-in failed');setPending(false);}
      }} className="mt-8 flex min-h-12 w-full items-center justify-center rounded-2xl border border-navy-200 bg-white px-4 py-3 text-sm font-bold text-navy-900 hover:border-saffron-400 disabled:opacity-50 dark:border-navy-700 dark:bg-navy-900 dark:text-white">
        <span aria-hidden="true" className="mr-3 text-lg font-bold text-blue-600">G</span>{loading||pending?t('loading'):t('continueGoogle')}
      </button>
      {error&&<p role="alert" className="mt-4 text-sm text-rose-600 dark:text-rose-300">{error}</p>}
      <p className="mt-6 text-center text-xs leading-5 text-navy-500 dark:text-navy-200">Google handles your sign-in. Your Google password is never shared with this site.</p>
    </>}
    <Link href="/" className="mt-5 block text-center text-sm font-semibold text-saffron-700 dark:text-saffron-300">Continue browsing</Link>
  </div></div>;
}
export default function LoginPage(){return <Suspense fallback={<div className="p-8">Loading…</div>}><LoginForm /></Suspense>;}
