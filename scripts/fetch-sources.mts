// Downloads the open datasets into .cache/data-sources (git-ignored) and records a SHA-256 per file.
// Usage: npm run data:fetch
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CACHE_DIR, SOURCES } from "./sources";

mkdirSync(CACHE_DIR, { recursive: true });
const fetched: Record<string, { url: string; sha256: string; bytes: number; fetchedAt: string }> = {};
for (const s of SOURCES) {
  const res = await fetch(s.url);
  if (!res.ok) throw new Error(`${s.url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(join(CACHE_DIR, s.file), buf);
  fetched[s.id] = {
    url: s.url,
    sha256: createHash("sha256").update(buf).digest("hex"),
    bytes: buf.length,
    fetchedAt: new Date().toISOString().slice(0, 10),
  };
  console.log(`fetched ${s.file} (${(buf.length / 1024).toFixed(0)} KB)`);
}
writeFileSync(join(CACHE_DIR, "sources.json"), JSON.stringify(fetched, null, 2) + "\n");
