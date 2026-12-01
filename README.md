# Infinite Journey – PNR Converter

A free, private PNR converter for travel agents by [Infinite Journey](https://infinitejourney.com.pk/).
Agents paste GDS itinerary lines; the browser turns them into a clear itinerary. **No live GDS connection, and
PNR text never leaves the device.**

Format support: [SUPPORT.md](SUPPORT.md).

## Setup

Requires Node 20+ and npm.

```bash
npm install
cp .env.example .env.local   # optional for now
npm run dev                  # http://localhost:3000
```

## Scripts

| Script                            | What it does                                                            |
| --------------------------------- | ----------------------------------------------------------------------- |
| `npm run dev`                     | Development server                                                      |
| `npm test`                        | Vitest unit tests (`tests/`)                                            |
| `npm run lint`                    | ESLint (Next + TypeScript + Prettier compat; `any` banned in `src/lib`) |
| `npm run typecheck`               | `tsc --noEmit`                                                          |
| `npm run format` / `format:check` | Prettier                                                                |
| `npm run build`                   | Production build                                                        |
| `npm run ci`                      | lint → typecheck → test → build (same as `.github/workflows/ci.yml`)    |

## Layout

```
src/lib/pnr/       parser.ts detector.ts passengers.ts shared.ts itinerary.ts classes.ts statuses.ts issues.ts gds/*
src/lib/aviation/  airports.ts airlines.ts countries.ts airports-directory.ts timezones.ts (DST-aware, no dependency)
src/data/          generated JSON (committed): airports, airports-directory, airlines, countries, meta
data/              curated inputs: airline-overrides.json, airport-overrides.json, logos.json; reports/
scripts/           data pipeline: fetch-sources.mts, build-data.mts, lib/
src/types/         pnr.ts itinerary.ts
src/app/           Next.js App Router (placeholder home until Milestone 3)
tests/             Vitest
```

Parsing and calculation are pure functions in `src/lib` with no React. The UI only renders `Itinerary` objects.

## Data refresh

```bash
npm run data          # = data:fetch (downloads to .cache/, git-ignored) + data:build
```

The build fails if there are fewer than 9,000 airports or 750 airlines, a duplicate airport code, or an
invalid time zone. Review `data/reports/data-build-report.md` after every refresh (duplicates, time-zone
decisions, ceased/replaced airlines, shared codes) and commit the regenerated `src/data/` files.
Fix data in `data/*-overrides.json`, never by hand-editing `src/data/`. Licences: [ATTRIBUTION.md](ATTRIBUTION.md).

## Status

Milestone 1 (foundation) and Milestone 2 (data) complete. Original engine notes: `README.engine.md`.
