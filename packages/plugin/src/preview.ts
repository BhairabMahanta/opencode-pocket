import crypto from "node:crypto";
import http from "node:http";
import net from "node:net";
import type { OpenTunnelConnection } from "@opentunnel/client";

type OpenTunnelClient = ReturnType<typeof import("@opentunnel/client").create>;

/**
 * Live preview tunnels.
 *
 * A dev server usually listens on http://localhost:<port> on the user's computer.
 * Phones often can't reach that directly (localhost binding, firewall, router
 * client isolation, or mobile data). When this computer already has an OpenTunnel
 * identity (created by `opencode pair --remote`), we attach a temporary route to
 * that same tunnel through a tiny local rewriting proxy:
 *
 *   phone (https://<route>.<tunnel-host>) -> OpenTunnel -> local proxy (127.0.0.1)
 *     -> Host/Origin rewritten to localhost:<port> -> dev server
 *
 * That yields an HTTPS URL that works anywhere, embeds inside the hosted HTTPS
 * Pocket app, and keeps HMR WebSockets working. Routes live only for the plugin
 * process / session and are released when the preview changes, clears or the
 * plugin stops.
 */

export interface PreviewTunnelOptions {
  enabled: boolean;
  profile?: string;
  debug?: (...args: unknown[]) => void;
}

interface ActivePreview {
  targetUrl: string;
  tunnelUrl: string;
  proxy: http.Server;
  proxyPort: number;
  connection: OpenTunnelConnection;
  route: string;
}

function isLoopbackHost(host: string): boolean {
  const value = host.toLowerCase();
  return value === "localhost" || value === "127.0.0.1" || value === "0.0.0.0" || value === "::1" || value === "[::1]";
}

function parseTarget(rawUrl: string): { host: string; port: number } | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
    if (!Number.isFinite(port) || port <= 0 || port > 65535) return null;
    const host = isLoopbackHost(url.hostname) ? "127.0.0.1" : url.hostname;
    return { host, port };
  } catch {
    return null;
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch);
}

const BROWSER_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

function startPreviewProxy(
  targetHost: string,
  targetPort: number,
  getPublicOrigin: () => string,
): Promise<{ server: http.Server; port: number }> {
  const localHostHeader = `localhost:${targetPort}`;
  const localOrigin = `http://localhost:${targetPort}`;

  const rewriteFromPublic = (value: string | undefined): string | undefined => {
    if (!value) return value;
    const pub = getPublicOrigin();
    if (pub && value.startsWith(pub)) return localOrigin + value.slice(pub.length);
    return value;
  };

  const forwardedHeaders = (raw: http.IncomingHttpHeaders): Record<string, string | string[]> => {
    const out: Record<string, string | string[]> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (value === undefined) continue;
      if (key === "host") {
        out.host = localHostHeader;
        continue;
      }
      if (key === "origin" || key === "referer") {
        const text = Array.isArray(value) ? value[0] : value;
        out[key] = rewriteFromPublic(text) ?? value;
        continue;
      }
      out[key] = value;
    }
    if (!out.host) out.host = localHostHeader;
    return out;
  };

  const server = http.createServer((req, res) => {
    const headers = forwardedHeaders(req.headers);
    const upstream = http.request(
      { host: targetHost, port: targetPort, method: req.method, path: req.url, headers },
      (up) => {
        const out: http.OutgoingHttpHeaders = {};
        for (const [key, value] of Object.entries(up.headers)) {
          if (value === undefined) continue;
          const lower = key.toLowerCase();
          // The preview is proxied for embedding inside Pocket; don't let the dev server block framing.
          if (lower === "x-frame-options" || lower === "content-security-policy" || lower === "content-security-policy-report-only") continue;
          if (lower === "location" && typeof value === "string") {
            try {
              const parsed = new URL(value);
              if (isLoopbackHost(parsed.hostname) && Number(parsed.port || (parsed.protocol === "https:" ? 443 : 80)) === targetPort) {
                const pub = getPublicOrigin();
                out[key] = pub ? pub + parsed.pathname + parsed.search + parsed.hash : value;
                continue;
              }
            } catch {
              // relative redirect — leave as-is
            }
          }
          out[key] = value;
        }
        res.writeHead(up.statusCode || 502, out);
        up.pipe(res);
      },
    );
    upstream.on("error", (error) => {
      if (!res.headersSent) res.writeHead(502, { "content-type": "text/html; charset=utf-8" });
      res.end(
        `<html><body style="font-family:system-ui,sans-serif;padding:24px;line-height:1.5">` +
          `<h3>Preview can't reach the dev server</h3>` +
          `<p>${escapeHtml(String((error as Error)?.message ?? error))}</p>` +
          `<p>Is it still running on port ${targetPort}?</p></body></html>`,
      );
    });
    req.on("aborted", () => upstream.destroy());
    req.pipe(upstream);
  });

  // Forward WebSocket upgrades (Vite/Next HMR) to the dev server with a localhost Host/Origin.
  server.on("upgrade", (req, socket, head) => {
    const upstream = net.connect(targetPort, targetHost, () => {
      const headers = forwardedHeaders(req.headers);
      let raw = `${req.method || "GET"} ${req.url || "/"} HTTP/${req.httpVersion}\r\n`;
      for (const [key, value] of Object.entries(headers)) {
        if (Array.isArray(value)) for (const item of value) raw += `${key}: ${item}\r\n`;
        else raw += `${key}: ${value}\r\n`;
      }
      raw += "\r\n";
      upstream.write(raw);
      if (head && head.length > 0) upstream.write(head);
      upstream.pipe(socket);
      socket.pipe(upstream);
    });
    const destroy = () => {
      upstream.destroy();
      socket.destroy();
    };
    upstream.on("error", destroy);
    socket.on("error", destroy);
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Could not allocate a preview proxy port"));
        return;
      }
      resolve({ server, port: address.port });
    });
  });
}

