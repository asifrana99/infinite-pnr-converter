/** Country flag (flag-icons SVG, MIT). Decorative: the country name is always shown next to it. */
export function Flag({ code, className = "" }: { code: string; className?: string }) {
  if (!/^[A-Z]{2}$/.test(code)) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVG, lazy-loaded
    <img
      src={`/flags/${code.toLowerCase()}.svg`}
      alt=""
      aria-hidden
      width={20}
      height={15}
      loading="lazy"
      decoding="async"
      className={`inline-block h-[15px] w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-black/10 ${className}`}
    />
  );
}
