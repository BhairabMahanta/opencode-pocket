import { mimeOfName } from "./kinds";

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export type ShareOutcome = "shared" | "downloaded" | "cancelled";

export async function shareBlob(blob: Blob, name: string, options: { title?: string; text?: string } = {}): Promise<ShareOutcome> {
  const type = blob.type && blob.type !== "application/octet-stream" ? blob.type : mimeOfName(name);
  let file: File | null = null;
  try {
    file = new File([blob], name, { type });
  } catch {
    file = null;
  }
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
    share?: (data?: ShareData) => Promise<void>;
  };
  if (file && nav.share && nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: options.title ?? name, text: options.text });
      return "shared";
    } catch (error: any) {
      if (error?.name === "AbortError") return "cancelled";
      // fall through to download
    }
  }
  downloadBlob(blob, name);
  return "downloaded";
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
