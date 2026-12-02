import type { StatusFamily } from "@/lib/pnr/statuses";
import { statusInfo } from "@/lib/pnr/statuses";
import { STATUS_FAMILY_LABEL } from "@/lib/format/segmentParts";

const TONE: Record<StatusFamily, string> = {
  confirmed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  reconfirmed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  waitlisted: "border-orange-200 bg-orange-50 text-orange-900",
  cancelled: "border-red-200 bg-red-50 text-red-800",
  passive: "border-slate-300 bg-slate-100 text-slate-700",
  unknown: "border-slate-300 bg-slate-100 text-slate-700",
};

/** compact: label above the code, for narrow table columns, so the badge never breaks mid-word. */
export function StatusBadge({ code, family, compact }: { code: string; family: StatusFamily; compact?: boolean }) {
  if (compact)
    return (
      <span
        title={statusInfo(code).label}
        className={`inline-flex flex-col items-start rounded-md border px-1.5 py-0.5 text-[11px] leading-tight font-medium whitespace-nowrap ${TONE[family]}`}
      >
        {STATUS_FAMILY_LABEL[family]} <span className="font-mono opacity-80">{code}</span>
      </span>
    );
  return (
    <span
      title={statusInfo(code).label}
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium ${TONE[family]}`}
    >
      {STATUS_FAMILY_LABEL[family]} <span className="ml-1 font-mono opacity-80">{code}</span>
    </span>
  );
}
