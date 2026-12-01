"use client";

import { useSyncExternalStore } from "react";
import { tzLabel } from "@/lib/format/dates";

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;

/** Current local time and UTC offset at an airport (DST-aware), rendered in the browser only. */
export function LocalTimeNow({ zone }: { zone: string }) {
  const now = useSyncExternalStore(subscribe, minuteNow, () => null);
  if (now === null) return <span className="text-slate-500">Loading…</span>;
  let time = "";
  try {
    time = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(now);
  } catch {
    return <span className="text-slate-500">Not available in this browser</span>;
  }
  return (
    <span>
      <span className="font-semibold text-navy tabular-nums">{time}</span>{" "}
      <span className="text-slate-600">({tzLabel(zone, new Date(now).toISOString()).replace("GMT", "UTC")})</span>
    </span>
  );
}
