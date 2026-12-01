import { Clock, TriangleAlert } from "lucide-react";
import type { ConnectionText } from "@/lib/format/segmentParts";

export function ConnectionRow({ text }: { text: ConnectionText }) {
  const warn = text.tone === "warning";
  const Icon = warn ? TriangleAlert : Clock;
  return (
    <div
      className={`ml-5 flex items-center gap-2 border-l-2 border-dashed py-2 pl-4 text-sm ${
        warn ? "border-orange-300 text-orange-900" : "border-slate-300 text-slate-600"
      }`}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span>{text.text}</span>
    </div>
  );
}
