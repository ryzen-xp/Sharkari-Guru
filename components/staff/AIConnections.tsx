"use client";

import { startTransition, useCallback, useEffect, useState } from 'react';
import { useWorkspaceAccess } from '@/components/staff/WorkspaceAccess';

type Connection = { id: string; name: string; categories: string[]; expires_at: string; revoked_at: string | null };
const input = 'mt-2 min-h-11 w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm dark:border-navy-700 dark:bg-navy-950';
const button = 'min-h-11 rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold hover:bg-navy-50 dark:border-navy-700 dark:hover:bg-navy-800';

export default function AIConnections() {
  const access = useWorkspaceAccess();
  const [items, setItems] = useState<Connection[]>([]);
  const [name, setName] = useState('AI draft assistant');
  const [categories, setCategories] = useState<string[]>([]);
  const [secret, setSecret] = useState('');
  const [serverPath, setServerPath] = useState('/absolute/path/to/Sharkari-Guru/api/dist/mcp.js');
  const [apiOrigin, setApiOrigin] = useState('');
  const configuration = JSON.stringify({ mcpServers: { 'sharkari-guru': { command: 'node', args: [serverPath], env: { SHARKARI_API_URL: apiOrigin, SHARKARI_API_TOKEN: 'PASTE_YOUR_CONNECTION_TOKEN' } } } }, null, 2);
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/staff/integrations', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load connections. Check staff access and restart the API to apply migrations.');
      setItems((await response.json()).items); setError('');
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not load connections.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { startTransition(() => { setApiOrigin(window.location.origin); void load(); }); }, [load]);

  return <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10"><p className="eyebrow">{access.isOwner ? 'Administration' : 'Publishing workspace'}</p><h1 className="mt-2 text-3xl font-bold">AI connections</h1><p className="mt-3 text-sm leading-6 text-navy-600 dark:text-navy-200">Connect an MCP-compatible assistant to prepare drafts from official sources. Your team reviews and publishes them.</p>
    {error && <div role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 dark:bg-rose-950 dark:text-rose-200">{error}<button onClick={() => void load()} className="ml-3 underline">Retry</button></div>}
    {message && <p role="status" className="mt-4 text-sm text-emerald-700 dark:text-emerald-300">{message}</p>}
    {secret && <section className="surface mt-6 border-saffron-300 p-5"><h2 className="font-bold">Your new token</h2><p className="mt-2 text-sm text-navy-600 dark:text-navy-200">Copy it now. It is shown once and will never appear again after you close this message.</p><label className="sr-only" htmlFor="connection-token">New connection token</label><input id="connection-token" type="text" readOnly value={secret} className={`${input} font-mono`} /><div className="mt-3 flex flex-wrap gap-3"><button className="min-h-11 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white dark:bg-saffron-600" onClick={async () => { try { await navigator.clipboard.writeText(secret); setMessage('Token copied.'); } catch { setError('Clipboard unavailable. Select and copy the token field.'); } }}>Copy token</button><button className={button} onClick={() => { setSecret(''); setMessage('Token hidden.'); }}>Hide token</button></div></section>}
    <div className="mt-6 grid items-start gap-6 md:grid-cols-2"><form className="surface p-5 sm:p-6" onSubmit={async event => {
      event.preventDefault(); setBusy('create'); setError(''); setMessage('');
      try {
        const response = await fetch('/api/v1/staff/integrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), categories }) });
        if (!response.ok) throw new Error('Could not create the connection. Check your access and selected categories.');
        setSecret((await response.json()).token); await load();
      } catch (error) { setError(error instanceof Error ? error.message : 'Could not create connection.'); }
      finally { setBusy(''); }
    }}><h2 className="text-lg font-bold">Create a connection</h2><p className="mt-1 text-sm text-navy-600 dark:text-navy-200">Give your assistant access only to the categories you select.</p><label className="mt-4 block text-sm font-semibold">Connection name<input required maxLength={80} value={name} onChange={event => setName(event.target.value)} className={input} /></label><fieldset className="mt-5"><legend className="text-sm font-semibold">Allowed categories</legend><div className="mt-3 grid grid-cols-2 gap-2">{access.createCategories.map(category => <label key={category} className="flex min-h-10 items-center gap-2 text-sm capitalize"><input type="checkbox" checked={categories.includes(category)} onChange={event => setCategories(current => event.target.checked ? [...current, category] : current.filter(value => value !== category))} className="h-4 w-4 accent-saffron-600" />{category.replaceAll('-', ' ')}</label>)}</div></fieldset>{!access.createCategories.length && <p className="mt-3 text-sm">Ask the owner for permission to create posts before generating a token.</p>}<button disabled={loading || !!busy || !categories.length || !name.trim() || !!secret} className="mt-5 min-h-11 w-full rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white dark:bg-saffron-600">{busy === 'create' ? 'Creating…' : 'Create token'}</button></form>
    <section className="surface p-5 sm:p-6"><h2 className="text-lg font-bold">2. Connect your assistant</h2><ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-navy-600 dark:text-navy-200"><li>Build the API project with <code>pnpm --filter @sharkari/api build</code>.</li><li>Add a local MCP server in your assistant. Run <code>node /absolute/path/to/api/dist/mcp.js</code>.</li><li>Set <code>SHARKARI_API_URL</code> to your site origin and <code>SHARKARI_API_TOKEN</code> to the copied token.</li><li>Ask the assistant to check posting access, read an official source, and create a draft.</li></ol><p className="mt-4 rounded-xl bg-navy-50 p-4 text-xs leading-6 dark:bg-navy-800">The connector offers <code>get_posting_access</code> and <code>create_draft</code>. It cannot approve or publish. The assistant uses its own browsing tools to gather information.</p><label className="mt-4 block text-sm font-semibold">MCP server file<input value={serverPath} onChange={event => setServerPath(event.target.value)} className={input} /></label><label className="mt-4 block text-sm font-semibold">Site or API origin<input type="url" value={apiOrigin} onChange={event => setApiOrigin(event.target.value)} className={input} /></label><pre className="mt-4 overflow-x-auto rounded-xl bg-navy-50 p-3 text-xs dark:bg-navy-950">{configuration}</pre><button className={`${button} mt-3`} onClick={async () => { try { await navigator.clipboard.writeText(configuration); setMessage('Configuration copied. Replace the token placeholder in your AI client’s private settings.'); } catch { setError('Clipboard unavailable. Select and copy the configuration above.'); } }}>Copy MCP configuration</button><p className="mt-3 text-xs leading-5 text-navy-500 dark:text-navy-200">This connects clients that run local MCP servers (stdio). It is not a remote MCP URL. Replace the file path and token placeholder in your client’s private configuration.</p><p className="mt-4 text-xs text-navy-500 dark:text-navy-200">A copyable MCP configuration and setup steps are in <code>api/MCP.md</code>.</p></section></div>
    <section className="surface mt-6 p-5 sm:p-6"><h2 className="text-lg font-bold">Connections</h2><p className="mt-1 text-sm text-navy-600 dark:text-navy-200">Tokens are never displayed here after creation.</p>{loading ? <p role="status" className="mt-4 text-sm">Loading connections…</p> : <ul className="mt-3 divide-y divide-navy-100 dark:divide-navy-800">{items.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs leading-5 text-navy-500 dark:text-navy-200">{item.categories.join(', ')} · {item.revoked_at ? 'Revoked' : `Expires ${new Date(item.expires_at).toLocaleDateString()}`}</p></div>{!item.revoked_at && <button disabled={!!busy} className={`${button} text-rose-700 dark:text-rose-300`} onClick={async () => {
      if (!window.confirm(`Revoke “${item.name}”? Its token will stop working.`)) return;
      setBusy(item.id); setError('');
      try { const response = await fetch(`/api/v1/staff/integrations/${item.id}`, { method: 'DELETE' }); if (!response.ok) throw new Error('Could not revoke connection.'); setSecret(''); setMessage('Connection revoked.'); await load(); }
      catch (error) { setError(error instanceof Error ? error.message : 'Could not revoke connection.'); }
      finally { setBusy(''); }
    }}>{busy === item.id ? 'Revoking…' : 'Revoke'}</button>}</li>)}</ul>}{!loading && !items.length && !error && <p className="mt-4 text-sm text-navy-500 dark:text-navy-200">No AI connections yet.</p>}</section>
  </div>;
}
