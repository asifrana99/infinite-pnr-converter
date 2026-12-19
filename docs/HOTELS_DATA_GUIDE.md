# Hotel data guide for staff

How to verify, publish and unpublish a hotel, step by step: [HOTELS_STAFF_GUIDE.md](HOTELS_STAFF_GUIDE.md). This page is
the reference for the spreadsheet's columns, sources and photos.

You add hotels in one spreadsheet, `data/hotels/hotels.csv`. One row is one hotel. Nothing appears on the website until
`publish` is `TRUE` and every check passes.

**The project's GitHub repository is public.** Anyone can read this spreadsheet, including draft rows and the `notes`
column. Never type contract rates, supplier contacts or anything private in it.

## The short version

1. Open `data/hotels/hotels.csv` and fill in a row (columns below).
2. Run `npm run hotels:build` and read the report. Fix what it lists for your rows and run it again; new checks can
   appear once the first ones are fixed.
3. When someone at the agency has confirmed the details, set `publish` to `TRUE` and fill `verified_by` and
   `verified_at`.
4. Run `npm run hotels:build` again, then `npm run hotels:check` and `npm test`.
5. Commit and push. The website updates by itself a few minutes later.

If you do not use the command line, do step 1 and send the file to whoever runs the website.

## Saving the file

- Save as **CSV UTF-8 (Comma delimited)**. Plain "CSV" damages Arabic names, and the build refuses it.
- Excel likes to change dates. They must stay as `2026-12-17`. Format the date columns as **Text** before typing, or use
  Google Sheets with the column set to plain text.
- Do not rename, add or remove columns.

## What counts as a source

Best first:

1. The hotel itself: its website, contract or an email from it
2. The supplier's sheet
3. The hotel group's website, such as Accor or IHG
4. A public listing, only as a lead to confirm with the hotel

Copy the number exactly as published. Never estimate. If nobody publishes it, leave the cell empty and the website says
"Not listed". Do not copy text or photos from booking sites.

## Columns

Required to publish: `name`, `city`, `category`, `area`, `access`, `verified_by`, `verified_at` and the first distance
(`dist1_value`, `dist1_unit`, `dist1_from`, `dist1_source`, `dist1_date`).

| Column                   | What to write                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `publish`                | `TRUE` to show the hotel, `FALSE` to keep it as a draft                                                 |
| `slug`                   | The web address, e.g. `makarem-ajyad-makkah`. If empty it is made from the name. Do not change it later |
| `name`, `name_ar`        | English name; Arabic name if known                                                                      |
| `city`                   | `makkah` or `madinah`                                                                                   |
| `category`               | `economy`, `3-star`, `4-star` or `5-star`. See below                                                    |
| `official_stars`         | 1 to 5 as published. Leave empty if unclassified or unknown                                             |
| `stars_source`           | Who published the stars. Needed when `official_stars` is filled                                         |
| `area`                   | District, e.g. `Ajyad`, `Misfalah`, `Aziziyah`, `Markaziyah North`. Spell it the same way every time    |
| `street`, `address_note` | Street name; anything that helps find the hotel                                                         |
| `lat`, `lon`             | Map position, e.g. `21.4199` and `39.8270`. Used for our own calculated distance                        |
| `dist1_value`, `_unit`   | The published number and `m`, `km` or `min-walk`. "5 min walk" is `5` and `min-walk`                    |
| `dist1_from`, `_gate`    | What it was measured to: `haram`, `nabawi` or `gate`. For a gate, write its name in `dist1_gate`        |
| `dist1_measure`          | `walking`, `straight-line`, or `unspecified` when the source does not say                               |
| `dist1_source`, `_url`   | Where you read it, e.g. `Hotel website`; the page address if it is public                               |
| `dist1_date`             | The day you read it                                                                                     |
| `dist2_...`              | A second source, if there is one. Put the one you trust most in `dist1`                                 |
| `access`                 | `walking`, `walking-shuttle` or `shuttle-only`. You decide this; it is never worked out for you         |
| `walk_minutes_published` | Walking minutes, only if a source states them                                                           |
| `shuttle_...`            | `available` and `free` are `TRUE` or `FALSE`; `frequency`, `hours` and `note` are text                  |
| `nearest_gate`           | Gate name, only if published                                                                            |
| `details_source`         | Where the street, gate, shuttle or walking time came from. Needed when any of those is filled           |
| `features`               | Separate with a bar: `Haram view\|Family rooms`                                                         |
| `website`                | The hotel's own site, starting with `https://`                                                          |
| `verified_by`, `_at`     | `Infinite Journey` and the date someone confirmed the row. Needed to publish. See below                 |
| `status`                 | `active`, `renovating` or `closed`. Closed hotels are never shown                                       |
| `notes`                  | Reminders for staff. Not shown on the website, but public on GitHub                                     |

