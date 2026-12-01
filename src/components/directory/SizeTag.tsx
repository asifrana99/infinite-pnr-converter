import type { AirportType } from "@/types/airport";

const LABEL: Partial<Record<AirportType, string>> = { small: "Small", heliport: "Heliport", seaplane: "Seaplane" };

/** Tag for minor fields only; large and medium airports need no tag. */
export function SizeTag({ type }: { type?: AirportType }) {
  const label = type && LABEL[type];
  if (!label) return null;
  return (
    <span className="ml-2 inline-flex items-center rounded-full border border-slate-300 bg-slate-50 px-1.5 py-px align-middle text-[11px] font-medium text-slate-600">
      {label}
    </span>
  );
}
