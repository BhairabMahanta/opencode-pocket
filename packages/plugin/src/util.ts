import crypto from "node:crypto";
import path from "node:path";
import type { FileKind, PocketOptions, DEFAULT_OPTIONS } from "./types.js";

export function toPosix(p: string): string {
  return p.replace(/\\/g, "/");
}

const CASE_INSENSITIVE_FS = process.platform === "win32";

/** Stable identity for a directory (case-folded on Windows, exact on Linux). */
export function dirKey(dir: string): string {
  const posix = toPosix(dir).replace(/\/+$/, "");
  return CASE_INSENSITIVE_FS ? posix.toLowerCase() : posix;
}

export function samePath(a: string, b: string): boolean {
  return dirKey(a) === dirKey(b);
}

export function sha1(s: string): string {
  return crypto.createHash("sha1").update(s).digest("hex");
}

export function fileId(directory: string, relPath: string): string {
  return sha1(`${dirKey(directory)}\0${relPath}`).slice(0, 16);
}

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

export function kindOf(name: string): FileKind {
  const ext = path.extname(name).slice(1).toLowerCase();
  return EXT_KINDS[ext] ?? "other";
}

/** Resolve a user/tool-supplied path against a location directory and refuse escapes. */
export function resolveInDirectory(directory: string, input: string): { rel: string; abs: string } | null {
  const trimmed = String(input ?? "").trim();
  if (!trimmed) return null;
  // On POSIX systems, accept Windows-style separators from tools/agents (samples\report.pdf).
  const raw = path.sep === "/" ? trimmed.replace(/\\/g, "/") : trimmed;
  const abs = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(directory, raw);
  const rel = path.relative(directory, abs);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  const posix = toPosix(rel);
  if (posix === "." || posix.split("/").includes("..")) return null;
  return { rel: posix, abs };
}

/** Normalize a snapshot-relative path; returns null for paths outside the location or junk. */
export function normalizeChangedPath(input: string): string | null {
  if (!input) return null;
  const posix = toPosix(input.trim()).replace(/^\.\//, "");
  if (!posix || posix.startsWith("/") || /^[a-zA-Z]:/.test(posix)) return null;
  const norm = path.posix.normalize(posix);
  if (norm === "." || norm === ".." || norm.startsWith("../")) return null;
  const segs = norm.split("/");
  if (segs.some((s) => s === "node_modules" || s === ".git" || s === "__pycache__" || s === ".DS_Store")) return null;
  return norm;
}

export function humanList(names: string[], max = 3): string {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length <= max) return unique.join(", ");
  return `${unique.slice(0, max).join(", ")} +${unique.length - max} more`;
}

export const HOSTED_PWA_URL = "https://bhairabmahanta.github.io/opencode-pocket/";

export function normalizeOptions(raw: unknown): PocketOptions {
  const o = (raw ?? {}) as Record<string, unknown>;
  const defaults = {
    pwaUrl: HOSTED_PWA_URL,
    webPush: true,
    nativePush: true,
    tunnelPreview: true,
    notify: "changes",
    maxDeliverables: 300,
    maxChanges: 500,
  } satisfies PocketOptions;

  let pwaUrl: string | null = HOSTED_PWA_URL;
  if (typeof o.pwaUrl === "string" && o.pwaUrl.trim()) {
    pwaUrl = o.pwaUrl.trim();
    if (!/^https?:\/\//i.test(pwaUrl)) pwaUrl = `https://${pwaUrl}`;
    if (!pwaUrl.endsWith("/")) pwaUrl += "/";
  } else if (typeof o.pwaUrl === "string" && o.pwaUrl.trim() === "") {
    pwaUrl = null;
  }

  const notify = o.notify === "always" || o.notify === "off" ? o.notify : "changes";

  return {
    pwaUrl,
    webPush: typeof o.webPush === "boolean" ? o.webPush : defaults.webPush,
    nativePush: typeof o.nativePush === "boolean" ? o.nativePush : defaults.nativePush,
    tunnelPreview: typeof o.tunnelPreview === "boolean" ? o.tunnelPreview : defaults.tunnelPreview,
    notify,
    maxDeliverables:
      typeof o.maxDeliverables === "number" && o.maxDeliverables > 0
        ? Math.floor(o.maxDeliverables)
        : defaults.maxDeliverables,
    maxChanges:
      typeof o.maxChanges === "number" && o.maxChanges > 0 ? Math.floor(o.maxChanges) : defaults.maxChanges,
  };
}

/** Normalize a dev-server URL for live preview. Returns null unless it is http(s). */
export function normalizePreviewUrl(raw: string): string | null {
  let value = String(raw ?? "").trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^[\w.-]+:\d/.test(value)) return null;
    value = `http://${value}`;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Build the tap-to-open PWA link for a file. */
export function fileDeepLink(pwaUrl: string | null, params: { directory: string; path: string; sessionID?: string }): string | null {
  if (!pwaUrl) return null;
  const q = new URLSearchParams();
  q.set("dir", params.directory);
  q.set("path", params.path);
  if (params.sessionID) q.set("session", params.sessionID);
  return `${pwaUrl}#/file?${q.toString()}`;
}

export function sessionDeepLink(pwaUrl: string | null, sessionID: string): string | null {
  if (!pwaUrl) return null;
  return `${pwaUrl}#/session/${encodeURIComponent(sessionID)}`;
}

export type { DEFAULT_OPTIONS } from "./types.js";
