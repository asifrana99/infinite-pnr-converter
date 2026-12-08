"use client";

import { useCallback, useState } from "react";
import { airlineLogo } from "@/lib/aviation/logos";
import { AirlineBadge, type BadgeSize } from "./AirlineBadge";

const PX: Record<BadgeSize, number> = { sm: 32, md: 40, lg: 64 };
const BOX: Record<BadgeSize, string> = { sm: "size-8", md: "size-10", lg: "size-16" };

interface Props {
  code: string;
  name?: string;
  size?: BadgeSize;
  /** "lazy" in long lists (directory); itineraries load eagerly so Copy image and print have every logo. */
  loading?: "lazy" | "eager";
  /** false: always the code badge (e.g. another airline that shares this code). */
  showLogo?: boolean;
}

/**
 * Self-hosted airline logo (public/airlines/{iata}.png, listed in data/logos.json). Falls back to the navy
 * code badge when there is no logo or the file fails to load. Fixed width/height, so nothing shifts.
 */
export function AirlineLogo({ code, name, size = "md", loading = "eager", showLogo = true }: Props) {
  const logo = showLogo ? airlineLogo(code) : undefined;
  const [failed, setFailed] = useState<string | null>(null);
  // An image that failed before hydration never fires onError in React: check it once mounted.
  const check = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth === 0 && logo) setFailed(logo.src);
    },
    [logo],
  );
  if (!logo || failed === logo.src) return <AirlineBadge code={code} name={name} size={size} />;
  const px = PX[size];
  return (
    // Plain <img>: same-origin static file, so Copy image can inline it and no optimiser is needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={check}
      src={logo.src}
      alt={name ? `${name} logo` : `Airline ${code} logo`}
      width={px}
      height={px}
      loading={loading}
      decoding="async"
      data-airline-logo={code}
      onError={() => setFailed(logo.src)}
      className={`${BOX[size]} shrink-0 rounded-lg border border-slate-200 bg-white object-contain`}
    />
  );
}
