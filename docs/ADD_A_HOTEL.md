# Add a hotel (one page)

All hotels are rows in one file: `data/hotels/hotels.csv`. **The file is public: never put prices or rates in it.**

## 1. Paste one row

To add a hotel, add a row to this file. **The name and the city are enough:**

```
TRUE,Hotel Name,makkah
```

If you know more, add it in this order:

```
TRUE,Hotel Name,makkah,economy,Misfalah,600 m,walking
```

| Order | Column     | Write                                                                       | If you do not know |
| ----- | ---------- | --------------------------------------------------------------------------- | ------------------ |
| 1     | `publish`  | `TRUE` to show the hotel, `FALSE` to keep it hidden                         | `FALSE`            |
| 2     | `name`     | The hotel's name                                                            | needed             |
| 3     | `city`     | `makkah` or `madinah`                                                       | needed             |
| 4     | `category` | `economy`, `3-star`, `4-star` or `5-star` (1 and 2 star hotels are economy) | leave empty        |
| 5     | `area`     | Area, such as `Misfalah`. Spell it the same way every time                  | leave empty        |
| 6     | `distance` | `600 m`, `550-600 m`, `1.2 km` or `7 min walk`                              | leave empty        |
| 7     | `access`   | `walking`, `walking-shuttle` or `shuttle-only`                              | leave empty        |

With no category, the hotel appears under "Category to be confirmed". With no distance, it says "Distance: ask Infinite
Journey". Never guess either. The distance is shown as "Distance as provided by
Infinite Journey". If a name or area contains a comma, put it in quotes: `"Tower A, Block 2"`.

More columns (street, gate, shuttle details, another source) are optional: see the [data guide](HOTELS_DATA_GUIDE.md).

## 2. Save it, one of two ways

**On GitHub, no commands.** Open `data/hotels/hotels.csv` on GitHub, press the pencil, paste the row, and commit.

**On the computer.** Paste the row in VS Code or Notepad and save. (In Excel or Google Sheets, type each word in its own
cell instead, and save as "CSV UTF-8".) Then run:

```
npm run build
```

The build lists every missing field with its row number. Commit and push when it says **passed**.

## 3. Look at the website

It updates a few minutes later. If something in the file is wrong, the website is **not** updated and the old one stays
online. The reason is at the end of the latest deployment's log in Vercel, for example
`Hotel Name (row 25 of hotels.csv): city: is missing`.

The update is stopped when a published hotel has no name or city, a distance without a source, or a photo without its
author, licence and source. It is also stopped by any price in the file.

## Change or hide a hotel

- **Change**: edit its row. Do not change the `slug` column, because that is the page's address.
- **Hide**: set `publish` to `FALSE`. Keep the row.
- **Confirm a hotel from our research**: rows whose notes start with `RESEARCH` came from websites. When the hotel
  confirms a detail, correct it in the row. Do not add a second row for the same hotel.
- **Ratings that differ**: write the higher one in `official_stars` and `TRUE` in `stars_differ`.

## Photos

Free photos only, from Wikimedia Commons, and only if the photo clearly shows that hotel. Otherwise the page shows "Photo
not available", which is fine. Never use a photo from a booking site or Google. Steps: [Photos](HOTELS_DATA_GUIDE.md#photos).
