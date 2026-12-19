# Staff guide: verify, publish and unpublish a hotel

Hotels are kept in one spreadsheet, `data/hotels/hotels.csv`, one row per hotel. A row with `publish` set to `FALSE` is a
draft and is never on the website. What each column means is in the [data guide](HOTELS_DATA_GUIDE.md).

The spreadsheet is public on GitHub. Never type rates, supplier contacts or anything private in it.

## Who does what

- **Verifier**: confirms the details with the hotel or supplier and fills `verified_by` and `verified_at`.
- **Publisher**: runs the commands and pushes the change. It can be the same person.

Once, before the first hotel: write the verifier's name between the quotes in `src/lib/hotels/config.ts`
(`HOTEL_VERIFIER_NAME`). It is shown on every published hotel. The website cannot be built with a published hotel while it
is empty.

## 1. Verify

1. Find the hotel's row. Its `notes` say what was seen online. That is only a lead, not proof.
2. Ask the hotel or your supplier, or read the hotel's own website. Confirm:
   - the name, city, area and street
   - the star rating, and who says so
   - one distance: the number, its unit, what it was measured to, and how
   - walking, walking and shuttle, or shuttle only
3. Put the confirmed distance in the `dist1_` columns. Write who gave it in `dist1_source` and the day in `dist1_date`.
   Copy the number exactly; do not estimate.
4. Leave anything you could not confirm empty. The website says "Not listed".
5. Write `Infinite Journey` in `verified_by` and today's date in `verified_at`, like `2026-12-19`.
6. Remove the `SEED, unverified.` text from `notes`.

### If two sources disagree

The report lists these under **CONFLICTING SOURCES**. The hotel stays blocked until the verifier decides:

1. Ask the hotel which distance is right.
2. Keep that one in the `dist1_` columns, with its source and date.
3. Empty all the `dist2_` columns. Write the other figure in `notes` so the history is kept.

Waiting for a decision now: Raffles Makkah Palace, Le Méridien Towers Makkah and Pullman ZamZam Madina.

## 2. Publish

1. Set `publish` to `TRUE` and save as **CSV UTF-8**.
2. Run `npm run hotels:build`. The hotel must be counted under **Published**. If it is under **SKIPPED**, fix what is listed
   and run it again.
3. If you have a photo you are allowed to use, add it now ([how](HOTELS_DATA_GUIDE.md#photos)). Without one the page shows
   "Photo not available", which is fine.
4. Run `npm run hotels:check`, then `npm test`.
5. Commit and push. The website updates a few minutes later.
6. Open the hotel's page and compare it with your source.

The check runs again when the website is built. It **stops the update**, and the old website stays online, if a published
hotel has:

- no distance, or a distance without a source or date
- two sources that disagree
- no verifier or verification date, or no verifier name in `config.ts`
- a photo without its credit, licence, source page or description

## 3. Unpublish

Do this at once when a hotel closes, changes its name or a detail turns out to be wrong.

1. Set `publish` to `FALSE`. Keep the row, and write the reason and date in `notes`.
2. If the hotel has a photo, delete its folder in `public/hotels/` and its entry in `data/hotels/photo-credits.json`.
3. Run `npm run hotels:build`, `npm run hotels:check` and `npm test`.
4. Commit and push. The page then says "This hotel is not available", and the hotel disappears from lists and shortlists.

If only a photo must go, do steps 2 to 4 and leave `publish` as `TRUE`.

## Every season

Check each published hotel again and update `verified_at`. Shuttles, names and gates change.

## If something goes wrong

| Message                                         | What to do                                                                         |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| `CSV is not UTF-8`                              | Save again as "CSV UTF-8 (Comma delimited)"                                        |
| `must be a real date`                           | Excel changed the date. Type it as `2026-12-19` in a column formatted as Text      |
| `does not match hotels.csv`                     | Run `npm run hotels:build` and commit the changed files too                        |
| `holds a photo that no published hotel credits` | Delete that folder, or publish the hotel and import its photo again                |
| The website did not change after a push         | Open the latest deployment in Vercel and read its log; the check prints the reason |