interface ProbeResult {
  ok: boolean;
  blockedHost?: boolean;
  status?: number;
}

/** Fetch the public tunnel URL to confirm the certificate, proxy and dev server all answer. */
async function probeTunnel(tunnelUrl: string): Promise<ProbeResult> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(tunnelUrl, {
        redirect: "manual",
        signal: AbortSignal.timeout(6000),
        headers: { "user-agent": BROWSER_UA, accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
      });
      const text = res.status >= 400 ? (await res.text()).slice(0, 4000) : "";
      if (res.status >= 200 && res.status < 400) return { ok: true, status: res.status };
      if (/blocked request|host.*not allowed|allowedHosts/i.test(text)) return { ok: false, blockedHost: true, status: res.status };
      // The dev server answered through the tunnel with an HTTP error — the route itself works.
      return { ok: true, status: res.status };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
  }
  return { ok: false };
}

export class PreviewTunnels {
  private readonly enabled: boolean;
  private readonly profile: string;
  private readonly debug: (...args: unknown[]) => void;
  private client: OpenTunnelClient | null = null;
  private clientChecked = false;
  private unavailable = false;
  private lastFailureAt = 0;
  private readonly active = new Map<string, ActivePreview>();
  private readonly pending = new Map<string, { targetUrl: string; promise: Promise<string | null> }>();

  constructor(options: PreviewTunnelOptions) {
    this.enabled = options.enabled;
    this.profile = options.profile || process.env.OPENTUNNEL_PROFILE || "default";
    this.debug = options.debug ?? (() => {});
  }

  get isEnabled(): boolean {
    return this.enabled && !this.unavailable;
  }

  private async ensureClient(): Promise<OpenTunnelClient | null> {
    if (!this.enabled || this.unavailable) return null;
    if (this.client) return this.client;
    if (this.clientChecked) return this.client;
    this.clientChecked = true;
    try {
      // Load lazily so a missing/incompatible optional tunnel dependency can never
      // stop the whole Pocket plugin from loading.
      const { create } = await import("@opentunnel/client");
      const client = create();
      this.client = client;
      const identity = await client.tunnel.get({ profile: this.profile });
      if (!identity) {
        this.debug("no existing OpenTunnel identity for profile", this.profile);
        this.unavailable = true;
        return null;
      }
      return client;
    } catch (error) {
      this.debug("OpenTunnel client unavailable", String(error));
      this.unavailable = true;
      return null;
    }
  }