A source that uses feet or miles must be converted (1 mile = 1.61 km, 1,000 ft = 305 m). Say so in `notes`.

## The verified line

A hotel page shows "Verified by [name] on [date]". The date is the row's `verified_at`. The name is set once for the whole
website in `src/lib/hotels/config.ts` (`HOTEL_VERIFIER_NAME`). It is empty for now, and until it is filled the website
build stops if any hotel is published.

## Choosing the category

- `5-star`, `4-star`, `3-star`: follow the official stars, or the supplier's rating if the hotel has none.
- `economy`: 1 and 2 star hotels, plus budget hotels with no star rating that you choose to put here. The build refuses
  a hotel with 3 or more stars in economy, and a 1 or 2 star hotel anywhere else.

Each hotel has exactly one category.

## Finding map positions

`npm run hotels:seed-osm` downloads the hotels OpenStreetMap knows in both cities to `data/hotels/osm-candidates.csv`,
nearest first. Use it to find names and copy `lat` and `lon`. Check each one on a map: volunteers enter this data, and
its star ratings are not official. The file is replaced every time the command runs, so do your work in `hotels.csv`.

## Photos

Use only photos you have permission to publish: from the hotel, the supplier, your own staff, or Wikimedia Commons.
Never take one from Booking.com, another booking site or Google: the import refuses those addresses. A hotel without a
cleared photo shows a neutral placeholder.

1. Publish the hotel first. Photos of drafts are refused, because every imported photo is public.
2. Put the photo in `hotels-source/images/`, named with the slug: `makarem-ajyad-makkah.jpg`. JPG, PNG or WebP, at least
   960 x 600 pixels. It is cropped to that shape around the centre.
3. Add a row to `hotels-source/images.csv` with the columns `slug,alt,credit,licence,sourceUrl`. For example:
   `makarem-ajyad-makkah,Front of the hotel from Ajyad Street,Makarem Hotels,Used with permission,https://the-hotels-own-website/`
   All five are needed. `sourceUrl` is the page the photo came from; for a photo sent by email, use the hotel's or
   supplier's website. They are recorded in `data/hotels/photo-credits.json` and shown on the hotel's page.
4. Run `npm run hotels:import-images`, then `npm run hotels:build`.

The originals in `hotels-source/` stay on your computer. Keep a backup, along with the permission emails.

## Reading the report

- **SKIPPED**: marked `TRUE` but left off the website. Fix these first.
- **CONFLICTING SOURCES**: the two distances in the row are more than double apart. The hotel cannot be published until a
  verifier keeps one of them. See the staff guide.
- **Published distance far from our calculation**: more than 40% apart. The hotel still shows. Our calculation goes to the
  middle of the mosque, so hotels right beside it are often listed here and may be fine.
- **Drafts**: what each still needs before it can be published.

## Removing a hotel

See "Unpublish a hotel" in the [staff guide](HOTELS_STAFF_GUIDE.md).

Check every hotel again each season. Hotels close, rename and change their shuttles.
