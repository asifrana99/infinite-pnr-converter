import { describe, expect, test } from "vitest";
import { CABIN_DISCLAIMER, typicalCabin } from "@/lib/pnr/classes";
import { statusInfo } from "@/lib/pnr/statuses";
import { ISSUE_HELP } from "@/lib/pnr/issues";
import { isValidZone } from "@/lib/aviation/timezones";
import { allAirports } from "@/lib/aviation/airports";

describe("reference tables", () => {
  test("class letter -> typical cabin", () => {
    expect(typicalCabin("F")).toBe("first");
    expect(typicalCabin("j")).toBe("business");
    expect(typicalCabin("W")).toBe("premium-economy");
    expect(typicalCabin("Y")).toBe("economy");
    expect(typicalCabin("1")).toBeUndefined();
    expect(typicalCabin(undefined)).toBeUndefined();
    expect(CABIN_DISCLAIMER).toMatch(/varies by airline/);
  });
  test("status families", () => {
    expect(statusInfo("HK").family).toBe("confirmed");
    expect(statusInfo("tk").family).toBe("reconfirmed");
    expect(statusInfo("HL").family).toBe("waitlisted");
    expect(statusInfo("UN").family).toBe("cancelled");
    expect(statusInfo("GK").family).toBe("passive");
    expect(statusInfo("QQ").family).toBe("unknown");
  });
  test("every issue code has a friendly title and a fix-it hint", () => {
    const entries = Object.entries(ISSUE_HELP);
    expect(entries.length).toBe(14);
    for (const [code, h] of entries) {
      expect(h.title.length, code).toBeGreaterThan(3);
      expect(h.hint.length, code).toBeGreaterThan(10);
    }
  });
  test("every shipped airport has a valid IANA time zone", () => {
    for (const a of allAirports()) expect(isValidZone(a.timeZone), a.iata).toBe(true);
  });
});