  /** Currently active public URL for this session's target, if any. */
  activeUrl(sessionID: string, targetUrl: string): string | null {
    const entry = this.active.get(sessionID);
    return entry && entry.targetUrl === targetUrl ? entry.tunnelUrl : null;
  }

  /** Path of the live preview if a tunnel failed because the dev server rejected the tunnel host. */
  lastError(sessionID: string): string {
    return this.errors.get(sessionID) ?? "";
  }

  private readonly errors = new Map<string, string>();

  /** Attach (or reuse) a public HTTPS route for this session's preview target. Resolves null on failure. */
  async ensure(sessionID: string, targetUrl: string): Promise<string | null> {
    if (!this.enabled) return null;
    const existing = this.active.get(sessionID);
    if (existing && existing.targetUrl === targetUrl) return existing.tunnelUrl;
    if (existing) await this.close(sessionID);
    const inFlight = this.pending.get(sessionID);
    if (inFlight && inFlight.targetUrl === targetUrl) return inFlight.promise;
    if (Date.now() - this.lastFailureAt < 15_000) return null;
    const promise = this.connectSession(sessionID, targetUrl).finally(() => {
      const current = this.pending.get(sessionID);
      if (current && current.promise === promise) this.pending.delete(sessionID);
    });
    this.pending.set(sessionID, { targetUrl, promise });
    return promise;
  }

  private async connectSession(sessionID: string, targetUrl: string): Promise<string | null> {
    this.errors.delete(sessionID);
    const client = await this.ensureClient();
    if (!client) return null;
    const target = parseTarget(targetUrl);
    if (!target) return null;
    let publicOrigin = "";
    let proxy: { server: http.Server; port: number } | null = null;
    let connection: OpenTunnelConnection | null = null;
    const route = `pv${crypto.randomBytes(6).toString("hex")}`;
    try {
      proxy = await startPreviewProxy(target.host, target.port, () => publicOrigin);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        connection = await client.tunnel.connect({
          profile: this.profile,
          routes: { [route]: `127.0.0.1:${proxy.port}` },
          onRouteConflict: "fail",
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
      const tunnelUrl = connection.urls[route];
      if (!tunnelUrl) throw new Error("tunnel route URL missing");
      publicOrigin = new URL(tunnelUrl).origin;
      const probe = await probeTunnel(tunnelUrl);
      if (probe.blockedHost) {
        this.errors.set(sessionID, "blocked-host");
        throw new Error("dev server rejected the tunnel host");
      }
      if (!probe.ok) throw new Error("tunnel URL did not answer");
      const entry: ActivePreview = {
        targetUrl,
        tunnelUrl,
        proxy: proxy.server,
        proxyPort: proxy.port,
        connection,
        route,
      };
      this.active.delete(sessionID);
      this.active.set(sessionID, entry);
      while (this.active.size > 6) {
        const oldest = this.active.keys().next().value as string | undefined;
        if (!oldest || oldest === sessionID) break;
        await this.close(oldest);
      }
      this.debug("tunnel preview ready", sessionID, tunnelUrl);
      return tunnelUrl;
    } catch (error) {
      this.debug("tunnel preview failed", String(error));
      this.lastFailureAt = Date.now();
      try {
        if (connection) await connection.close();
      } catch {
        // ignore
      }
      try {
        proxy?.server.close();
      } catch {
        // ignore
      }
      return null;
    }
  }

  async close(sessionID: string): Promise<void> {
    this.errors.delete(sessionID);
    const entry = this.active.get(sessionID);
    if (!entry) return;
    this.active.delete(sessionID);
    try {
      await entry.connection.close();
    } catch {
      // ignore
    }
    try {
      entry.proxy.close();
    } catch {
      // ignore
    }
    try {
      (entry.proxy as http.Server & { closeAllConnections?: () => void }).closeAllConnections?.();
    } catch {
      // ignore
    }
  }

  async dispose(): Promise<void> {
    await Promise.all([...this.active.keys()].map((key) => this.close(key)));
    try {
      await this.client?.dispose();
    } catch {
      // ignore
    }
    this.client = null;
  }
}
