import type { Passenger } from "../../types/pnr";

const TITLES: Record<string, string> = {
  MR: "Mr",
  MRS: "Mrs",
  MS: "Ms",
  MISS: "Miss",
  MSTR: "Master",
  DR: "Dr",
  PROF: "Prof",
};

const titleCase = (s: string) =>
  s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
const mask = (s: string) => (s ? `${s[0]}${"*".repeat(Math.max(2, Math.min(s.length - 1, 5)))}` : s);

/** "ALI/MUHAMMAD MR" -> "Mr Muhammad Ali"; masked: "Mr M***** A**". Child/infant noted. title:false drops "Mr". */
export function passengerDisplayName(p: Passenger, opts: { mask?: boolean; title?: boolean } = {}): string {
  const given = p.givenName ? titleCase(p.givenName) : "",
    surname = p.surname ? titleCase(p.surname) : "";
  let name = [given, surname].filter(Boolean).join(" ") || titleCase(p.name);
  if (opts.mask) name = name.split(" ").map(mask).join(" ");
  const title = opts.title !== false && p.title && TITLES[p.title] ? `${TITLES[p.title]} ` : "";
  const kind = p.type === "child" ? " (child)" : p.type === "infant" ? " (infant)" : "";
  return `${title}${name}${kind}`;
}
