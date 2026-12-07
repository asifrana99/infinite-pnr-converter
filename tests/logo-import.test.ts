// npm run logos:import: square optimised PNGs, manifest with hashes, and honest skipping of bad input.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { coverage, importLogos, readManifest, TOP_AIRLINES } from "../scripts/lib/logos";

let dir: string, src: string, out: string, manifestPath: string;
const KNOWN = new Set(["EK", "QR", "SV", "GF", "WY", "PK", "9P"]);
const run = (maxBytes?: number) =>
  importLogos({ sourceDir: src, outDir: out, manifestPath, knownCodes: KNOWN, maxBytes });

const png = (w: number, h: number, color = "#c00") =>
  sharp({ create: { width: w, height: h, channels: 4, background: color } })
    .png()
    .toBuffer();
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100"><rect width="300" height="100" fill="#0a0"/></svg>`;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "logos-"));
  src = path.join(dir, "logos-source");
  out = path.join(dir, "public", "airlines");
  manifestPath = path.join(dir, "data", "logos.json");
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("logo import", () => {
  test("no logos-source folder: nothing imported, empty manifest, no error", async () => {
    const r = await run();
    expect(r.sourceMissing).toBe(true);
    expect(r.imported).toEqual([]);
    expect(readManifest(manifestPath).logos).toEqual({});
  });

  test("converts PNG and SVG to centred 256x256 PNGs and records file + hash", async () => {
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, "EK.png"), await png(400, 120));
    fs.writeFileSync(path.join(src, "qr.svg"), SVG); // lower-case names are fine
    fs.writeFileSync(path.join(src, "9P.png"), await png(64, 64));
    const r = await run();
    expect(r.imported.map((i) => i.code).sort()).toEqual(["9P", "EK", "QR"]);
    for (const code of ["ek", "qr", "9p"]) {
      const meta = await sharp(path.join(out, `${code}.png`)).metadata();
      expect([meta.width, meta.height, meta.format]).toEqual([256, 256, "png"]);
    }
    // Padding is transparent: the corner pixel has alpha 0.
    const { data } = await sharp(path.join(out, "ek.png")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(data[3]).toBe(0);
    const m = readManifest(manifestPath).logos;
    expect(m.EK.file).toBe("/airlines/ek.png");
    expect(m.EK.hash).toMatch(/^[0-9a-f]{16}$/);
    expect(Object.keys(m)).toEqual(["9P", "EK", "QR"]);
  });

  test("skips invalid, unsupported, unknown, badly named, tiny and oversized files and says why", async () => {
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, "SV.png"), "this is not an image");
    fs.writeFileSync(path.join(src, "notes.txt"), "hello");
    fs.writeFileSync(path.join(src, "ZZZ.png"), await png(100, 100));
    fs.writeFileSync(path.join(src, "XX.png"), await png(100, 100));
    fs.writeFileSync(path.join(src, "WY.png"), await png(10, 10));
    const noisy = await sharp(Buffer.from(Array.from({ length: 300 * 300 * 3 }, (_, i) => (i * 7919) % 256)), {
      raw: { width: 300, height: 300, channels: 3 },
    })
      .png({ compressionLevel: 0 })
      .toBuffer();
    fs.writeFileSync(path.join(src, "GF.png"), noisy);
    const r = await run(64 * 1024);
    const why = Object.fromEntries(r.skipped.map((s) => [s.file, s.reason]));
    expect(why["SV.png"]).toBe("not a valid image");
    expect(why["notes.txt"]).toBe("unsupported file type");
    expect(why["ZZZ.png"]).toMatch(/not a 2-character IATA code/);
    expect(why["XX.png"]).toMatch(/not in our airline list/);
    expect(why["WY.png"]).toMatch(/too small/);
    expect(why["GF.png"]).toMatch(/over 64 KB/);
    expect(r.imported).toEqual([]);
    expect(fs.existsSync(out) ? fs.readdirSync(out) : []).toEqual([]);
  });

  test("duplicates: one logo per code, SVG preferred, and a bad first choice falls back to the next file", async () => {
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, "EK.png"), await png(200, 200));
    fs.writeFileSync(path.join(src, "EK.svg"), SVG);
    fs.writeFileSync(path.join(src, "QR.svg"), "<svg broken");
    fs.writeFileSync(path.join(src, "QR.png"), await png(200, 200));
    const r = await run();
    expect(r.duplicates).toEqual([
      { code: "EK", used: "EK.svg", ignored: ["EK.png"] },
      { code: "QR", used: "QR.png", ignored: ["QR.svg"] },
    ]);
    expect(r.skipped).toEqual([{ file: "QR.svg", reason: "not a valid image" }]);
    expect(fs.readdirSync(out).sort()).toEqual(["ek.png", "qr.png"]);
  });

  test("non-destructive: re-running without the source keeps imported logos; deleted PNGs drop out", async () => {
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, "EK.png"), await png(200, 200));
    fs.writeFileSync(path.join(src, "QR.png"), await png(200, 200, "#00c"));
    const first = await run();
    fs.rmSync(src, { recursive: true });
    fs.rmSync(path.join(out, "qr.png"));
    const again = await run();
    expect(again.sourceMissing).toBe(true);
    expect(again.removed).toEqual(["QR"]);
    expect(readManifest(manifestPath).logos).toEqual({ EK: first.manifest.logos.EK });
  });

  test("the same image gives the same hash; a changed image a new one", async () => {
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, "EK.png"), await png(200, 200));
    const a = (await run()).manifest.logos.EK.hash;
    expect((await run()).manifest.logos.EK.hash).toBe(a);
    fs.writeFileSync(path.join(src, "EK.png"), await png(200, 200, "#0c0"));
    expect((await run()).manifest.logos.EK.hash).not.toBe(a);
  });
});

test("coverage report counts logos and lists missing top airlines in order", () => {
  const c = coverage(["EK", "PK", "ZZ"], new Set(["EK", "PK", "QR", "SV"]));
  expect(c).toMatchObject({ have: 2, total: 4, topTotal: TOP_AIRLINES.length });
  expect(c.missingTop[0]).toBe("QR");
  expect(c.missingTop).not.toContain("PK");
  expect(TOP_AIRLINES).toHaveLength(50);
  expect(new Set(TOP_AIRLINES).size).toBe(50);
});

test("every top airline code is in our airline list", async () => {
  const airlines = (await import("../src/data/airlines.json")).default as { iata: string }[];
  const codes = new Set(airlines.map((a) => a.iata));
  expect(TOP_AIRLINES.filter((c) => !codes.has(c))).toEqual([]);
});
