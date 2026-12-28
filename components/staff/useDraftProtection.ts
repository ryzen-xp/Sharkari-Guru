"use client";
import { useEffect } from 'react';

export function useDraftProtection(dirty: boolean, key: string, snapshot: unknown) {
  useEffect(() => {
    if (!dirty) return;
    try { sessionStorage.setItem(key, JSON.stringify(snapshot)); } catch { /* Navigation warning remains active when browser storage is unavailable. */ }
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    const onLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const next = new URL(link.href, location.href);
      if (next.origin === location.origin && next.pathname === location.pathname && next.search === location.search) return;
      if (!window.confirm('You have unsaved changes. Leave this page? A recovery copy is kept in this tab when browser storage is available.')) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', onLink, true);
    return () => { window.removeEventListener('beforeunload', beforeUnload); document.removeEventListener('click', onLink, true); };
  }, [dirty, key, snapshot]);
}
