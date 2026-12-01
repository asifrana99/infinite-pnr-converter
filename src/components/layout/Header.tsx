import Link from "next/link";

export function Header() {
  return (
    <header className="border-b bg-white print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG */}
          <img src="/brand/logo.svg" alt="Infinite Journey" width={180} height={36} className="h-8 w-auto" />
          <span className="hidden border-l pl-3 text-sm font-medium text-slate-600 sm:inline">PNR Converter</span>
        </Link>
        <a
          href="https://infinitejourney.com.pk/"
          className="rounded-md px-3 py-2 text-sm font-medium text-brand outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25"
        >
          infinitejourney.com.pk
        </a>
      </div>
    </header>
  );
}
