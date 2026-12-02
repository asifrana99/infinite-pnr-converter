/** Copy text to the clipboard; falls back to a hidden textarea where the async API is unavailable. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Save text as a UTF-8 file (with BOM so Windows Notepad shows the arrows and accents correctly). */
export function downloadText(fileName: string, text: string) {
  downloadBlob(fileName, new Blob(["﻿", text], { type: "text/plain;charset=utf-8" }));
}

/** Save a Blob (e.g. the PDF) with a file name. */
export function downloadBlob(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Keep the blob alive long enough for slow devices to finish saving; revoking it early cancels the download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
