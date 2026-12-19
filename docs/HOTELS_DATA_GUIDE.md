# Hotel data guide for staff

To add, change or hide a hotel, start with the one-page guide: [ADD_A_HOTEL.md](ADD_A_HOTEL.md). This page is the
reference for every column, sources and photos.

You add hotels in one spreadsheet, `data/hotels/hotels.csv`. One row is one hotel. Nothing appears on the website until
`publish` is `TRUE` and every check passes.

**The project's GitHub repository is public.** Anyone can read this spreadsheet, including draft rows and the `notes`
column. Never type contract rates, supplier contacts or anything private in it.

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
so. Do not copy text or photos from booking sites.

## Columns

Required to publish: `name` and `city`. An empty `category` puts the hotel under "Category to be confirmed", unless
`official_stars` is filled; an empty `distance` shows "Distance: ask Infinite Journey". The columns may be in any order, and the rest of a row may be left out.

| Column                   | What to write                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `publish`                | `TRUE` to show the hotel, `FALSE` to keep it as a draft                                                 |
| `slug`                   | The web address, e.g. `makarem-ajyad-makkah`. If empty it is made from the name. Do not change it later |
| `name`, `name_ar`        | English name; Arabic name if known                                                                      |
| `city`                   | `makkah` or `madinah`                                                                                   |
| `category`               | `economy`, `3-star`, `4-star` or `5-star`, or empty. See below                                          |
| `official_stars`         | 1 to 5 as published. Leave empty if unclassified or unknown                                             |
| `stars_source`           | Who published the stars. Needed when `official_stars` is filled                                         |
| `stars_differ`           | `TRUE` when sources give different ratings: write the higher one, and the website says they differ      |
| `area`                   | District, e.g. `Ajyad`, `Misfalah`, `Aziziyah`, `Markaziyah North`. Spell it the same way every time    |
| `street`, `address_note` | Street name; anything that helps find the hotel                                                         |
| `lat`, `lon`             | Map position, e.g. `21.4199` and `39.8270`. Used for our own calculated distance                        |
| `distance`               | Our own figure: `600 m`, `550-600 m`, `1.2 km` or `7 min walk`. Shown as provided by Infinite Journey   |
| `dist1_value`, `_unit`   | Another source's number and `m`, `km` or `min-walk`, instead of `distance`. A range is fine: `400-500`  |
| `dist1_from`, `_gate`    | What it was measured to: `haram`, `nabawi` or `gate`. For a gate, write its name in `dist1_gate`        |
| `dist1_measure`          | `walking`, `straight-line`, or `unspecified` when the source does not say                               |
| `dist1_source`, `_url`   | Where you read it, e.g. `Hotel website`; the page address if it is public                               |
| `dist1_date`             | The day you read it, or the date of our own figure. Required for every source except our own            |
| `dist2_...`              | A second source, if there is one. Both are shown. Put the one you trust most in `dist1`                 |
| `access`                 | `walking`, `walking-shuttle` or `shuttle-only`. You decide this; it is never worked out for you         |
| `walk_minutes_published` | Walking minutes, only if a source states them                                                           |
| `shuttle_...`            | `available` and `free` are `TRUE` or `FALSE`; `frequency`, `hours` and `note` are text                  |
| `nearest_gate`           | Gate name, only if published                                                                            |
| `details_source`         | Where the street, gate, shuttle or walking time came from. Needed when any of those is filled           |
| `features`               | Separate with a bar: `Haram view\|Family rooms`                                                         |
| `website`                | The hotel's own site, starting with `https://`                                                          |
| `status`                 | `active`, `renovating` or `closed`. Closed hotels are never shown                                       |
| `notes`                  | Reminders for staff. Not shown on the website, but public on GitHub                                     |

A source that uses feet or miles must be converted (1 mile = 1.61 km, 1,000 ft = 305 m). Say so in `notes`.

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

Free photos only. A hotel's photo must be a file on Wikimedia Commons with one of these licences: CC0, CC BY, CC BY-SA or
Public domain. The file's title or description must clearly name that hotel. Check that its source makes sense: a
"free" photo copied from a news or booking site is not free. Unsplash and Pexels photos may only be used as general
pictures of a city. Booking-site and Google photos are never allowed, and the import refuses them. A hotel without a free
photo shows a neutral placeholder.

1. Publish the hotel first. Photos of hidden hotels are refused, because every imported photo is public.
2. Put the photo in `hotels-source/images/`, named with the slug: `makarem-ajyad-makkah.jpg`. JPG, PNG or WebP, at least
   960 x 600 pixels. It is cropped to that shape around the centre.
3. Add a row to `hotels-source/images.csv` with the columns `slug,alt,credit,licence,sourceUrl`. For example:
   `makarem-ajyad-makkah,Front of the hotel,Author's name,CC BY-SA 4.0,https://commons.wikimedia.org/wiki/File:Name.jpg`
   All five are needed and are on the photo's Commons page. They are recorded in `data/hotels/photo-credits.json` and
   shown on the hotel's page.
4. Run `npm run hotels:import-images`, then `npm run hotels:build`.

The pictures of the two cities on `/hotels` work the same way, with the names `area-makkah` and `area-madinah`.

The originals in `hotels-source/` stay on your computer.

## Reading the report

- **SKIPPED**: marked `TRUE` but left off the website. Fix these first.
- **Sources disagree**: the two distances in the row are more than double apart. The website shows both with their
  sources. Ask the hotel, then correct the row.
- **Published distance far from our calculation**: more than 40% apart. The hotel still shows. Our calculation goes to the
  middle of the mosque, so hotels right beside it are often listed here and may be fine.
- **Drafts**: what each still needs before it can be published.

## Removing a hotel

Set `publish` to `FALSE`. If it has a photo, also delete its folder in `public/hotels/` and its entry in
`data/hotels/photo-credits.json`.

Check every hotel again each season. Hotels close, rename and change their shuttles.
