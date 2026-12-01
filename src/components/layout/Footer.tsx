import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 bg-navy text-blue-100 print:hidden">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-base font-semibold text-white">Infinite Journey</p>
          <p className="mt-2">Free PNR converter for travel agents.</p>
          <p className="mt-2 flex gap-4">
            <Link href="/airlines" className="inline-block py-2 text-white underline-offset-4 hover:underline">
              Airlines
            </Link>
            <Link href="/airports" className="inline-block py-2 text-white underline-offset-4 hover:underline">
              Airports
            </Link>
          </p>
          <p className="mt-2 flex flex-col items-start">
            <a
              href="tel:+923111147247"
              className="inline-block py-2 font-medium text-white underline-offset-4 hover:underline"
            >
              03111 147 247
            </a>
            <a
              href="https://infinitejourney.com.pk/"
              className="inline-block py-2 text-white underline-offset-4 hover:underline"
            >
              infinitejourney.com.pk
            </a>
          </p>
        </div>
        <div>
          <p className="font-semibold text-white">Privacy</p>
          <p className="mt-2">
            Your PNR is read inside your browser. It is not uploaded, logged or stored. Agency branding and display
            options are saved only on your device.
          </p>
        </div>
        <div>
          <p className="font-semibold text-white">Site</p>
          <p className="mt-1 flex flex-wrap gap-x-4">
            {[
              ["/help", "Help"],
              ["/about", "About"],
              ["/contact", "Contact"],
              ["/privacy-policy", "Privacy"],
              ["/terms", "Terms"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="inline-block py-2 text-white underline-offset-4 hover:underline">
                {label}
              </Link>
            ))}
          </p>
          <p className="mt-4 font-semibold text-white">Data</p>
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
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs sm:px-6">
          No live GDS or airline connection. Verify flight details with the airline or issuing agency before travel.
        </p>
      </div>
    </footer>
  );
}
