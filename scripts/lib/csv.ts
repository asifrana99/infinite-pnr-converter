/** RFC 4180-style CSV parser: quoted fields, doubled quotes, CRLF. `\N` (OpenFlights null) becomes "". */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  const endField = () => {
    row.push(field === "\\N" ? "" : field);
    field = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") endField();
    else if (c === "\n") {
      endField();
      rows.push(row);
      row = [];
    } else if (c !== "\r") field += c;
  }
  if (field || row.length) {
    endField();
    rows.push(row);
  }
  return rows;
}

/** CSV with a header row -> objects keyed by header name. */
export function parseCsvObjects(text: string): Record<string, string>[] {
  const [header, ...rows] = parseCsv(text);
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

/** Rows -> CSV that Excel opens correctly (UTF-8 BOM, CRLF). Text Excel would run as a formula is neutralised. */
export function toCsv(header: readonly string[], rows: Record<string, string | number | undefined>[]): string {
  const cell = (v: string | number | undefined) => {
    const s = typeof v === "string" ? (/^[=+\-@\t]/.test(v) ? `'${v}` : v) : v === undefined ? "" : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return (
    "\uFEFF" + [header.join(","), ...rows.map((r) => header.map((h) => cell(r[h])).join(","))].join("\r\n") + "\r\n"
  );
}
