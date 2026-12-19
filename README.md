# Infinite Journey – PNR Converter

A free, private PNR converter for travel agents by [Infinite Journey](https://infinitejourney.com.pk/).
Agents paste GDS booking text (Amadeus, Sabre, Galileo, Worldspan); the browser turns it into a clear itinerary
with local times, durations and connections, ready to copy, send on WhatsApp, print or save as a branded PDF.
Includes airline and airport code directories.

**No live GDS connection, and PNR text never leaves the device.** Format support: [SUPPORT.md](SUPPORT.md).
Data sources and licences: [ATTRIBUTION.md](ATTRIBUTION.md).

## Setup

Requires Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local   # optional locally; see "Environment variables"
npm run dev                  # http://localhost:3000
```

## Environment variables

All are optional for local development. In production set them **before the build**: pages are prerendered.

| Variable                                          | Used for                                                                                                                                                                       | Default                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                            | Canonical URLs, sitemap.xml, robots.txt, Open Graph, JSON-LD                                                                                                                   | `https://pnr.infinitejourney.com.pk`                    |
| `NEXT_PUBLIC_AGENCY_NAME` / `_PHONE` / `_WEBSITE` | Default agency branding in the converter                                                                                                                                       | Infinite Journey, 03111 147 247, infinitejourney.com.pk |
| `CONTACT_FORM_ENDPOINT`                           | Where contact messages are POSTed as JSON `{name, reply, message, source}` (form service or webhook). Empty = the form is hidden and the Contact page shows phone and WhatsApp | empty                                                   |
| `CONTACT_FORM_TOKEN`                              | Optional `Authorization: Bearer` token sent to the endpoint (server-side only)                                                                                                 | empty                                                   |
| `CONTACT_RATE_LIMIT_PER_HOUR`                     | Contact messages per IP per hour, per server instance                                                                                                                          | 5                                                       |

## Scripts

| Script                                        | What it does                                                                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                 | Development server at http://localhost:3000                                                                                  |
| `npm run build` / `npm start`                 | Production build (about 5,800 prerendered pages, ~2–3 minutes) / serve it                                                    |
| `npm test`                                    | Vitest unit tests (`tests/`)                                                                                                 |
| `npm run test:e2e`                            | Playwright browser tests on desktop and phone (`e2e/`). Run `npm run build` first and `npx playwright install chromium` once |
| `npm run lint` / `typecheck` / `format:check` | ESLint, TypeScript, Prettier                                                                                                 |
| `npm run ci`                                  | lint → typecheck → unit tests → build → browser tests                                                                        |
| `npm run data`                                | Re-download open datasets and regenerate `src/data/` and `public/flags/` (see below)                                         |
| `npm run docs:screenshots`                    | Regenerate the screenshots on /help (after `npm run build`)                                                                  |

## Project layout

```
src/app/            Pages: / (converter), /airlines, /airline/[iata], /airports, /airport/[iata], /country/[slug],
                    /about, /help, /contact, /privacy-policy, /terms; api/contact; sitemap, robots, OG image
src/proxy.ts        308 lowercase redirects and real 404s for detail routes
src/components/     pnr/ itinerary/ pdf/ airlines/ airports/ directory/ content/ home/ layout/
src/lib/pnr/        parser, GDS layouts, itinerary builder, corrections, samples (pure functions, no React)
src/lib/format/     text layouts, WhatsApp message, journeys, dates, passenger names
src/lib/aviation/   airports, airlines, countries, time zones (DST-aware, no dependency)
src/lib/pdf/        react-pdf fonts and browser-side PDF builder (loaded only when a PDF is requested)
src/data/           generated JSON (committed); do not edit by hand
data/               curated inputs: airline-overrides.json, airport-overrides.json, logos.json; reports/
scripts/            data pipeline (fetch-sources.mts, build-data.mts, lib/)
tests/ e2e/         Vitest and Playwright
```

## Data refresh

```bash
npm run data          # = data:fetch (downloads to .cache/, git-ignored) + data:build
```

The build fails if there are fewer than 9,000 airports or 750 airlines, a duplicate airport code, or an invalid time
zone. Review `data/reports/data-build-report.md` after every refresh (duplicates, time-zone decisions, ceased and
replaced airlines, shared codes), run the tests, and commit the regenerated files. Fix data in
`data/*-overrides.json`, never by editing `src/data/` directly.

## Hotels data

The finder is at `/hotels`, `/hotels/makkah` and `/hotels/madinah`; its filters live in the URL, e.g.
`/hotels/makkah?cat=economy,5-star&access=walking`. `npm run dev` adds the invented DEMO hotels from
`tests/fixtures/hotels/`; a production build never contains them and shows "No published hotels yet" until real hotels
are published. Each published hotel has a page at `/hotel/{slug}`; unpublished ones are a 404. The shortlist is kept in
the browser, and its PDF and image are made there too. Set the name for the "Verified by" line in
`src/lib/hotels/config.ts`. Staff edit `data/hotels/hotels.csv` (see [the staff guide](docs/HOTELS_STAFF_GUIDE.md) and the [column reference](docs/HOTELS_DATA_GUIDE.md)).

| Script                         | What it does                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run hotels:build`         | Checks every row, adds calculated distances, writes `src/data/hotels.json` and `src/data/hotels/{slug}.json`, prints a report                          |
| `npm run hotels:check`         | Part of `npm run build`: stops it if a published hotel has no distance source, no verifier, conflicting sources, or a photo without credit and licence |
| `npm run check:live`           | Browser checks of the hotel pages on the live website                                                                                                  |
| `npm run hotels:import-images` | Photos from `hotels-source/` (git-ignored) to `public/hotels/{slug}/`, only with a credit, licence and source page                                     |
| `npm run hotels:seed-osm`      | Lists OpenStreetMap hotels in `data/hotels/osm-candidates.csv` for review; never published automatically                                               |

Only rows with `publish=TRUE` that pass every check reach `src/data/`. Calculated distances go to the points in
`src/lib/hotels/reference.ts`.

## Airline logos

Logos are self-hosted; the site never hotlinks them. `npm run logos:fetch` downloads freely licensed logos of the
major airlines from Wikimedia Commons (matched by IATA and ICAO code on Wikidata) into `logos-source/` and records
each source and licence in `data/logo-sources.json`. You can also put your own files in `logos-source/`
(git-ignored), named by IATA code (`EK.svg`, `QR.png`, `9P.webp`), then:

```bash
npm run logos:import
```

This writes 256x256 PNGs to `public/airlines/{iata}.png` and updates `data/logos.json`. It skips invalid, oversized
(over 2 MB), tiny, unknown-code and duplicate files, and prints the coverage report with the top airlines still
missing. Commit `public/airlines/` and `data/logos.json`, then rebuild. Airlines without a logo show the navy code
badge everywhere (site, PDF, Copy image).

## Privacy and security

- PNR parsing, itinerary building, PDF creation and text/WhatsApp formatting all run in the browser. A Playwright test
  checks that converting and creating a PDF send no request carrying PNR text.
- No analytics, cookies or third-party scripts. Agency branding and display options use `localStorage` only.
- Security headers (CSP, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy, HSTS) are set in
  `next.config.ts`. Pages are static, so the CSP uses `'unsafe-inline'` instead of per-request nonces (the Next.js
  "without nonces" pattern); no third-party origins are allowed.
- The contact form validates input with Zod, has a honeypot, and is rate limited in memory per server instance (use a
  shared store such as Upstash Redis if abuse appears). Messages are forwarded, never stored.

## Deploying

The project is a standard Next.js 16 app. `vercel.json` pins the build commands and the Mumbai region (`bom1`, closest
to Pakistan). On Vercel: import the GitHub repository, set the environment variables above for Production, deploy,
then add the custom domain. Any Node host also works: `npm ci && npm run build && npm start` (port 3000).

## Limitations

- Amadeus and Sabre: basic support; Galileo and Worldspan: experimental. All tests use invented samples; real
  anonymised PNRs from the agency are the biggest accuracy gain still available.
- Airline confirmation emails, baggage screenshots, invoices and saved itineraries are not built (v2).
- OpenFlights airline data is partly out of date; known ceased airlines are removed but some listed ones may no
  longer operate. Cabin names are the usual meaning of a booking class, not airline-specific.
- No airline logos (only licensed logos may be added; see `data/logos.json`).
- Brand: the Infinite Journey logo is in `public/brand/` (colour for the header, white for the footer, PDF and share image).
  To replace it, keep the same file names and sizes.

## Licence notes

Airline data in `src/data/airlines.json` is derived from OpenFlights and is available under the ODbL 1.0; the site
must keep the OpenFlights attribution (footer and airline directory). See [ATTRIBUTION.md](ATTRIBUTION.md) for all
sources, fonts and flags.
