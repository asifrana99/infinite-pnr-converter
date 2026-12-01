"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Trash2, Upload, X } from "lucide-react";
import {
  agencyProfileSchema,
  DEFAULT_AGENCY,
  LOGO_TYPES,
  MAX_LOGO_BYTES,
  type AgencyProfile,
} from "@/lib/agency/profile";
import { agencyStore, displayStore } from "@/hooks/useSettings";

const input =
  "h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25 aria-invalid:border-red-500";

/** Agency branding carried into the itinerary, copy and download. Stored only in this browser. */
export function AgencyBar({ initial }: { initial: AgencyProfile }) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const form = useForm<AgencyProfile>({
    resolver: zodResolver(agencyProfileSchema),
    defaultValues: initial,
    mode: "onChange",
  });
  const { register, setValue, reset, formState, control, subscribe } = form;
  const logo = useWatch({ control, name: "logoDataUrl" });
  const name = useWatch({ control, name: "name" });

  // Save every valid change (persisted only when "Remember on this device" is ticked).
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ values }) => {
          const r = agencyProfileSchema.safeParse(values);
          if (r.success) agencyStore.set(r.data, r.data.remember);
        },
      }),
    [subscribe],
  );

  const onLogo = (file?: File) => {
    setLogoError(null);
    if (!file) return;
    if (!(LOGO_TYPES as readonly string[]).includes(file.type)) return setLogoError("Use a PNG, JPEG or WebP image.");
    if (file.size > MAX_LOGO_BYTES) return setLogoError("Logo must be under 200 KB.");
    const reader = new FileReader();
    reader.onload = () => setValue("logoDataUrl", String(reader.result), { shouldValidate: true, shouldDirty: true });
    reader.onerror = () => setLogoError("Could not read that file.");
    reader.readAsDataURL(file);
  };

  const err = (k: keyof AgencyProfile) => formState.errors[k]?.message;
  const text = (k: "name" | "phone" | "website", label: string, extra: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`${id}-${k}`} className="mb-1 block text-xs font-medium text-slate-700">
        {label}
      </label>
      <input
        id={`${id}-${k}`}
        {...register(k)}
        {...extra}
        aria-invalid={!!err(k)}
        aria-describedby={err(k) ? `${id}-${k}-err` : undefined}
        className={input}
      />
      {err(k) && (
        <p id={`${id}-${k}-err`} className="mt-1 text-xs text-red-700">
          {err(k)}
        </p>
      )}
    </div>
  );

  return (
    <details className="group rounded-xl border bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-navy outline-none focus-visible:ring-3 focus-visible:ring-brand/25 [&::-webkit-details-marker]:hidden">
        <Building2 className="size-4" aria-hidden /> Agency branding
        <span className="ml-auto truncate text-xs font-normal text-slate-500">{name || "No agency name"}</span>
      </summary>
      <form className="space-y-3 border-t px-4 py-4" onSubmit={(e) => e.preventDefault()}>
        <div className="grid gap-3 sm:grid-cols-3">
          {text("name", "Agency name", { autoComplete: "organization", maxLength: 80 })}
          {text("phone", "Phone", { autoComplete: "tel", inputMode: "tel", maxLength: 40 })}
          {text("website", "Website", { autoComplete: "url", inputMode: "url", maxLength: 100 })}
        </div>
        <div>
          <label htmlFor={`${id}-note`} className="mb-1 block text-xs font-medium text-slate-700">
            Note for the client (optional)
          </label>
          <textarea
            id={`${id}-note`}
            {...register("note")}
            rows={2}
            maxLength={500}
            placeholder="e.g. Please reach the airport 3 hours before departure."
            className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {logo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL chosen by the agent */}
              <img
                src={logo}
                alt="Your agency logo"
                className="h-10 w-auto max-w-32 rounded border object-contain p-1"
              />
              <button
                type="button"
                onClick={() => setValue("logoDataUrl", undefined, { shouldValidate: true, shouldDirty: true })}
                className="inline-flex h-9 items-center gap-1 rounded-md border px-2 text-xs font-medium text-slate-700 outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-brand/25"
              >
                <X className="size-3.5" aria-hidden /> Remove logo
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium text-slate-700 outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-brand/25"
            >
              <Upload className="size-4" aria-hidden /> Add logo
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept={LOGO_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-label="Upload agency logo"
            onChange={(e) => {
              onLogo(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <span className="text-xs text-slate-500">PNG, JPEG or WebP, under 200 KB.</span>
          {logoError && <span className="text-xs text-red-700">{logoError}</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input type="checkbox" {...register("remember")} className="size-4 accent-brand" />
            Remember on this device
          </label>
          <button
            type="button"
            onClick={() => {
              agencyStore.clear();
              displayStore.clear();
              reset(DEFAULT_AGENCY);
              setCleared(true);
              setTimeout(() => setCleared(false), 2500);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-red-700 outline-none hover:bg-red-50 focus-visible:ring-3 focus-visible:ring-red-300"
          >
            <Trash2 className="size-3.5" aria-hidden /> {cleared ? "Saved data cleared" : "Clear saved data"}
          </button>
        </div>
        <p className="text-xs text-slate-500">Branding is stored only in this browser and is never uploaded.</p>
      </form>
    </details>
  );
}
