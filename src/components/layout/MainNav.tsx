"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const NAV = [
  { href: "/", label: "Converter" },
  { href: "/airlines", label: "Airlines" },
  { href: "/airports", label: "Airports" },
  { href: "/hotels", label: "Hotels" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

/** Inline links on tablet/desktop; a menu button on phones. */
export function MainNav() {
  const [open, setOpen] = useState(false);
  const link =
    "block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 outline-none hover:bg-brand-50 hover:text-brand focus-visible:ring-3 focus-visible:ring-brand/25";
  return (
    <nav aria-label="Main" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <ul className="hidden items-center gap-1 md:flex">
        {NAV.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className={link}>
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="inline-flex size-11 items-center justify-center rounded-lg text-navy outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-brand/25 md:hidden"
      >
        {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
      </button>
      {open && (
        <ul
          id="mobile-nav"
          className="absolute inset-x-0 top-full space-y-1 border-b bg-white px-4 pt-2 pb-4 shadow-lg md:hidden"
        >
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} onClick={() => setOpen(false)} className={`${link} text-base`}>
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
