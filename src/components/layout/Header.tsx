import Link from "next/link";

const NAV = [
  { href: "/", label: "Converter" },
  { href: "/airlines", label: "Airlines" },
  { href: "/airports", label: "Airports" },
];

export function Header() {
  return (
    <header className="border-b bg-white print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG */}
          <img src="/brand/logo.svg" alt="Infinite Journey" width={180} height={36} className="h-8 w-auto" />
          <span className="hidden border-l pl-3 text-sm font-medium text-slate-600 md:inline">PNR Converter</span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 outline-none hover:bg-brand-50 hover:text-brand focus-visible:ring-3 focus-visible:ring-brand/25"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
