import { toPosix } from "./kinds";

/**
 * Pocket only browses normal project folders.
 *
 * Rejected so the app can never expose a whole drive, system files or OpenCode's own
 * credentials/config:
 *  - Windows: drive roots (C:\, D:\), UNC paths, Windows, Program Files, ProgramData,
 *    AppData, System32, $RecycleBin, System Volume Information, C:\Users\<name> itself,
 *    .config\opencode, OpenCode data.
 *  - Linux: filesystem root /, /etc, /usr, /bin, /sbin, /lib*, /boot, /dev, /proc, /sys,
 *    /run (except /run/media/<user>/<volume>/<folder>), /root, /snap, /lost+found,
 *    /var (except /var/www/<site>), bare /opt, /srv, /tmp, /mnt, /media roots,
 *    whole mounted volumes (/mnt/<drive>, /media/<user>/<volume>), /home/<user> itself,
 *    WSL system folders under /mnt/<drive>, ~/.config/opencode, OpenCode data.
 *  - Both: credential folders (.ssh, .gnupg, .aws, .kube, .password-store) and
 *    Pocket's own scratch dirs.
 */

function normalizeDir(dir: string): string {
  let p = toPosix(dir.trim()).replace(/\/+$/g, "");
  if (/^[a-zA-Z]:$/.test(p)) p += "/";
  if (p === "") p = "/";
  return p;
}

const DENY_WIN_TOP = [
  /^\$recycle\.?bin(\/|$)/,
  /^system volume information(\/|$)/,
  /^windows(\/|$)/,
  /^program files( \(x86\))?(\/|$)/,
  /^programdata(\/|$)/,
  /^recovery(\/|$)/,
  /^perflogs(\/|$)/,
  /^documents and settings(\/|$)/,
];

/** POSIX top-level system directories that are never project folders. */
const DENY_POSIX_TOP = new Set([
  "etc",
  "bin",
  "sbin",
  "usr",
  "boot",
  "dev",
  "proc",
  "sys",
  "run",
  "root",
  "snap",
  "lost+found",
  "lib",
  "lib32",
  "lib64",
  "libx32",
  "private",
  "system",
  "library",
  "applications",
]);

/** Consecutive path segments that belong to OpenCode itself (config / data / state / cache). */
const DENY_PAIRS: string[][] = [
  [".config", "opencode"],
  [".local", "share", "opencode"],
  [".local", "state", "opencode"],
  [".cache", "opencode"],
];

/** Directory names that are never project folders, wherever they appear. */
const DENY_SEGMENTS = new Set([
  ".opencode-pocket",
  ".playwright-mcp",
  ".ssh",
  ".gnupg",
  ".aws",
  ".kube",
  ".password-store",
]);

function hasSequence(segs: string[], sequence: string[]): boolean {
  outer: for (let i = 0; i + sequence.length <= segs.length; i++) {
    for (let j = 0; j < sequence.length; j++) if (segs[i + j] !== sequence[j]) continue outer;
    return true;
  }
  return false;
}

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
    for (const seq of DENY_PAIRS) if (hasSequence(rest.split("/"), seq)) return false;
    if (rest.split("/").some((s) => DENY_SEGMENTS.has(s))) return false;
    return true;
  }

  if (p === "/") return false;
  const segs = p.split("/").filter(Boolean).map((s) => s.toLowerCase());
  if (segs.length === 0) return false;

  // OpenCode's own config/data and credential folders are never projects.
  for (const seq of DENY_PAIRS) if (hasSequence(segs, seq)) return false;
  if (segs.some((s) => DENY_SEGMENTS.has(s))) return false;

  const top = segs[0]!;

  // /run is system-only, except removable drives at /run/media/<user>/<volume>/<folder>.
  if (top === "run") return segs[1] === "media" && segs.length >= 5;
  if (DENY_POSIX_TOP.has(top)) return false;

  if (top === "home" || top === "users") {
    // /home to /home/<user> is the home folder itself; projects live below it.
    return segs.length >= 3;
  }

  if (top === "var") {
    // Only web roots such as /var/www/<site>; never /var, /var/log, /var/lib, ...
    return segs[1] === "www" && segs.length >= 3;
  }

  if (top === "opt" || top === "srv" || top === "tmp") {
    // Allow /opt/<project>, /srv/<app>, /tmp/<dir>, but not the shared dir itself.
    return segs.length >= 2;
  }

  if (top === "mnt") {
    // /mnt and /mnt/<drive> are whole mounted volumes (on WSL /mnt/c is C:\).
    if (segs.length <= 2) return false;
    if (/^[a-z]$/.test(segs[1]!)) {
      const rest = segs.slice(2).join("/");
      for (const pattern of DENY_WIN_TOP) if (pattern.test(rest)) return false;
      if (/^users\/[^/]+\/?$/.test(rest)) return false;
    }
    return true;
  }

  if (top === "media") {
    // /media, /media/<user> and /media/<user>/<volume> are user dirs / whole drives.
    return segs.length >= 4;
  }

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
    // Windows paths are case-insensitive; Linux paths are not.
    const key = /^[a-zA-Z]:\//.test(norm) ? norm.toLowerCase() : norm;
    if (!seen.has(key)) seen.set(key, norm);
  }
  return [...seen.values()];
}
