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
src/lib/aviation/  airports.ts airlines.ts (SEED data until Milestone 2) timezones.ts (DST-aware, no dependency)
src/types/         pnr.ts itinerary.ts
src/app/           Next.js App Router (placeholder home until Milestone 3)
tests/             Vitest
```

Parsing and calculation are pure functions in `src/lib` with no React. The UI only renders `Itinerary` objects.

## Status

Milestone 1 (foundation) complete. Original engine notes: `README.engine.md`.
