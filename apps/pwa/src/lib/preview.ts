import type { ChatMessage } from "./types";

/**
 * Helpers for the Live preview viewer: find a dev-server URL in the conversation,
 * turn localhost into a phone-reachable LAN address, and decide whether the URL
 * can be embedded in an iframe from the current page origin.
 */

const ANSI_RE = /\x1b\[[0-9;?]*[ -/]*[@-~]/g;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]", "::"]);

const PREVIEW_URL_RE =
  /https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|(?:10(?:\.\d{1,3}){3})|(?:192\.168(?:\.\d{1,3}){2})|(?:172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})|(?:[a-zA-Z0-9-]+\.)*[a-zA-Z0-9-]+\.local)(?::\d{2,5})?(?:[/?#][^\s"'<>)\]]*)?/gi;

export function normalizePreviewUrl(raw: string | undefined | null): string | null {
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

function isPrivateIpv4(host: string): boolean {
  return /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
}

export interface ResolvePreviewOptions {
  /** The OpenCode server URL Pocket is connected to. */
  connectionUrl: string;
  /** LAN IPv4 addresses reported by the plugin (`info` RPC). */
  lanAddresses?: string[];
}

export interface ResolvedPreview {
  url: string;
  /** True when localhost was swapped for a LAN address. */
  hostReplaced: boolean;
  /** True when the URL still points at loopback and won't load on another device. */
  loopback: boolean;
}

/**
 * Make a preview URL reachable from the phone: replace localhost/127.0.0.1/0.0.0.0
 * with a LAN address (connection host if Pocket is already connected over LAN,
 * otherwise the first address from the plugin's `info` RPC).
 */
export function resolvePreviewTarget(rawUrl: string, options: ResolvePreviewOptions): ResolvedPreview | null {
  const normalized = normalizePreviewUrl(rawUrl);
  if (!normalized) return null;
  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!LOOPBACK_HOSTS.has(host)) return { url: url.toString(), hostReplaced: false, loopback: false };

  let connectionHost = "";
  try {
    connectionHost = new URL(options.connectionUrl).hostname.toLowerCase();
  } catch {
    connectionHost = "";
  }
  let replacement = "";
  if (connectionHost && (isPrivateIpv4(connectionHost) || connectionHost.endsWith(".local"))) {
    replacement = connectionHost;
  }
  if (!replacement) {
    const candidate = (options.lanAddresses ?? []).map((item) => String(item).trim()).find(Boolean);
    if (candidate) replacement = candidate;
  }
  if (!replacement) return { url: url.toString(), hostReplaced: false, loopback: true };

  try {
    url.hostname = replacement;
  } catch {
    return { url: url.toString(), hostReplaced: false, loopback: true };
  }
  return { url: url.toString(), hostReplaced: true, loopback: false };
}

function cleanMatch(raw: string): string {
  return raw.replace(/[.,;:!?]+$/g, "").replace(/&amp;/g, "&");
}

/** Extract candidate preview URLs from plain text, newest last. */
export function urlsInText(text: string): string[] {
  const clean = String(text ?? "").replace(ANSI_RE, "");
  const found: string[] = [];
  const re = new RegExp(PREVIEW_URL_RE.source, "gi");
  let match: RegExpExecArray | null;
  while ((match = re.exec(clean))) {
    const value = cleanMatch(match[0]);
    if (value) found.push(value);
  }
  return found;
}

function toolOutputText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((entry: any) => (entry && entry.type === "text" && typeof entry.text === "string" ? entry.text : ""))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

/**
 * Walk the conversation and collect dev-server URLs, most recent first.
 * Looks at user/assistant text and tool output (where Vite/Next/etc. print
 * "Local: http://localhost:5173/") plus tool inputs with a `url` field.
 */
export function extractPreviewCandidates(messages: ChatMessage[], ignoreOrigins: string[] = []): string[] {
  const ignored = new Set(
    ignoreOrigins
      .map((origin) => {
        try {
          return new URL(origin).origin;
        } catch {
          return "";
        }
      })
      .filter(Boolean),
  );
  const seen = new Map<string, number>();
  let seq = 0;
  const add = (raw: string) => {
    const normalized = normalizePreviewUrl(raw);
    if (!normalized) return;
    try {
      if (ignored.has(new URL(normalized).origin)) return;
    } catch {
      return;
    }
    seen.set(normalized, ++seq);
  };

  for (const message of messages) {
    if (message.type === "user") {
      for (const url of urlsInText(message.text ?? "")) add(url);
      continue;
    }
    if (message.type !== "assistant") continue;
    const parts = Array.isArray(message.content) ? message.content : [];
    for (const part of parts) {
      const record = part as Record<string, any>;
      if (record.type === "text" && typeof record.text === "string") {
        for (const url of urlsInText(record.text)) add(url);
        continue;
      }
      if (record.type === "tool") {
        const state = record.state ?? {};
        const input = state.input ?? {};
        if (typeof input.url === "string") {
          for (const url of urlsInText(input.url)) add(url);
          if (/^https?:\/\//i.test(input.url.trim())) add(input.url.trim());
        }
        for (const url of urlsInText(toolOutputText(state.content))) add(url);
        for (const url of urlsInText(toolOutputText(state.error))) add(url);
      }
    }
  }

  return [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([url]) => url);
}

export interface Embeddability {
  embed: boolean;
  reason?: "mixed-content" | "invalid";
}

/** Whether `url` can be shown in an iframe on a page served over `pageProtocol`. */
export function canEmbedPreview(url: string, pageProtocol: string): Embeddability {
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return { embed: false, reason: "invalid" };
  }
  if (target.protocol !== "http:" && target.protocol !== "https:") return { embed: false, reason: "invalid" };
  if (pageProtocol === "https:" && target.protocol === "http:") return { embed: false, reason: "mixed-content" };
  return { embed: true };
}

/** Add/replace a cache-busting query parameter so reloading the iframe actually re-fetches. */
export function withPreviewNonce(url: string, nonce: number): string {
  try {
    const target = new URL(url);
    target.searchParams.set("__pocket_preview", String(nonce));
    return target.toString();
  } catch {
    return url;
  }
}
