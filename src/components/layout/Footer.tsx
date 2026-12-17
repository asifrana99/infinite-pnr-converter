import Link from "next/link";
import { CONTACT } from "@/lib/content/contact";

const LINKS: [string, string][] = [
  ["/", "Converter"],
  ["/airlines", "Airlines"],
  ["/airports", "Airports"],
  ["/hotels", "Hotels"],
  ["/help", "Help"],
  ["/about", "About"],
  ["/contact", "Contact"],
  ["/privacy-policy", "Privacy"],
  ["/terms", "Terms"],
];

const a = "inline-block py-1.5 text-white underline-offset-4 hover:underline";

export function Footer() {
  return (
    <footer className="mt-16 bg-navy text-blue-100 print:hidden">
      <div className="mx-auto grid max-w-site gap-10 px-4 py-12 text-sm sm:px-6 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <Link
            href="/"
            aria-label="Infinite Journey, home"
            className="inline-block rounded-md outline-none focus-visible:ring-3 focus-visible:ring-white/40"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static logo */}
            <img
              src="/brand/infinite-journey-logo-white.png"
              alt="Infinite Journey"
              width={264}
              height={157}
              loading="lazy"
              className="h-20 w-auto"
            />
          </Link>
          <p className="mt-3">Free PNR converter for travel agents.</p>
          <p className="mt-2 flex flex-col items-start">
            <a href={`tel:${CONTACT.phoneTel}`} className={`${a} font-medium`}>
              {CONTACT.phoneDisplay}
            </a>
            <a href={`https://wa.me/${CONTACT.whatsapp}`} className={a}>
              WhatsApp
            </a>
            <a href={CONTACT.website} className={a}>
              {CONTACT.websiteDisplay}
            </a>
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="font-semibold text-white">Pages</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className={a}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="font-semibold text-white">Privacy</p>
          <p className="mt-2">
            Your PNR is read inside your browser. It is not uploaded, logged or stored. Agency branding and display
            options are saved only on your device.
          </p>
        </div>
        <div>
          <p className="font-semibold text-white">Data</p>
          <p className="mt-2">
            Airports:{" "}
            <a href="https://ourairports.com/data/" className="text-white underline underline-offset-4">
              OurAirports
            </a>{" "}
            (public domain). Airlines:{" "}
            <a href="https://openflights.org/data.php" className="text-white underline underline-offset-4">
              OpenFlights
            </a>{" "}
            (
            <a
              href="https://opendatacommons.org/licenses/odbl/1-0/"
              className="text-white underline underline-offset-4"
            >
              ODbL
            </a>
            ). Time zones: mwgg/Airports (MIT) and the IANA tz database.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-site flex-wrap justify-between gap-2 px-4 py-4 text-xs sm:px-6">
          <div className="space-y-1">
            <p>
              No live GDS or airline connection. Verify flight details with the airline or issuing agency before travel.
            </p>
            <p>
              Airline names and logos are trademarks of their respective owners and are shown for identification only.
            </p>
          </div>
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <span>© {CONTACT.company}</span>
            <span>
              Developed by{" "}
              <a
                href="https://masif.tech/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold tracking-wide text-white underline-offset-4 hover:underline focus-visible:underline"
              >
                ASIF RANA
              </a>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
