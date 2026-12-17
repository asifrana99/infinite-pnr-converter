import keys from "../data/route-keys.json";
import hotels from "../data/hotels.json";

const SETS = {
  airline: new Set(keys.airlines),
  airport: new Set(keys.airports),
  country: new Set(keys.countries),
  hotel: new Set((hotels as { slug: string }[]).map((h) => h.slug)),
};

export type RouteDecision = { action: "next" } | { action: "redirect"; to: string } | { action: "not-found" };

/**
 * Detail routes are prerendered for known keys only. Decide before rendering so that
 * uppercase codes get a real 308 to the canonical lowercase URL and unknown codes a real 404
 * (rendering-time notFound() can only send 200 + noindex once streaming has started).
 */
export function routeDecision(pathname: string): RouteDecision {
  const m = /^\/(airline|airport|country|hotel)\/([^/]+)\/?$/.exec(pathname);
  if (!m) return { action: "next" };
  const kind = m[1] as keyof typeof SETS;
  let key: string;
  try {
    key = decodeURIComponent(m[2]);
  } catch {
    return { action: "not-found" };
  }
  const lower = key.toLowerCase();
  // Demo hotels exist outside production only (src/lib/hotels/data.ts).
  const demo = process.env.NODE_ENV !== "production" && kind === "hotel" && lower.startsWith("demo-");
  if (!SETS[kind].has(lower) && !demo) return { action: "not-found" };
  if (key !== lower || pathname.endsWith("/")) return { action: "redirect", to: `/${kind}/${lower}` };
  return { action: "next" };
}
