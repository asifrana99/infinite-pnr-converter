"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CITY } from "@/lib/hotels/labels";
import type { HotelCity } from "@/types/hotel";

const key = (city: HotelCity) => `ij.hotelFinder.${city}`;

/** Remembers the finder's filters for this browser tab. */
export function rememberFinder(city: HotelCity, query: string) {
  try {
    window.sessionStorage.setItem(key(city), query);
  } catch {
    /* storage unavailable: the link goes to the unfiltered list */
  }
}
const recall = (city: HotelCity) => {
  try {
    return window.sessionStorage.getItem(key(city)) ?? "";
  } catch {
    return "";
  }
};
const noop = () => () => {};

/** Back to the list as the agent left it, with its filters. */
export function BackToFinder({ city }: { city: HotelCity }) {
  const query = useSyncExternalStore(
    noop,
    () => recall(city),
    () => "",
  );
  return (
    <Link
      href={CITY[city].path + query}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-brand/40"
    >
      <ArrowLeft className="size-4" aria-hidden /> Back to {CITY[city].name} hotels
    </Link>
  );
}
