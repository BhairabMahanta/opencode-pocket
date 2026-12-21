export interface ComposerAttachment {
  id: string;
  name: string;
  mime: string;
  /** data: URL sent to OpenCode as the prompt file attachment. */
  dataUrl: string;
  /** Encoded byte size after processing. */
  size: number;
  width?: number;
  height?: number;
  /** Images show a thumbnail; other files show a file chip. */
  kind: "image" | "file";
}

export const MAX_PROMPT_FILES = 4;
export const MAX_PROMPT_IMAGES = MAX_PROMPT_FILES;
/** Non-image prompt attachments are sent inline as data: URLs; keep well under OpenCode's 20 MB/file limit. */
const MAX_FILE_ATTACHMENT_BYTES = 13 * 1024 * 1024;
const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.85;
/** OpenCode accepts up to 20 MB per prompt file; keep some headroom. */
const MAX_DATA_URL_CHARS = 18 * 1024 * 1024;
/** Small JPEG/PNG/WebP/GIF/SVG images are sent untouched (keeps PNG transparency, GIF animation, SVG vectors). */
const PASSTHROUGH_BYTES = 800 * 1024;

function makeId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function baseName(name: string): string {
  const trimmed = (name || "photo").replace(/^.*[\\/]/, "");
  const withoutExt = trimmed.replace(/\.[^.]+$/, "");
  return withoutExt || "photo";
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read image."));
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

interface LoadedImage {
  width: number;
  height: number;
  source: CanvasImageSource;
  close?: () => void;
}

async function loadImage(file: File): Promise<LoadedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
      return { width: bitmap.width, height: bitmap.height, source: bitmap, close: () => bitmap.close() };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("decode failed"));
      element.src = url;
    });
    return {
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
      source: image,
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/**
 * Turn a picked photo into a prompt attachment. Small web images pass through untouched;
 * large camera photos are downscaled to at most 1600px on the long edge and re-encoded as
 * JPEG so uploads stay quick over mobile data (and under OpenCode's per-file limit).
 */
export async function preparePromptImage(file: File): Promise<ComposerAttachment> {
  const type = (file.type || "").toLowerCase();
  const looksLikeImage = type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif|svg)$/i.test(file.name || "");
  if (!looksLikeImage) throw new Error("Only photos and images can be attached.");
  if (file.size > 40 * 1024 * 1024) throw new Error(`${file.name || "That photo"} is too large (over 40 MB).`);

  const passthroughType = type || (/\.png$/i.test(file.name) ? "image/png" : /\.webp$/i.test(file.name) ? "image/webp" : /\.gif$/i.test(file.name) ? "image/gif" : /\.svg$/i.test(file.name) ? "image/svg+xml" : "image/jpeg");
  if (
    file.size <= PASSTHROUGH_BYTES &&
    ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"].includes(passthroughType)
  ) {
    const dataUrl = await readAsDataUrl(file);
    if (dataUrl.length > MAX_DATA_URL_CHARS) throw new Error(`${file.name || "That photo"} is too large to attach.`);
    const name = /\.gif$/i.test(file.name) || /\.png$/i.test(file.name) || /\.webp$/i.test(file.name) || /\.jpe?g$/i.test(file.name) || /\.svg$/i.test(file.name)
      ? file.name
      : `${baseName(file.name)}.${passthroughType === "image/png" ? "png" : passthroughType === "image/webp" ? "webp" : "jpg"}`;
    return { id: makeId(), name, mime: passthroughType, dataUrl, size: file.size, kind: "image" };
  }

  let image: LoadedImage;
  try {
    image = await loadImage(file);
  } catch {
    throw new Error(`Couldn't read ${file.name || "that image"} — this photo format isn't supported by your browser.`);
  }
  try {
    const maxEdge = Math.max(image.width, image.height);
    const scale = Math.min(1, MAX_EDGE / maxEdge);
    let width = Math.max(1, Math.round(image.width * scale));
    let height = Math.max(1, Math.round(image.height * scale));
    let quality = JPEG_QUALITY;
    let blob: Blob | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Couldn't process that image.");
      // JPEG has no alpha — flatten transparency onto white like a photo print.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(image.source, 0, 0, width, height);
      blob = await canvasToBlob(canvas, "image/jpeg", quality);
      if (blob && blob.size <= 1_600_000) break;
      quality = Math.max(0.6, quality - 0.08);
      if (attempt >= 1) {
        width = Math.max(1, Math.round(width * 0.8));
        height = Math.max(1, Math.round(height * 0.8));
      }
    }
    if (!blob) throw new Error("Couldn't process that image.");
    const dataUrl = await readAsDataUrl(blob);
    if (dataUrl.length > MAX_DATA_URL_CHARS) throw new Error(`${file.name || "That photo"} is still too large after resizing.`);
    return {
      id: makeId(),
      name: `${baseName(file.name)}.jpg`,
      mime: "image/jpeg",
      dataUrl,
      size: blob.size,
      width,
      height,
      kind: "image",
    };
  } finally {
    try {
      image.close?.();
    } catch {
      // ignore
    }
  }
}

function looksLikeImageFile(file: File): boolean {
  const type = (file.type || "").toLowerCase();
  return type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif|svg)$/i.test(file.name || "");
}

/**
 * Prepare any picked file for a chat prompt: images are resized as before; other files
 * (PDF, docs, code, audio…) are sent inline as data: URLs up to ~13 MB. Larger files
 * should be uploaded into a project folder from Browse instead.
 */
export async function preparePromptAttachment(file: File): Promise<ComposerAttachment> {
  if (looksLikeImageFile(file)) return preparePromptImage(file);
  if (file.size > MAX_FILE_ATTACHMENT_BYTES) {
    throw new Error(
      `${file.name || "That file"} is over 13 MB. Use Browse → Upload files to put it in a project folder, then mention its path in your prompt.`,
    );
  }
  const dataUrl = await readAsDataUrl(file);
  if (dataUrl.length > MAX_DATA_URL_CHARS) {
    throw new Error(`${file.name || "That file"} is too large to attach (limit about 13 MB).`);
  }
  return {
    id: makeId(),
    name: file.name || "file",
    mime: file.type || "application/octet-stream",
    dataUrl,
    size: file.size,
    kind: "file",
  };
}