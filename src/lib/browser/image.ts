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

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Waits until every image in the node (airline logos) has loaded or failed. Failed logos are swapped for
 * the code badge by AirlineLogo on its next render, so two frames are given for that before capturing.
 */
export async function waitForImages(node: HTMLElement, timeoutMs = 8000): Promise<void> {
  const imgs = [...node.querySelectorAll("img")];
  for (const img of imgs) if (img.loading === "lazy") img.loading = "eager";
  const settle = (img: HTMLImageElement) =>
    img.complete
      ? Promise.resolve()
      : new Promise<void>((r) => {
          img.addEventListener("load", () => r(), { once: true });
          img.addEventListener("error", () => r(), { once: true });
        });
  await Promise.race([Promise.all(imgs.map(settle)), new Promise<void>((r) => setTimeout(r, timeoutMs))]);
  await Promise.all(imgs.filter((i) => i.naturalWidth > 0).map((i) => i.decode().catch(() => undefined)));
  if (imgs.some((i) => i.naturalWidth === 0)) {
    await nextFrame();
    await nextFrame();
  }
}

/** PNG of the element at 2x resolution, white background, full size; elements marked data-export-exclude are left out. */
export async function renderElementPng(node: HTMLElement): Promise<Blob> {
  const { toBlob } = await import("html-to-image");
  if (typeof document !== "undefined" && document.fonts?.ready) await document.fonts.ready;
  await waitForImages(node);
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
    // Leaves out Edit buttons and any image that still failed, so the PNG never shows a broken-image icon.
    filter: (el) =>
      !(el instanceof HTMLElement && el.dataset.exportExclude !== undefined) &&
      !(el instanceof HTMLImageElement && el.naturalWidth === 0),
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
