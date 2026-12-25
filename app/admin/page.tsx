"use client";

import Link from "next/link";
import { useSession } from "@/lib/session";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";

type StaffMember = {
  user_id: string;
  name: string;
  email: string;
  active: boolean;
  is_owner: boolean;
  roles: string[];
};

export default function AdminPage() {
  const { user, loading: sessionLoading } = useSession();
  const router = useRouter();

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loadError, setLoadError] = useState("");
  const [roles,setRoles]=useState<{id:string;name:string}[]>([]);
  const [roleId,setRoleId]=useState("");
  const [preset,setPreset]=useState("Writer");
  const [email, setEmail] = useState("");
  const [addError, setAddError] = useState("");
  const [addPending, setAddPending] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionLoading && !user) router.replace("/login?next=/admin");
  }, [user, sessionLoading, router]);

  async function loadStaff() {
    try {
      const res = await fetch("/api/v1/staff/users");
      if (res.status === 403) { setLoadError("Admin access required."); return; }
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json() as { items: StaffMember[] };
      setLoadError("");
      setStaff(data.items);
      const roleResponse=await fetch('/api/v1/staff/roles',{cache:'no-store'});
      if(roleResponse.ok)setRoles((await roleResponse.json()).items);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load staff");
    }
  }

  useEffect(() => {
    if (!sessionLoading && user) startTransition(()=>{void loadStaff();});
  }, [sessionLoading, user]);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setAddPending(true); setAddError("");
    try {
      const res = await fetch("/api/v1/staff/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), roleIds:[roleId] }),
      });
      const body = await res.json() as { error?: string };
      if (!res.ok) { setAddError(body.error ?? "Failed"); return; }
      setEmail("");
      await loadStaff();
    } catch (e) {
      setAddError(e instanceof Error ? e.message : "Failed");
    } finally { setAddPending(false); }
  }

  async function removeStaff(userId: string) {
    if(!window.confirm("Remove this staff member’s access? Their content will be kept."))return;
    setRemoveTarget(userId);
    try {
      const res = await fetch(`/api/v1/staff/users/${userId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json() as { error?: string };
        setAddError(body.error ?? "Failed to remove");
      } else {
        await loadStaff();
      }
    } catch (e) {
      setAddError(e instanceof Error ? e.message : "Failed");
    } finally { setRemoveTarget(null); }
  }

  async function createPreset(){
    setAddPending(true);setAddError('');
    const abilities=preset==='Writer'?['read','create','edit','submit']:preset==='Reviewer'?['read','review']:['read','create','edit','submit','review','publish','unpublish','delete'];
    try{
      const response=await fetch('/api/v1/staff/roles',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:preset,grants:abilities.map(action=>({permission:`content.${action}`,categories:['jobs','results','admit-card','answer-key','admission','scholarship','important','syllabus','yojana','documents','10th-iti'],ownership:preset==='Writer'?'own':'any'}))})});
      if(!response.ok)throw new Error(response.status===409?'That role already exists.':'Could not create role.');
      await loadStaff();
    }catch(error){setAddError(error instanceof Error?error.message:'Failed');}finally{setAddPending(false);}
  }
  if (sessionLoading || !user) return <p className="p-8 text-center">Loading your account…</p>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Team & roles</h1>
      <p className="mt-1 text-sm text-navy-600 dark:text-navy-200">
        Add or remove staff members. The person must have signed in with Google at least once.
      </p>

      <div className="mt-5 flex gap-4 text-sm font-semibold text-saffron-700"><Link href="/staff">Content dashboard</Link><Link href="/profile">My profile</Link></div>
      <section className="surface mt-6 p-5"><h2 className="font-semibold">Set up team roles</h2><p className="mt-2 text-sm text-navy-500">Writers prepare their own drafts. Reviewers approve others’ work. Content managers publish and delete content.</p><div className="mt-3 flex flex-wrap gap-3"><label className="sr-only" htmlFor="preset">Role template</label><select id="preset" value={preset} onChange={e=>setPreset(e.target.value)} className="rounded-xl border border-navy-200 bg-white p-3 dark:bg-navy-950">{['Writer','Reviewer','Content manager'].map(name=><option key={name}>{name}</option>)}</select><button disabled={addPending} onClick={createPreset} className="rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white dark:bg-saffron-600">Create role</button></div></section>
      <form onSubmit={addStaff} className="mt-8 rounded-2xl border border-navy-100 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
        <h2 className="font-semibold text-navy-900 dark:text-white">Add staff member</h2>
        <label htmlFor="staff-role" className="mt-3 block text-sm font-medium">Role</label><select id="staff-role" required value={roleId} onChange={e=>setRoleId(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-navy-200 bg-white px-3 dark:bg-navy-950"><option value="">Select a role</option>{roles.map(role=><option key={role.id} value={role.id}>{role.name}</option>)}</select>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            aria-label="Staff email address"
            type="email"
            required
            placeholder="their@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="flex-1 rounded-xl border border-navy-200 px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950"
          />
          <button
            type="submit"
            disabled={addPending}
            className="rounded-2xl bg-navy-900 px-4 py-2 text-sm font-bold text-white dark:bg-saffron-500 dark:text-navy-950 disabled:opacity-50"
          >
            {addPending ? "Adding…" : "Add"}
          </button>
        </div>
        {addError && <p role="alert" className="mt-2 text-sm text-rose-600 dark:text-rose-300">{addError}</p>}
      </form>

      <div className="mt-6">
        <h2 className="font-semibold text-navy-900 dark:text-white">Current staff</h2>
        {loadError && <p className="mt-2 text-sm text-rose-600">{loadError}</p>}
        {!loadError && staff.length === 0 && (
          <p className="mt-3 text-sm text-navy-500">No staff yet.</p>
        )}
        <ul className="mt-3 space-y-3">
          {staff.map(member => (
            <li key={member.user_id} className="flex items-center gap-3 rounded-2xl border border-navy-100 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-white dark:bg-saffron-500 dark:text-navy-950">
                {member.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-navy-900 dark:text-white">
                  {member.name}
                  {member.is_owner && (
                    <span className="ml-2 rounded-full bg-saffron-100 px-2 py-0.5 text-xs font-bold text-saffron-700 dark:bg-saffron-600/20 dark:text-saffron-300">
                      Owner
                    </span>
                  )}
                  {!member.active && (
                    <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                      Inactive
                    </span>
                  )}
                </p>
                <p className="break-all text-sm text-navy-500">{member.email}</p>
                {member.roles.length > 0 && (
                  <p className="mt-0.5 text-xs text-navy-400">{member.roles.join(", ")}</p>
                )}
              </div>
              {!member.is_owner && (
                <button
                  type="button"
                  disabled={removeTarget === member.user_id}
                  onClick={() => removeStaff(member.user_id)}
                  className="shrink-0 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:text-rose-400"
                >
                  {removeTarget === member.user_id ? "…" : "Remove"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
