"use client";

import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Send } from "lucide-react";
import { contactSchema } from "@/lib/contact/schema";
import type { z } from "@/lib/zod";

type FormInput = z.input<typeof contactSchema>;
const field =
  "w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25 aria-invalid:border-red-500";

export function ContactForm() {
  const id = useId();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const { register, handleSubmit, formState, reset } = useForm<FormInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", reply: "", message: "", website: "" },
  });
  const err = (k: keyof FormInput) => formState.errors[k]?.message;

  const onSubmit = handleSubmit(async (values) => {
    setResult(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = (await res.json()) as { ok: boolean; message: string };
      setResult(body);
      if (body.ok) reset();
    } catch {
      setResult({ ok: false, message: "Your message could not be sent. Please call or message us on WhatsApp." });
    }
  });

  const label = (k: keyof FormInput, text: string) => (
    <label htmlFor={`${id}-${k}`} className="mb-1 block text-sm font-medium text-slate-800">
      {text}
    </label>
  );
  const error = (k: keyof FormInput) =>
    err(k) ? (
      <p id={`${id}-${k}-err`} className="mt-1 text-sm text-red-700">
        {err(k)}
      </p>
    ) : null;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-xl border bg-white p-5 shadow-sm">
      <div>
        {label("name", "Your name")}
        <input
          id={`${id}-name`}
          {...register("name")}
          autoComplete="name"
          aria-invalid={!!err("name")}
          aria-describedby={err("name") ? `${id}-name-err` : undefined}
          className={`${field} h-11`}
        />
        {error("name")}
      </div>
      <div>
        {label("reply", "Phone or email for our reply")}
        <input
          id={`${id}-reply`}
          {...register("reply")}
          autoComplete="email"
          aria-invalid={!!err("reply")}
          aria-describedby={err("reply") ? `${id}-reply-err` : undefined}
          className={`${field} h-11`}
        />
        {error("reply")}
      </div>
      <div>
        {label("message", "Message")}
        <textarea
          id={`${id}-message`}
          {...register("message")}
          rows={5}
          aria-invalid={!!err("message")}
          aria-describedby={`${id}-message-hint${err("message") ? ` ${id}-message-err` : ""}`}
          className={`${field} py-2`}
        />
        <p id={`${id}-message-hint`} className="mt-1 text-xs text-slate-500">
          Please do not paste full PNRs or passport details here.
        </p>
        {error("message")}
      </div>
      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>
      <button
        type="submit"
        disabled={formState.isSubmitting}
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-medium text-white outline-none hover:bg-brand/90 focus-visible:ring-3 focus-visible:ring-brand/40 disabled:opacity-60"
      >
        {formState.isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Send className="size-4" aria-hidden />
        )}
        Send message
      </button>
      <p role="status" aria-live="polite" className={`text-sm ${result?.ok ? "text-emerald-700" : "text-red-700"}`}>
        {result?.message ?? ""}
      </p>
    </form>
  );
}
