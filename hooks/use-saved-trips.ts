"use client";

import { useCallback, useSyncExternalStore } from "react";

import type { SavedItem } from "@/types";

const STORAGE_KEY = "wanderly:saved-trips";
const EVENT = "wanderly:saved-trips-changed";

const EMPTY: SavedItem[] = [];

/** Cached snapshot so `getSnapshot` stays referentially stable between reads. */
let cachedRaw: string | null = null;
let cachedItems: SavedItem[] = EMPTY;

function parse(raw: string | null): SavedItem[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return parsed.filter(
      (item): item is SavedItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as SavedItem).id === "string" &&
        ((item as SavedItem).type === "destination" ||
          (item as SavedItem).type === "tour"),
    );
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): SavedItem[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = parse(raw);
  }
  return cachedItems;
}

function getServerSnapshot(): SavedItem[] {
  return EMPTY;
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function write(items: SavedItem[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(EVENT));
}

const subscribeHydration = () => () => {};

/**
 * Saved trips are persisted to localStorage and kept in sync across every
 * mounted component — and across browser tabs — through the store below.
 */
export function useSavedTrips() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // False during SSR and the first client render, true once hydrated, so
  // server and client markup always match.
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );

  const isSaved = useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items],
  );

  const toggle = useCallback((id: string, type: SavedItem["type"]) => {
    const current = getSnapshot();
    const exists = current.some((item) => item.id === id);
    write(
      exists
        ? current.filter((item) => item.id !== id)
        : [...current, { id, type, savedAt: new Date().toISOString() }],
    );
    return !exists;
  }, []);

  const remove = useCallback((id: string) => {
    write(getSnapshot().filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    write([]);
  }, []);

  return { items, hydrated, isSaved, toggle, remove, clear };
}
