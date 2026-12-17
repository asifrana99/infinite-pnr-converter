"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Copy, FileDown, ImageDown, ImageIcon, Loader2, MessageCircle } from "lucide-react";
import { useAgencyProfile } from "@/hooks/useSettings";
import { copyText, downloadBlob } from "@/lib/browser/files";
import { canCopyImages, copyPngToClipboard, renderElementPng } from "@/lib/browser/image";
import { whatsappUrl } from "@/lib/format/whatsapp";
import { hotelsFileName, hotelsWhatsappMessage } from "@/lib/hotels/share";
import type { HotelCity, PublicHotel } from "@/types/hotel";
import { HotelShareView } from "./HotelShareView";

const noop = () => () => {};
const button =
  "inline-flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-2 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-brand/40 disabled:opacity-60 sm:min-h-11 sm:flex-row sm:gap-1.5 sm:px-3 sm:text-sm";
const plain = `${button} bg-white text-navy hover:bg-brand-50`;

/** WhatsApp, PDF, image and text for one or more hotels of a city. Everything is made in the browser. */
export function HotelShare({ city, hotels }: { city: HotelCity; hotels: PublicHotel[] }) {
  const agency = useAgencyProfile();
  const canCopy = useSyncExternalStore(noop, canCopyImages, () => true);
  const [copyFailed, setCopyFailed] = useState(false);
  const [busy, setBusy] = useState<"pdf" | "image" | null>(null);
  const [flash, setFlash] = useState<{ ok: boolean; msg: string } | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const message = hotelsWhatsappMessage(city, hotels, agency);

  const show = (ok: boolean, msg: string) => {
    const f = { ok, msg };
    setFlash(f);
    setTimeout(() => setFlash((cur) => (cur === f ? null : cur)), 3500);
  };
  const run = async (kind: "pdf" | "image", work: () => Promise<void>, done: string, failed: string) => {
    setBusy(kind);
    try {
      await work();
      show(true, done);
    } catch {
      if (kind === "image") setCopyFailed(true);
      show(false, failed);
    } finally {
      setBusy(null);
    }
  };
  /** The branded view is in the page only while an image is being made, so wait for it to appear. */
  const renderPng = async () => {
    for (let frames = 0; !exportRef.current && frames < 120; frames++)
      await new Promise((r) => requestAnimationFrame(r));
    if (!exportRef.current) throw new Error("Not rendered");
    return renderElementPng(exportRef.current);
  };
  const png = !canCopy || copyFailed;

  return (
    <>
      <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
        <a
          href={whatsappUrl(message)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share via WhatsApp"
          className={`${button} border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800`}
        >
          <MessageCircle className="size-4 shrink-0" aria-hidden /> WhatsApp
        </a>
        <button
          type="button"
          aria-label="Download PDF"
          disabled={busy !== null}
          onClick={() =>
            run(
              "pdf",
              async () => {
                const { buildHotelsPdf } = await import("@/lib/pdf/downloadHotels");
                downloadBlob(hotelsFileName(city, "pdf"), await buildHotelsPdf(city, hotels, agency));
              },
              "PDF downloaded.",
              "Could not create the PDF. Check your connection and try again.",
            )
          }
          className={plain}
        >
          {busy === "pdf" ? (
            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
          ) : (
            <FileDown className="size-4 shrink-0" aria-hidden />
          )}
          PDF
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() =>
            png
              ? run(
                  "image",
                  async () => downloadBlob(hotelsFileName(city, "png"), await renderPng()),
                  "PNG downloaded.",
                  "Could not create the image. Please try again.",
                )
              : run(
                  "image",
                  () => copyPngToClipboard(renderPng()),
                  "Image copied. Paste it into WhatsApp with Ctrl+V.",
                  "This browser could not copy the image. Use Download PNG instead.",
                )
          }
          className={plain}
        >
          {busy === "image" ? (
            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
          ) : png ? (
            <ImageDown className="size-4 shrink-0" aria-hidden />
          ) : (
            <ImageIcon className="size-4 shrink-0" aria-hidden />
          )}
          {png ? "Download PNG" : "Copy image"}
        </button>
        <button
          type="button"
          onClick={async () => {
            const ok = await copyText(message);
            show(ok, ok ? "Message copied." : "Could not copy the message.");
          }}
          className={plain}
        >
          <Copy className="size-4 shrink-0" aria-hidden /> Copy text
        </button>
      </div>
      <p
        role="status"
        aria-live="polite"
        data-share-status
        className={
          flash
            ? `fixed inset-x-4 bottom-36 z-50 mx-auto max-w-md rounded-lg px-4 py-3 text-center text-sm font-medium text-white shadow-lg sm:bottom-24 ${flash.ok ? "bg-emerald-700" : "bg-red-700"}`
            : "sr-only"
        }
      >
        {flash?.msg ?? ""}
      </p>
      {busy === "image" &&
        // In <body>, so no parent can clip or restyle what ends up in the image.
        createPortal(
          <div aria-hidden className="pointer-events-none fixed top-0 -left-[10000px] w-[800px]">
            <HotelShareView ref={exportRef} city={city} hotels={hotels} agency={agency} />
          </div>,
          document.body,
        )}
    </>
  );
}
