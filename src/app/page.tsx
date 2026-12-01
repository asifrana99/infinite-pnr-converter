import { Badge } from "@/components/ui/badge";
import { GDS_PARSERS } from "@/lib/pnr/parser";

// Milestone 1 placeholder. The converter UI arrives in Milestone 3 (build plan §9).
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-16">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.svg" alt="Infinite Journey" width={240} height={48} />
      <h1 className="text-3xl font-semibold tracking-tight text-primary">PNR Converter</h1>
      <p className="text-muted-foreground">
        The converter is being built. This page is a placeholder for Milestone 1 (foundation); the parsing engine is in
        place and tested.
      </p>
      <section aria-labelledby="support">
        <h2 id="support" className="mb-2 text-sm font-medium">
          Layouts the engine reads today
        </h2>
        <ul className="flex flex-wrap gap-2">
          {Object.values(GDS_PARSERS).map((p) => (
            <li key={p.id}>
              <Badge variant="outline">
                {p.label} · {p.support}
              </Badge>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-muted-foreground">
        No live GDS connection. Verify flight details with the airline or issuing agency before travel.
      </p>
    </main>
  );
}
