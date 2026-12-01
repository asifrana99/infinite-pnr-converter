/**
 * Fallback airline mark: the IATA code on navy. Real logos are only added from a licensed source
 * (data/logos.json); until then every airline uses this badge, so a missing logo never breaks the page.
 */
export function AirlineBadge({ code, name, size = "md" }: { code: string; name?: string; size?: "sm" | "md" }) {
  const dim = size === "sm" ? "size-8 text-[11px]" : "size-10 text-xs";
  return (
    <span
      role="img"
      aria-label={name ? `${name} (${code})` : `Airline ${code}`}
      className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-lg bg-navy font-semibold tracking-wide text-white`}
    >
      {code}
    </span>
  );
}
