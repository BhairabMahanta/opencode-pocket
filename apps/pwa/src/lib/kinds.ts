import type { FileKind } from "./types";

export interface KindMeta {
  label: string;
  color: string;
  soft: string;
  glyph: string;
}

export const KIND_META: Record<FileKind, KindMeta> = {
  pdf: { label: "PDF", color: "#FF6B6B", soft: "rgba(255,107,107,0.16)", glyph: "PDF" },
  doc: { label: "Document", color: "#7EA2FF", soft: "rgba(126,162,255,0.16)", glyph: "DOC" },
  sheet: { label: "Spreadsheet", color: "#3ED9A0", soft: "rgba(62,217,160,0.16)", glyph: "XLS" },
  slides: { label: "Slides", color: "#FFB84D", soft: "rgba(255,184,77,0.16)", glyph: "PPT" },
  image: { label: "Image", color: "#C59BFF", soft: "rgba(197,155,255,0.16)", glyph: "IMG" },
  video: { label: "Video", color: "#FF8AC2", soft: "rgba(255,138,194,0.16)", glyph: "VID" },
  audio: { label: "Audio", color: "#5AD9E6", soft: "rgba(90,217,230,0.16)", glyph: "AUD" },
  archive: { label: "Archive", color: "#F2D05C", soft: "rgba(242,208,92,0.16)", glyph: "ZIP" },
  html: { label: "Web page", color: "#8AB6FF", soft: "rgba(138,182,255,0.16)", glyph: "WEB" },
  text: { label: "Text", color: "#B7C3DC", soft: "rgba(183,195,220,0.16)", glyph: "TXT" },
  code: { label: "Code", color: "#8FD6FF", soft: "rgba(143,214,255,0.16)", glyph: "CODE" },
  other: { label: "File", color: "#9FAECB", soft: "rgba(159,174,203,0.16)", glyph: "FILE" },
};

const EXT_KINDS: Record<string, FileKind> = {
  pdf: "pdf",
  doc: "doc",
  docx: "doc",
  odt: "doc",
  rtf: "doc",
  xls: "sheet",
  xlsx: "sheet",
  ods: "sheet",
  csv: "sheet",
  tsv: "sheet",
  ppt: "slides",
  pptx: "slides",
  odp: "slides",
  key: "slides",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  bmp: "image",
  avif: "image",
  ico: "image",
  heic: "image",
  mp4: "video",
  mov: "video",
  webm: "video",
  mkv: "video",
  avi: "video",
  m4v: "video",
  mp3: "audio",
  wav: "audio",
  m4a: "audio",
  ogg: "audio",
  flac: "audio",
  aac: "audio",
  zip: "archive",
  rar: "archive",
  "7z": "archive",
  tar: "archive",
  gz: "archive",
  tgz: "archive",
  bz2: "archive",
  xz: "archive",
  html: "html",
  htm: "html",
  md: "text",
  markdown: "text",
  txt: "text",
  log: "text",
  json: "text",
  yaml: "text",
  yml: "text",
  xml: "text",
  toml: "text",
  ini: "text",
  env: "text",
  tex: "text",
  ts: "code",
  tsx: "code",
  js: "code",
  jsx: "code",
  mjs: "code",
  cjs: "code",
  py: "code",
  java: "code",
  c: "code",
  h: "code",
  cpp: "code",
  hpp: "code",
  cs: "code",
  go: "code",
  rs: "code",
  rb: "code",
  php: "code",
  sh: "code",
  bash: "code",
  ps1: "code",
  bat: "code",
  css: "code",
  scss: "code",
  less: "code",
  sql: "code",
  kt: "code",
  swift: "code",
  dart: "code",
  lua: "code",
  r: "code",
  vue: "code",
  svelte: "code",
};

export function kindOfName(name: string): FileKind {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return EXT_KINDS[ext] ?? "other";
}

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  odt: "application/vnd.oasis.opendocument.text",
  rtf: "application/rtf",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odp: "application/vnd.oasis.opendocument.presentation",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  avif: "image/avif",
  ico: "image/x-icon",
  heic: "image/heic",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  m4v: "video/x-m4v",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  flac: "audio/flac",
  aac: "audio/aac",
  zip: "application/zip",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
  tar: "application/x-tar",
  gz: "application/gzip",
  tgz: "application/gzip",
  html: "text/html",
  htm: "text/html",
  md: "text/markdown",
  markdown: "text/markdown",
  txt: "text/plain",
  log: "text/plain",
  json: "application/json",
  yaml: "text/yaml",
  yml: "text/yaml",
  xml: "application/xml",
  toml: "text/plain",
  tex: "text/plain",
};

export function mimeOfName(name: string): string {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return MIME[ext] ?? "application/octet-stream";
}

export function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes === null || Number.isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

export function timeAgo(ts?: number): string {
  if (!ts) return "";
  const diff = Date.now() - ts;
  const sec = Math.round(diff / 1000);
  if (sec < 45) return "just now";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatDateTime(ts?: number): string {
  if (!ts) return "";
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dayGroup(ts: number): string {
  const now = new Date();
  const then = new Date(ts);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (ts >= startOfToday) return "Today";
  if (ts >= startOfToday - 24 * 60 * 60 * 1000) return "Yesterday";
  if (ts >= startOfToday - 6 * 24 * 60 * 60 * 1000) return "Earlier this week";
  return then.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

/** Stable directory identity: case-folded for Windows drive paths, exact on Linux. */
export function dirKey(p: string): string {
  const clean = toPosix(p).replace(/\/+$/, "");
  return /^[a-zA-Z]:\//.test(clean) ? clean.toLowerCase() : clean;
}

export function baseName(p: string): string {
  const clean = p.replace(/\\/g, "/").replace(/\/+$/, "");
  const index = clean.lastIndexOf("/");
  return index >= 0 ? clean.slice(index + 1) : clean;
}

export function parentDir(p: string): string {
  const clean = toPosix(p).replace(/\/+$/, "");
  const index = clean.lastIndexOf("/");
  return index > 0 ? clean.slice(0, index) : "";
}

export function dirName(p: string): string {
  const clean = p.replace(/\\/g, "/").replace(/\/+$/, "");
  const index = clean.lastIndexOf("/");
  return index > 0 ? clean.slice(0, index) : clean;
}

export function toPosix(p: string): string {
  return p.replace(/\\/g, "/");
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
