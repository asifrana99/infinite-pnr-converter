"use client";

import { MAX_SHORTLIST, useShortlist } from "@/hooks/useShortlist";
import type { PublicHotel } from "@/types/hotel";

export function ShortlistToggle({ hotel }: { hotel: Pick<PublicHotel, "slug" | "name" | "city"> }) {
  const { slugs, toggle } = useShortlist(hotel.city);
  const on = slugs.includes(hotel.slug);
  const full = !on && slugs.length >= MAX_SHORTLIST;
  return (
    <label
      className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium text-navy ${full ? "opacity-60" : "cursor-pointer"}`}
    >
      <input
        type="checkbox"
        checked={on}
        disabled={full}
        onChange={() => toggle(hotel.slug)}
        className="size-4 accent-brand"
      />
      <span>
        {full ? `Shortlist full (${MAX_SHORTLIST})` : "Add to shortlist"}
        <span className="sr-only">: {hotel.name}</span>
      </span>
    </label>
  );
}
