import Link from "next/link";
import { MainNav } from "./MainNav";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/85 print:hidden">
      <div className="relative mx-auto flex h-16 max-w-site items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6">
        <Link
          href="/"
          aria-label="Infinite Journey PNR Converter, home"
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- small static logo, above the fold */}
          <img
            src="/brand/infinite-journey-logo.png"
            alt="Infinite Journey"
            width={264}
            height={157}
            fetchPriority="high"
            className="h-12 w-auto sm:h-14"
          />
          <span className="hidden border-l border-slate-200 pl-3 text-sm font-semibold text-navy lg:inline">
            PNR Converter
          </span>
        </Link>
        <MainNav />
      </div>
    </header>
  );
}
