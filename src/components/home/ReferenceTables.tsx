import { CABIN_LABELS, CLASS_TO_CABIN, CABIN_DISCLAIMER, type Cabin } from "@/lib/pnr/classes";
import { STATUS_TABLE, type StatusFamily } from "@/lib/pnr/statuses";

const FAMILY_LABEL: Record<StatusFamily, string> = {
  confirmed: "Confirmed",
  reconfirmed: "Confirmed after a change",
  waitlisted: "Waitlisted or requested",
  cancelled: "Cancelled or unable",
  passive: "Passive (not live)",
  unknown: "Other",
};

export function ReferenceTables() {
  const cabins = (Object.keys(CABIN_LABELS) as Cabin[]).map((c) => ({
    cabin: CABIN_LABELS[c],
    letters: Object.entries(CLASS_TO_CABIN)
      .filter(([, v]) => v === c)
      .map(([k]) => k),
  }));
  const th = "border-b px-3 py-2 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase";
  const td = "border-b px-3 py-2 align-top text-sm text-slate-800";
  return (
    <section aria-labelledby="codes-title" className="mx-auto max-w-site px-4 sm:px-6 print:hidden">
      <h2 id="codes-title" className="text-2xl font-semibold text-navy">
        Reading a flight line
      </h2>
      <p className="mt-2 max-w-3xl text-slate-700">
        In <code className="rounded bg-white px-1 font-mono text-sm">1 EK 621 K 12OCT 1 LHEDXB HK1 0900 1100</code>, EK
        is the airline, 621 the flight number, K the booking class, 12OCT the departure date, LHEDXB the route (Lahore
        to Dubai), HK1 the status with one seat, then the local departure and arrival times.
      </p>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full border-collapse">
            <caption className="px-3 pt-3 text-left text-sm font-semibold text-navy">Booking class to cabin</caption>
            <thead>
              <tr>
                <th scope="col" className={th}>
                  Cabin
                </th>
                <th scope="col" className={th}>
                  Class letters
                </th>
              </tr>
            </thead>
            <tbody>
              {cabins.map((c) => (
                <tr key={c.cabin}>
                  <th scope="row" className={`${td} text-left font-medium whitespace-nowrap`}>
                    {c.cabin}
                  </th>
                  <td className={`${td} font-mono`}>{c.letters.join(" ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-3 py-2 text-xs text-slate-500">{CABIN_DISCLAIMER}</p>
        </div>
        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full border-collapse">
            <caption className="px-3 pt-3 text-left text-sm font-semibold text-navy">Segment status codes</caption>
            <thead>
              <tr>
                <th scope="col" className={th}>
                  Code
                </th>
                <th scope="col" className={th}>
                  Meaning
                </th>
                <th scope="col" className={th}>
                  Group
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.values(STATUS_TABLE).map((s) => (
                <tr key={s.code}>
                  <th scope="row" className={`${td} text-left font-mono font-medium`}>
                    {s.code}
                  </th>
                  <td className={td}>{s.label}</td>
                  <td className={td}>{FAMILY_LABEL[s.family]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
