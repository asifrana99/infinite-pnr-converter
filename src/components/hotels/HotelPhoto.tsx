import { Building2 } from "lucide-react";
import type { HotelImage, PublicHotel } from "@/types/hotel";
import { licenceUrl } from "@/lib/hotels/licence";

const outside = {
  target: "_blank",
  rel: "noopener noreferrer nofollow",
  className: "underline underline-offset-2",
} as const;

/** "Photo: author (licence), cropped", linked to the photo's page and its licence. */
export function PhotoCredit({ image }: { image: HotelImage }) {
  const licence = licenceUrl(image.licence);
  return (
    <>
      Photo:{" "}
      <a href={image.sourceUrl} {...outside}>
        {image.credit}
      </a>{" "}
      (
      {licence ? (
        <a href={licence} {...outside}>
          {image.licence}
        </a>
      ) : (
        image.licence
      )}
      ), cropped
    </>
  );
}

/**
 * A hotel's own cleared, self-hosted photo, or a neutral placeholder. The box keeps its 8:5 shape either way, so
 * nothing moves while a photo loads.
 */
export function HotelPhoto({ hotel: { image }, page = false }: { hotel: PublicHotel; page?: boolean }) {
  if (!image)
    return (
      <div className="hero-bg flex aspect-[8/5] w-full flex-col items-center justify-center gap-2 text-blue-100">
        <Building2 className={page ? "size-16" : "size-10"} aria-hidden />
        <p className={page ? "text-sm" : "text-xs"}>Photo not available</p>
      </div>
    );
  return (
    <figure className="relative aspect-[8/5] w-full bg-navy">
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized, self-hosted WebP */}
      <img
        src={page ? image.file : image.thumb}
        srcSet={`${image.thumb} 480w, ${image.file} 960w`}
        sizes={page ? "(min-width: 1024px) 660px, 100vw" : "(min-width: 1280px) 330px, (min-width: 640px) 50vw, 100vw"}
        alt={image.alt}
        width={960}
        height={600}
        loading={page ? "eager" : "lazy"}
        className="size-full object-cover"
      />
      <figcaption
        className={`absolute inset-x-0 bottom-0 bg-navy/80 px-3 py-1.5 text-white ${page ? "text-xs break-words" : "truncate text-[11px]"}`}
      >
        {page ? <PhotoCredit image={image} /> : `Photo: ${image.credit} (${image.licence})`}
      </figcaption>
    </figure>
  );
}
