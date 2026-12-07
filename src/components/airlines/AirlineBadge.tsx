export type BadgeSize = "sm" | "md" | "lg";

const DIM: Record<BadgeSize, string> = {
  sm: "size-8 text-[11px]",
  md: "size-10 text-xs",
  lg: "size-16 text-lg",
};

/**
 * Fallback airline mark: the IATA code on navy. Shown by AirlineLogo when an airline has no self-hosted
 * logo (data/logos.json) or the file fails to load, so a missing logo never breaks the page.
 */
export function AirlineBadge({ code, name, size = "md" }: { code: string; name?: string; size?: BadgeSize }) {
  return (
    <span
      role="img"
      aria-label={name ? `${name} (${code})` : `Airline ${code}`}
      className={`inline-flex ${DIM[size]} shrink-0 items-center justify-center rounded-lg bg-navy font-semibold tracking-wide text-white`}
    >
      {code}
    </span>
  );
}
