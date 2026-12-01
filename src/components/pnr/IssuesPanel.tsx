import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import { ISSUE_HELP } from "@/lib/pnr/issues";
import type { ParseIssue, ParseNote } from "@/types/pnr";

interface Props {
  errors: ParseIssue[];
  warnings: ParseIssue[];
  notes: ParseNote[];
  onJump: (line: number) => void;
}

/** Errors, warnings and notes with friendly titles, fix-it hints and a jump-to-line button. */
export function IssuesPanel({ errors, warnings, notes, onJump }: Props) {
  if (!errors.length && !warnings.length && !notes.length) return null;
  const items = [
    ...errors.map((i) => ({ kind: "error" as const, issue: i })),
    ...warnings.map((i) => ({ kind: "warning" as const, issue: i })),
  ];
  return (
    <section aria-labelledby="issues-title" className="rounded-xl border bg-white p-4 shadow-sm sm:p-5">
      <h2 id="issues-title" className="mb-3 text-base font-semibold text-navy">
        {items.length ? "Check these" : "Notes"}
        {items.length > 0 && (
          <span className="ml-2 text-sm font-normal text-slate-600">
            {errors.length} error{errors.length === 1 ? "" : "s"}, {warnings.length} warning
            {warnings.length === 1 ? "" : "s"}
          </span>
        )}
      </h2>
      <ul className="space-y-2">
        {items.map(({ kind, issue }, i) => {
          const help = ISSUE_HELP[issue.code];
          const Icon = kind === "error" ? CircleAlert : TriangleAlert;
          return (
            <li
              key={`${issue.code}-${issue.line}-${i}`}
              className={`flex gap-3 rounded-lg border p-3 text-sm ${
                kind === "error" ? "border-red-200 bg-red-50" : "border-orange-200 bg-orange-50"
              }`}
            >
              <Icon
                className={`mt-0.5 size-4 shrink-0 ${kind === "error" ? "text-red-700" : "text-orange-700"}`}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-900">
                  <span className="sr-only">{kind === "error" ? "Error: " : "Warning: "}</span>
                  {help.title}
                </p>
                <p className="text-slate-700">{issue.message}</p>
                <p className="mt-1 text-slate-600">{help.hint}</p>
              </div>
              {issue.line !== undefined && (
                <button
                  type="button"
                  onClick={() => onJump(issue.line!)}
                  className="h-8 shrink-0 self-start rounded-md border bg-white px-2 text-xs font-medium text-brand outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
                  aria-label={`Show line ${issue.line} in the input`}
                >
                  Line {issue.line}
                </button>
              )}
            </li>
          );
        })}
        {notes.map((n, i) => (
          <li key={`note-${i}`} className="flex gap-3 rounded-lg border border-slate-200 bg-surface p-3 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-slate-600" aria-hidden />
            <p className="min-w-0 flex-1 text-slate-700">{n.message}</p>
            {n.line !== undefined && (
              <button
                type="button"
                onClick={() => onJump(n.line!)}
                className="h-8 shrink-0 self-start rounded-md border bg-white px-2 text-xs font-medium text-brand outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
                aria-label={`Show line ${n.line} in the input`}
              >
                Line {n.line}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
