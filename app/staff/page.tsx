"use client";

import { useSession } from '@/lib/session';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startTransition,useCallback,useEffect,useState } from 'react';

type Notice={id:string;category:string;version:number;title:string;state:string;published:boolean;author_id:string;updated_at:string;actions:string[];revision_author_id:string;content:Record<string,string|number|Record<string,string>>};
const button='inline-flex min-h-10 items-center justify-center rounded-xl border border-navy-200 px-3 py-2 text-sm font-semibold hover:bg-navy-50 disabled:opacity-50 dark:border-navy-700 dark:hover:bg-navy-800';
export default function StaffPage(){
  const {user,loading}=useSession();
  const router=useRouter();
  const [notices,setNotices]=useState<Notice[]>([]);
  const [error,setError]=useState('');
  const [fetching,setFetching]=useState(true);
  const [pending,setPending]=useState('');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('all');
  const load=useCallback(async()=>{
    try{
      const response=await fetch('/api/v1/staff/notices',{cache:'no-store'});
      if(!response.ok)throw new Error(response.status===403?'You do not have staff access. Ask the owner to assign a role.':'Could not load posts. Please try again.');
      setNotices(((await response.json()).items as Notice[]).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)));setError('');
    }catch(error){setError(error instanceof Error?error.message:'Unable to load posts');}
    finally{setFetching(false);}
  },[]);
  useEffect(()=>{if(!loading&&!user)router.replace('/login?next=/staff');if(user)startTransition(()=>{void load();});},[loading,user,router,load]);
  async function action(notice:Notice,name:string){
    if(name==='delete'&&!window.confirm(`Delete “${notice.title}”? It will be removed from API publication. Its revision history will be retained.`))return;
    setPending(notice.id);setError('');
    try{
      const response=await fetch(`/api/v1/staff/notices/${notice.id}${name==='delete'?'':`/${name}`}`,{method:name==='delete'?'DELETE':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:notice.version})});
      if(!response.ok)throw new Error(response.status===409?'This post changed. Refresh and try again.':response.status===403?'Your role cannot perform this action.':'Unable to save this change.');
      await load();
    }catch(error){setError(error instanceof Error?error.message:'Action failed');}finally{setPending('');}
  }
  if(loading||!user)return <p className="p-8 text-center">Loading your workspace…</p>;
  const visible=notices.filter(n=>(filter==='all'||(filter==='live'?n.published:n.state===filter))&&`${n.title} ${n.category}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="mx-auto max-w-6xl px-4 py-8">
    <header className="rounded-3xl bg-navy-900 p-6 text-white sm:p-8"><p className="text-xs font-semibold uppercase tracking-widest text-saffron-300">Content workspace</p><h1 className="mt-2 text-3xl font-bold">Manage your posts</h1><p className="mt-2 text-sm text-navy-200">Create a draft, send it for review, and publish approved updates.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/staff/new" className="rounded-xl bg-saffron-600 px-4 py-3 text-sm font-semibold text-white">+ Create post</Link><Link href="/admin" className="rounded-xl border border-white/25 px-4 py-3 text-sm">Team & roles</Link><Link href="/profile" className="px-4 py-3 text-sm">My profile</Link></div></header>
    <div className="mt-5 grid grid-cols-3 gap-3">{[['Posts',notices.length],['Drafts',notices.filter(n=>n.state==='draft').length],['Live',notices.filter(n=>n.published).length]].map(([label,count])=><div key={label} className="surface p-4"><p className="text-xs text-navy-500 dark:text-navy-200">{label}</p><p className="mt-1 text-2xl font-bold">{count}</p></div>)}</div>
    <div className="mt-6 flex flex-wrap gap-3"><label className="min-w-0 flex-1"><span className="sr-only">Search posts</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search title or category" className="min-h-11 w-full rounded-xl border border-navy-200 bg-white px-4 dark:border-navy-700 dark:bg-navy-900" /></label><label><span className="sr-only">Filter status</span><select value={filter} onChange={e=>setFilter(e.target.value)} className="min-h-11 rounded-xl border border-navy-200 bg-white px-3 dark:border-navy-700 dark:bg-navy-900">{['all','draft','submitted','approved','live'].map(state=><option key={state} value={state}>{state==='all'?'All statuses':state}</option>)}</select></label><button onClick={()=>{setFetching(true);void load();}} disabled={fetching} className={button}>Refresh</button></div>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    {fetching?<p className="py-10 text-center">Loading posts…</p>:<ul className="mt-5 space-y-3">{visible.map(n=><li key={n.id} className="surface p-5"><div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-navy-100 px-2 py-1 text-navy-700">{n.category}</span><span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800">{n.state}</span>{n.published&&<span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">Live</span>}</div><h2 className="mt-3 font-semibold">{n.title}</h2><p className="mt-1 text-xs text-navy-500 dark:text-navy-200">Updated {new Date(n.updated_at).toLocaleDateString()} · Version {n.version}</p><details className="mt-3 rounded-xl border border-navy-200 p-3 dark:border-navy-700"><summary className="cursor-pointer text-sm font-semibold">Read full notice</summary><dl className="mt-3 space-y-3">{Object.entries(n.content).map(([field,value])=><div key={field}><dt className="text-xs font-semibold capitalize text-navy-500">{field.replace(/([A-Z])/g,' $1')}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm">{typeof value==='object'?Object.entries(value).map(([key,date])=>`${key}: ${date}`).join(' · '):String(value)}</dd></div>)}</dl></details><div className="mt-4 flex flex-wrap gap-2">{n.actions.includes('content.edit')&&<Link href={`/staff/${n.id}`} className={button}>Edit</Link>}{([['submit','Send for review',n.state==='draft'],['review','Approve',n.state==='submitted'&&n.revision_author_id!==user.id],['publish','Publish',n.state==='approved'],['unpublish','Unpublish',n.published],['delete','Delete',true]] as const).map(([key,label,show])=>show&&n.actions.includes(`content.${key}`)?<button key={key} disabled={!!pending} onClick={()=>action(n,key)} className={`${button} ${key==='delete'?'text-rose-600':''}`}>{pending===n.id?'Working…':label}</button>:null)}</div></li>)}</ul>}
    {!fetching&&!visible.length&&!error&&<div className="surface mt-5 p-10 text-center"><h2 className="font-semibold">No posts found</h2><p className="mt-2 text-sm text-navy-500">Create a post or try another search.</p></div>}
    <p className="mt-5 text-xs text-navy-500">Showing up to 200 accessible posts. Deleted posts retain their history.</p>
  </div>;
}
