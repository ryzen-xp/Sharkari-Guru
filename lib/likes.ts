"use client";

import { dummyLikeCount } from "@/lib/likes-count";
import { useCallback, useMemo, useSyncExternalStore } from "react";

const KEY = "sharkari-liked-ids";
const EMPTY_IDS: string[] = [];
const listeners = new Set<() => void>();
let ids: string[] = EMPTY_IDS;
let didRead = false;

function emit() {
  listeners.forEach((l) => l());
}

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY_IDS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_IDS;
    const next = parsed.filter((x): x is string => typeof x === "string");
    return next.length === 0 ? EMPTY_IDS : next;
  } catch {
    return EMPTY_IDS;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!didRead && typeof window !== "undefined") {
    didRead = true;
    ids = read();
    queueMicrotask(emit);
  }
  return () => listeners.delete(listener);
}

function snapshot() {
  return ids;
}

function getServerSnapshot() {
  return EMPTY_IDS;
}

function write(next: string[]) {
  ids = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  emit();
}

export function useLikes() {
  const likedIds = useSyncExternalStore(subscribe, snapshot, getServerSnapshot);

  const isLiked = useCallback((id: string) => likedIds.includes(id), [likedIds]);

  const countFor = useCallback(
    (id: string) => dummyLikeCount(id) + (likedIds.includes(id) ? 1 : 0),
    [likedIds],
  );

  const toggle = useCallback((id: string) => {
    write(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  }, []);

  return useMemo(
    () => ({ likedIds, isLiked, countFor, toggle }),
    [likedIds, isLiked, countFor, toggle],
  );
}
