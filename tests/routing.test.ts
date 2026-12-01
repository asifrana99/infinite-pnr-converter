import { describe, expect, test } from "vitest";
import { routeDecision } from "@/lib/routing";

describe("routeDecision (proxy)", () => {
  test("known lowercase keys pass through", () => {
    expect(routeDecision("/airline/ek")).toEqual({ action: "next" });
    expect(routeDecision("/airline/9p")).toEqual({ action: "next" });
    expect(routeDecision("/airport/lhe")).toEqual({ action: "next" });
    expect(routeDecision("/country/pakistan")).toEqual({ action: "next" });
  });
  test("uppercase and trailing slash redirect to the canonical URL", () => {
    expect(routeDecision("/airline/EK")).toEqual({ action: "redirect", to: "/airline/ek" });
    expect(routeDecision("/airport/LHE/")).toEqual({ action: "redirect", to: "/airport/lhe" });
    expect(routeDecision("/country/Pakistan")).toEqual({ action: "redirect", to: "/country/pakistan" });
  });
  test("unknown codes and small airfields are real 404s", () => {
    expect(routeDecision("/airline/q0")).toEqual({ action: "not-found" });
    expect(routeDecision("/airport/zzz")).toEqual({ action: "not-found" });
    expect(routeDecision("/airport/bdn")).toEqual({ action: "not-found" }); // small airfield: directory only
    expect(routeDecision("/country/atlantis")).toEqual({ action: "not-found" });
    expect(routeDecision("/airport/%E0%A4%A")).toEqual({ action: "not-found" });
  });
  test("other paths are untouched", () => {
    expect(routeDecision("/airports")).toEqual({ action: "next" });
    expect(routeDecision("/airport/lhe/extra")).toEqual({ action: "next" });
  });
});
