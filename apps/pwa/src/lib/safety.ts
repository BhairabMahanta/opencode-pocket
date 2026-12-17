import { toPosix } from "./kinds";

/**
 * Pocket only browses normal project folders. Drive/filesystem roots, OS and system
 * directories, AppData, OpenCode's own config and the user's home directory itself are
 * rejected so the app can never expose something like C:\Windows\System32 or an entire drive.
 */

function normalizeDir(dir: string): string {
  let p = toPosix(dir.trim()).replace(/\/+$/g, "");
  if (/^[a-zA-Z]:$/.test(p)) p += "/";
  if (p === "") p = "/";
  return p;
}

const DENY_WIN_TOP = [
  /^\$recycle\.bin(\/|$)/,
  /^system volume information(\/|$)/,
  /^windows(\/|$)/,
  /^program files( \(x86\))?(\/|$)/,
  /^programdata(\/|$)/,
  /^recovery(\/|$)/,
  /^perflogs(\/|$)/,
  /^documents and settings(\/|$)/,
];

const DENY_POSIX_TOP = new Set([
  "etc",
  "bin",
  "sbin",
  "usr",
  "var",
  "boot",
  "dev",
  "proc",
  "sys",
  "private",
  "system",
  "library",
  "applications",
  "run",
  "opt",
  "snap",
  "root",
  "lost+found",
]);

export function isSafeRoot(dir?: string | null): boolean {
  if (!dir) return false;
  const raw = toPosix(String(dir).trim());
  if (!raw) return false;
  if (raw.startsWith("//")) return false; // UNC / device paths
  const win = /^[a-zA-Z]:\//.test(raw);
  if (!win && !raw.startsWith("/")) return false; // must be absolute
  const p = normalizeDir(raw);
  const lower = p.toLowerCase();

  if (win) {
    if (/^[a-z]:\/$/.test(lower)) return false; // drive root like C:\ or D:\
    const rest = lower.slice(3); // after "c:/"
    if (!rest) return false;
    for (const pattern of DENY_WIN_TOP) if (pattern.test(rest)) return false;
    if (/^users\/[^/]+\/?$/.test(rest)) return false; // home folder itself
    if (/^users\/[^/]+\/appdata(\/|$)/.test(rest)) return false;
    if (/^users\/[^/]+\/\.config\/opencode(\/|$)/.test(rest)) return false;
    if (/(^|\/)\.opencode-pocket(\/|$)/.test(rest)) return false;
    if (/(^|\/)\.playwright-mcp(\/|$)/.test(rest)) return false;
    return true;
  }

  if (p === "/") return false;
  const segs = p.split("/").filter(Boolean).map((s) => s.toLowerCase());
  if (segs.length === 0) return false;
  if (DENY_POSIX_TOP.has(segs[0]!)) return false;
  if ((segs[0] === "home" || segs[0] === "users") && segs.length <= 2) return false;
  if (segs.length >= 3 && segs[segs.length - 2] === ".config" && segs[segs.length - 1] === "opencode") return false;
  if (segs.includes(".opencode-pocket") || segs.includes(".playwright-mcp")) return false;
  return true;
}

/** Normalize a workspace-relative path. Returns null for traversal, absolute paths or NUL bytes. */
export function cleanRelative(input?: string | null): string | null {
  if (input === undefined || input === null) return "";
  const s = toPosix(String(input)).trim();
  if (s === "" || s === ".") return "";
  if (s.startsWith("/") || /^[a-zA-Z]:/.test(s)) return null;
  const parts: string[] = [];
  for (const seg of s.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") return null;
    if (seg.includes("\0")) return null;
    parts.push(seg);
  }
  return parts.join("/");
}

export function safeProjectDirs(dirs: (string | undefined | null)[]): string[] {
  const seen = new Map<string, string>();
  for (const dir of dirs) {
    if (!dir || !isSafeRoot(dir)) continue;
    const norm = normalizeDir(dir);
    const key = norm.toLowerCase();
    if (!seen.has(key)) seen.set(key, norm);
  }
  return [...seen.values()];
}
