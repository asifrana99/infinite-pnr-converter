import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found – Infinite Journey", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 text-center sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-brand uppercase">Not found</p>
      <h1 className="mt-2 text-3xl font-semibold text-navy">We could not find that page</h1>
      <p className="mt-3 text-slate-700">
        If you followed a code, it may not be in our data, or it may be a small airfield without its own page. Search
        the directories instead.
      </p>
      <p className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
        <Link href="/" className="rounded-lg bg-brand px-4 py-2 font-medium text-white">
          Convert a PNR
        </Link>
        <Link href="/airlines" className="rounded-lg border bg-white px-4 py-2 font-medium text-navy">
          Airlines
        </Link>
        <Link href="/airports" className="rounded-lg border bg-white px-4 py-2 font-medium text-navy">
          Airports
        </Link>
      </p>
    </main>
  );
}
