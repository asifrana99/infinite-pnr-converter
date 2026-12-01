"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { copyText } from "@/lib/browser/files";

/** A code shown large; clicking copies it. */
export function CopyCode({ code, size = "lg" }: { code: string; size?: "lg" | "xl" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(code)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }
      }}
      title="Click to copy"
      aria-label={copied ? `${code} copied` : `Copy code ${code}`}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 font-mono font-semibold tracking-wide text-navy outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25 ${
        size === "xl" ? "text-3xl" : "text-lg"
      }`}
    >
      {code}
      {copied && <Check className="size-4 text-emerald-700" aria-hidden />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
