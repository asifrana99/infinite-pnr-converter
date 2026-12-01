# Infinite Journey – PNR Converter (Milestone 1: core engine)

Implemented and tested: PNR parser (Amadeus, Sabre, Galileo, Worldspan layouts), GDS detection,
itinerary builder (year inference, arrival date, UTC-based durations, layovers), time-zone maths.

Run tests (no install needed beyond ts-node): `ts-node --transpile-only tests/pnr.test.ts`

## Support level (honest)

- Amadeus, Sabre: basic (documented layouts, synthetic samples only)
- Galileo, Worldspan: experimental (need real, anonymised samples)
- Unmarked layouts parse but GDS is reported as "unknown"

## Data

`src/lib/aviation/*` hold SEED data (12 airports, 10 airlines). Replace with full datasets before the directories go live.

## Next milestones

2 Next.js shell, Tailwind/shadcn, converter UI · 3 itinerary view + WhatsApp · 4 PDF · 5 directories · 6 README/deploy/hardening
