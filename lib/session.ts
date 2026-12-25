"use client";

import type { AuthUser, NotificationPrefs } from "@/lib/types";
import { useSyncExternalStore } from "react";

const defaultNotify: NotificationPrefs = {emailEnabled:false,whatsappEnabled:false,phone:"",topics:{jobs:true,results:true,admitCard:true,exams:true,closingSoon:true}};
const initial = {user:null as AuthUser|null,notify:defaultNotify,loading:true};
let state=initial;
let started=false;
const listeners=new Set<()=>void>();
function emit() {listeners.forEach(listener=>listener());}
async function refresh() {
  try {
    const response=await fetch('/api/v1/me',{cache:'no-store',signal:AbortSignal.timeout(8_000)});
    const user=response.ok ? await response.json() as Omit<AuthUser,'provider'> : null;
    let notify=defaultNotify;
    if (user) {
      const prefs=await fetch('/api/v1/me/preferences',{cache:'no-store',signal:AbortSignal.timeout(8_000)});
      if (prefs.ok) notify=(await prefs.json() as NotificationPrefs|null)??defaultNotify;
    }
    state={user:user ? {...user,provider:'google'} : null,notify,loading:false};
  } catch {state={...initial,loading:false};}
  emit();
}
function subscribe(listener:()=>void) {
  listeners.add(listener);
  if (!started) {started=true;void refresh();}
  return ()=>{listeners.delete(listener);};
}
async function signIn(next='/profile') {
  const destination=next.startsWith('/')&&!next.startsWith('//')&&!next.includes('\\') ? next:'/profile';
  const response=await fetch('/api/auth/sign-in/social',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:'google',callbackURL:destination})});
  if (!response.ok) {
    const detail=(await response.text().catch(()=>'')).slice(0,200);
    throw new Error(detail||`Sign-in is unavailable (HTTP ${response.status}).`);
  }
  const data=await response.json() as {url?:string};
  if (!data.url) throw new Error('Sign-in is unavailable.');
  const url=new URL(data.url,window.location.origin);
  if (url.origin!==window.location.origin && url.origin!=='https://accounts.google.com') throw new Error('Unexpected sign-in destination');
  window.location.assign(url.href);
}
async function signOut() {
  const response=await fetch('/api/auth/sign-out',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  if (!response.ok) throw new Error('Could not sign out. Please try again.');
  state={...initial,loading:false};emit();
}
async function saveNotify(notify:NotificationPrefs) {
  const response=await fetch('/api/v1/me/preferences',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(notify)});
  if (!response.ok) throw new Error('Could not save preferences. Please check the fields and try again.');
  state={...state,notify};emit();
}
export function useSession() {
  return {...useSyncExternalStore(subscribe,()=>state,()=>initial),signIn,signOut,saveNotify};
}
