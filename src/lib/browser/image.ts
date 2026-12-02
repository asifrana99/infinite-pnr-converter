/**
 * "Copy image": renders the on-screen itinerary to a PNG in the browser (no upload) so agents can paste it
 * into WhatsApp Web or WhatsApp desktop. html-to-image is loaded only when the button is used.
 */

/** True when this browser can put an image on the clipboard. */
export function canCopyImages(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.ClipboardItem !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard?.write === "function"
  );
}

const PADDING = 24;

/** PNG of the element at 2x resolution, white background, full size; elements marked data-export-exclude are left out. */
export async function renderElementPng(node: HTMLElement): Promise<Blob> {
  const { toBlob } = await import("html-to-image");
  if (typeof document !== "undefined" && document.fonts?.ready) await document.fonts.ready;
  const width = Math.ceil(node.scrollWidth) + PADDING * 2;
  const height = Math.ceil(node.scrollHeight) + PADDING * 2;
  const blob = await toBlob(node, {
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    width,
    height,
    style: {
      margin: "0",
      padding: `${PADDING}px`,
      boxSizing: "border-box",
      width: `${width}px`,
      height: `${height}px`,
    },
    filter: (el) => !(el instanceof HTMLElement && el.dataset.exportExclude !== undefined),
  });
  if (!blob) throw new Error("The image could not be created.");
  return blob;
}

/**
 * Write a PNG to the clipboard. The promise form keeps the call inside the click (required by Safari and
 * Chrome); if a browser rejects promises in ClipboardItem, the finished blob is written instead.
 */
export async function copyPngToClipboard(png: Promise<Blob>): Promise<void> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
  } catch (first) {
    const blob = await png; // rethrows rendering errors
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch {
      throw first;
    }
  }
}
