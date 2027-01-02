import { normalizeServerUrl } from "./api";

export interface ParsedPairLink {
  url: string;
  password: string;
  hostname?: string;
}

/**
 * Extract the server URL and password from a Pocket pairing link/QR:
 *   https://<pwa>/#/connect?url=<server>&password=<password>
 * Also accepts just the hash, query string, or `#/connect?...` text.
 */
export function parsePairLink(raw: string): ParsedPairLink | null {
  const text = String(raw ?? "").trim();
  if (!text) return null;

  const candidates: string[] = [];
  try {
    const parsed = new URL(text);
    if (parsed.hash) candidates.push(parsed.hash.replace(/^#/, ""));
    if (parsed.search) candidates.push(`/connect${parsed.search}`);
  } catch {
    // Not a full URL — try the raw text below.
  }
  if (text.startsWith("#")) candidates.push(text.slice(1));
  else if (text.startsWith("/") || text.startsWith("connect?")) candidates.push(text);

  for (const candidate of candidates) {
    const [pathPart, queryPart] = candidate.split("?");
    const clean = (pathPart || "").replace(/\/+$/, "");
    if (clean !== "/connect" && clean !== "connect" && clean !== "") continue;
    const params = new URLSearchParams(queryPart ?? "");
    const rawUrl = params.get("url");
    const password = params.get("password");
    if (!rawUrl || password === null) continue;
    try {
      const url = normalizeServerUrl(rawUrl);
      if (!url) continue;
      const hostname = params.get("hostname")?.trim() || undefined;
      return { url, password, hostname };
    } catch {
      // malformed URL parameter — try next candidate
    }
  }
  return null;
}
