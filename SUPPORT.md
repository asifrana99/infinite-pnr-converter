# Format support (kept honest)

Every row below has passing tests in `tests/`. **One** layout has been checked against a real agency booking
(an anonymised Amadeus PNR, `tests/fixtures/amadeus-real-1.txt`); every other sample is synthetic. Real anonymised
samples from each GDS remain the biggest accuracy gain still available.

## How flight lines are read

1. Each GDS layout is tried first (also used as evidence for the GDS badge). Lines read by the tolerant reader are scored
   by their fingerprints instead (Sabre `*HK`, `/DCxx*`, `/E`; Galileo `1.` numbering; Amadeus `LHE-DOH`).
2. If none matches, a **tolerant structural reader** converts any line that clearly is a flight: optional line number, airline +
   flight, optional class, date, optional weekday, two airport codes (joined, `-`, `/` or space), status + seats,
   two times (24h or 12h with A/P/N/M), optional `+1`/`-1`/`#1`.
3. A line that looks like a flight but cannot be read is listed in the Issues panel with its line number; the rest
   still converts.
4. The GDS is named only with evidence (layout matches, Amadeus `RP/` header and element lines, Sabre section
   headers, Galileo `FONE-`/`TKTG-` lines). Otherwise the badge says **Format: not identified (converted anyway)**.

| Layout               | Status                                    | Tested with                                                                                                                                                                                                                                 |
| -------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Amadeus              | **basic; one real PNR + 8 full variants** | real anonymised PNR; hyphen and joined routes; with/without arrival dates; return with child; multi-city with tickets; overnight with `+1`; ARNK/OPEN/hotel; messy paste; segments only                                                     |
| Sabre                | basic (synthetic)                         | two full PNRs: sections, `1.1` names, `*C08` child, DOCS/CTCM hidden; **24h times, weekday digit, lines copied without their segment number** (recognised from `*HK`, `/DCxx*`, `/E`); 12h, `-1`, wrapped lines, `I/` infant, `01P` baggage |
| Galileo / Travelport | experimental (synthetic)                  | full PNR (header locator, `FONE-`, `TKTG-`, `SI.` DOCS hidden), dot numbering, `#1`/`+1`                                                                                                                                                    |
| Worldspan            | experimental (synthetic)                  | full PNR (names, phone and ticketing lines), class attached, no weekday                                                                                                                                                                     |
| No GDS markers       | converted, format "not identified"        | never guessed                                                                                                                                                                                                                               |
| Mixed layouts        | converted, reported as "mixed"            | warning, not resolved                                                                                                                                                                                                                       |

## Line types

| Feature                                                                                                                    | Status                                         |
| -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Route as `LHEDOH`, `LHE-DOH`, `LHE/DOH`, `LHE DOH`                                                                         | tested                                         |
| Arrival date printed after the times (`0325 0535  15DEC`), `+1`/`-1`/`#1`                                                  | tested                                         |
| Weekday as digit or letter; 24h and 12h (A/P, N = noon, M = midnight); 1- or 2-digit day                                   | tested                                         |
| Amadeus header (`RP/…` with locator) and AP, APE, TK, SSR, OSI, RM, FA, FB, FE, FP, FV, FM, OP… lines: recognised, ignored | tested                                         |
| Sabre sections (TKT/TIME LIMIT, PHONES, GENERAL FACTS, RECEIVED FROM…) and Galileo FONE-/TKTG-/header lines                | tested                                         |
| Ticket numbers from Amadeus FA/FB lines (with `/P` passenger link and `INF` tickets)                                       | tested; shown by default                       |
| Fare from FA lines                                                                                                         | tested; **hidden unless "Show fare" is on**    |
| Passport/ID/contact lines (SSR DOCS/DOCA/DOCO/FOID/PSPT/PCTC, CTCM/CTCE): skipped, never stored or output                  | tested (leak test on every fixture and output) |
| Lowercase, tabs, CRLF / CR line endings, blank lines, multiple spaces, wrapped flight lines                                | tested                                         |
| Leading `-`, `>`, `•` bullets; `1)`, `1-`, `01` numbering                                                                  | tested                                         |
| Airline codes with a digit (9P, G9, 3U); 4-digit flight numbers; codeshare `*`                                             | tested                                         |
| `OPERATED BY` line or segment tail; aircraft type; explicit `MEAL x`; `DEP/ARR TERMINAL`; airline locator (`QR/ABC123`)    | tested, best effort                            |
| `ARNK`, `OPEN` and non-air (HHL, HTL, CAR, MIS, OTH, INS, RAIL…) segments: skipped with a note                             | tested                                         |
| `GK` passive segment: flagged "not a live booking"; unknown status codes kept and marked "unknown"                         | tested                                         |
| Baggage (`2PC`, `23K`, `01P`, `-DXBLHR-30K`)                                                                               | tested, best effort                            |
| Several passengers per line; CHD / INF markers; counts of adults, children, infants                                        | tested                                         |
| Random junk input                                                                                                          | fuzz-tested: never throws                      |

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

Airline confirmation emails, baggage screenshots (OCR), Sabre/Galileo/Worldspan ticket records (ticket numbers are read from Amadeus FA/FB lines only), fare breakdowns and taxes.

## Data

Airports: 9,054 with an IATA code (OurAirports), every time zone validated. Airlines: 969 records
(OpenFlights, active only, plus curated corrections for Pakistani and Gulf carriers). Codes not in the
data show a "not in our database" warning and no duration; nothing is invented. Sources and licences:
[ATTRIBUTION.md](ATTRIBUTION.md).
