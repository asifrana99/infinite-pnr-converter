"use client";

import { useSyncExternalStore } from "react";
import { createPersistentStore } from "@/lib/browser/persistentStore";
import type { HotelCity } from "@/types/hotel";

/** Enough for any client, and keeps the copied image within what browsers can draw. */
export const MAX_SHORTLIST = 20;

type Shortlists = Record<HotelCity, string[]>;

/** Stored value -> hotel slugs per city; anything else is dropped. */
export function parseShortlists(raw: unknown): Shortlists {
  const r = (raw ?? {}) as Partial<Record<HotelCity, unknown>>;
  const list = (v: unknown) =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))].slice(0, MAX_SHORTLIST) : [];
  return { makkah: list(r.makkah), madinah: list(r.madinah) };
}

/** Kept in this browser only. */
const store = createPersistentStore<Shortlists>("ij.hotelShortlist.v1", parseShortlists, { makkah: [], madinah: [] });

export function useShortlist(city: HotelCity) {
  const slugs = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)[city];
  const save = (list: string[]) => store.set({ ...store.getSnapshot(), [city]: list });
  return {
    slugs,
    toggle(slug: string) {
      const now = store.getSnapshot()[city];
      if (now.includes(slug)) save(now.filter((s) => s !== slug));
      else if (now.length < MAX_SHORTLIST) save([...now, slug]);
    },
    clear: () => save([]),
  };
}
