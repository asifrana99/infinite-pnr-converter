# Format support (kept honest)

Every row below has passing tests in `tests/`. Samples are **synthetic**: nothing has yet been checked
against real agency PNRs, so no layout is called "full" support. Real anonymised samples (plan §18) are
the biggest accuracy gain still available.

| Layout               | Status                | Example                                                  | Tested                                                                                             |
| -------------------- | --------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Amadeus              | basic                 | `1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100  12OCT E 77W` | detection, 24h, `+1`/`#1`, arrival date, aircraft, RP-line locator, codeshare `*`, 4-digit flights |
| Sabre                | basic                 | `1 EK 621K 12OCT M LHEDXB*HK1 900A 1100A`                | detection, 12h, `-1`, wrapped lines, `1.1` names, `*C05` child, `I/` infant, `01P` baggage         |
| Galileo / Travelport | experimental          | `1. EK 621 K 12OCT LHEDXB HK1 0900 1100`                 | detection, `#1`/`+1`                                                                               |
| Worldspan            | experimental          | `1 EK 621K 12OCT LHEDXB HK1 900A 1100A`                  | detection                                                                                          |
| No GDS markers       | parsed, GDS "unknown" | `1 EK 621 K 12OCT LHEDXB HK1 0900 1100`                  | never guessed                                                                                      |
| Mixed layouts        | reported as "mixed"   | —                                                        | warning, not resolved                                                                              |

## Line types (all layouts)

| Feature                                                           | Status              |
| ----------------------------------------------------------------- | ------------------- |
| Lowercase, tabs, CRLF / CR line endings, no-break spaces          | tested              |
| Leading `-`, `>`, `•` bullets; `1)`, `1-`, `01` numbering         | tested              |
| Airline codes with a digit (9P, G9, 3U)                           | tested              |
| `OPERATED BY` line or segment tail                                | tested              |
| `ARNK` surface segment: skipped, noted, flagged on the connection | tested              |
| `GK` passive segment: flagged "not a live booking"                | tested              |
| Unknown status codes: kept, marked "unknown"                      | tested              |
| Terminal lines (`DEPART: TERMINAL 1`, `ARR-TERMINAL 3`)           | tested, best effort |
| Baggage (`2PC`, `23K`, `01P`, `-DXBLHR-30K`)                      | tested, best effort |
| Multiple passengers per line, CHD / INF markers                   | tested              |

## Converter output (Milestone 3)

| Feature                                                                                                     | Status                                                                     |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Layouts: two lines, two lines reordered, three lines, three lines reordered, table                          | unit + browser tested                                                      |
| Copy itinerary, download .txt                                                                               | browser tested (desktop + phone)                                           |
| Agent corrections (airports, times, arrival day) with live recalculation                                    | unit + browser tested                                                      |
| WhatsApp share link + copy message (plan §11 format; optional client number)                                | unit + browser tested                                                      |
| Branded PDF (A4, real selectable text, embedded Inter font, page X of Y on every page; flights never split) | unit tested with an 8-segment, 5-passenger booking + browser download test |
| Print (itinerary only, branding kept)                                                                       | browser tested                                                             |

## Directories (Milestone 5)

| Feature                                                                                                    | Status                                                         |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| /airlines: search by name, IATA, ICAO, callsign, country; country filter; show more; copy code             | unit + browser tested                                          |
| /airports: search by city, name, IATA, ICAO, country; country, size and sort filters; size tags; copy code | unit + browser tested                                          |
| /airline/{code} (every code), /airport/{code} (large + medium), /country/{slug}: static pages with JSON-LD | browser tested; 5,777 pages prerendered                        |
| Uppercase URLs redirect (308); unknown codes and small airfields return 404                                | unit + browser tested                                          |
| sitemap.xml (all detail pages) and robots.txt                                                              | unit + browser tested                                          |
| Lighthouse SEO                                                                                             | 100 on home, both directories and sample detail pages (mobile) |

## Site (Milestone 6)

| Feature                                                                                     | Status                                                   |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| About, Help (with screenshots), Contact, Privacy policy, Terms                              | browser tested                                           |
| Contact form: Zod validation, honeypot, rate limit, forwarding to CONTACT_FORM_ENDPOINT     | unit tested; form hidden until an endpoint is configured |
| Security headers (CSP, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy, HSTS) | browser tested                                           |
| No console errors or CSP violations (converter, PDF, directories, pages)                    | browser tested                                           |
| Structured data: WebApplication, FAQPage, Airline, Airport, BreadcrumbList; OG image        | browser tested                                           |

## Not supported yet (v2)

Airline confirmation emails, baggage screenshots (OCR), fare lines, ticket numbers.

## Data

Airports: 9,054 with an IATA code (OurAirports), every time zone validated. Airlines: 969 records
(OpenFlights, active only, plus curated corrections for Pakistani and Gulf carriers). Codes not in the
data show a "not in our database" warning and no duration; nothing is invented. Sources and licences:
[ATTRIBUTION.md](ATTRIBUTION.md).
