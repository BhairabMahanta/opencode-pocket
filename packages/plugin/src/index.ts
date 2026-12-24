import { Plugin } from "@opencode/plugin";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { PocketRpc } from "./rpc.js";
import { mutateState, readState, trimState } from "./store.js";
import { generateVapid, sendWebPush, type PushPayload } from "./push.js";
import { PreviewTunnels } from "./preview.js";
import {
  chatDeepLink,
  chatListDeepLink,
  dirKey,
  fileDeepLink,
  fileId,
  humanList,
  isSafeProjectDirectory,
  kindOf,
  normalizeOptions,
  normalizePreviewUrl,
  resolveInDirectory,
  safeRelativePath,
  samePath,
} from "./util.js";
import type { ChangeRecord, Deliverable, PocketOptions, PocketState } from "./types.js";

const VERSION = "0.5.1";

const POCKET_INSTRUCTIONS =
  "OpenCode Pocket is installed for this workspace. When you create or update a deliverable the user may want on their phone " +
  "(PDF, Word, Excel, PowerPoint, image, archive, report, data export, or any generated document), call the pocket_share tool " +
  "with the workspace-relative file paths before you finish, and include the returned links in your reply so they are tappable on " +
  "the phone. Do not call pocket_share for ordinary source-code edits. " +
  "When you build or work on a website or web app and a dev server is running (or you open a page for the user to see), call the " +
  "pocket.preview tool with its URL (for example http://localhost:5173) so the user gets a Live button in Pocket. Prefer binding dev " +
  "servers to 0.0.0.0 (for example add --host) so the user's phone can reach the preview on the local network.";

/** Non-internal IPv4 addresses of this computer — used by Pocket to turn localhost preview URLs into LAN URLs. */
function lanAddresses(): string[] {
  const out: string[] = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal && entry.address) out.push(entry.address);
    }
  }
  return [...new Set(out)];
}

type Outcome = "succeeded" | "failed" | "interrupted";

interface PendingTurn {
  directory: string;
  files: Set<string>;
}

function compact<T extends object>(value: T): T {
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (record[key] === undefined) delete record[key];
  }
  return value;
}

function sortedDeliverables(state: PocketState): Deliverable[] {
  return Object.values(state.deliverables).sort((a, b) => b.updatedAt - a.updatedAt);
}

function extractToolPaths(tool: string, input: unknown): string[] {
  const value = (input ?? {}) as Record<string, unknown>;
  const out: string[] = [];
  if (tool === "write" || tool === "edit" || tool === "generate_image") {
    for (const key of ["path", "filePath", "file_path"]) {
      if (typeof value[key] === "string") out.push(value[key] as string);
    }
  }
  if ((tool === "patch" || tool === "apply_patch") && typeof value.patchText === "string") {
    for (const line of (value.patchText as string).split(/\r?\n/)) {
      const match = /^\*\*\* (?:Add File|Update File|Move to):\s*(.+)$/.exec(line.trim());
      if (match?.[1]) out.push(match[1].trim());
    }
  }
  return out;
}

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".astro",
  ".turbo",
  ".cache",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
  "env",
  "target",
  "vendor",
  ".opencode-pocket",
  ".playwright-mcp",
]);

/** Find files modified since a moment inside a workspace (catches shell/python/npm-created files). */
async function scanRecentFiles(root: string, since: number, limit = 120): Promise<string[]> {
  const results: string[] = [];
  const stack: { dir: string; rel: string; depth: number }[] = [{ dir: root, rel: "", depth: 0 }];
  while (stack.length > 0 && results.length < limit) {
    const current = stack.pop()!;
    let entries: import("node:fs").Dirent[];
    try {
      entries = await fs.readdir(current.dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (results.length >= limit) break;
      const entryRel = current.rel ? `${current.rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (current.depth < 6 && !IGNORED_DIRS.has(entry.name) && !entry.name.startsWith(".git")) {
          stack.push({ dir: path.join(current.dir, entry.name), rel: entryRel, depth: current.depth + 1 });
        }
        continue;
      }
      if (!entry.isFile()) continue;
      try {
        const stat = await fs.stat(path.join(current.dir, entry.name));
        if (stat.mtimeMs >= since) results.push(entryRel);
      } catch {
        // unreadable — skip
      }
    }
  }
  return results;
}

export default Plugin.define({
  id: "opencode-pocket",
  async setup(ctx) {
    const options: PocketOptions = normalizeOptions(ctx.options);
    const locationDir = ctx.location.directory;
    const pending = new Map<string, PendingTurn>();
    const toolNames = new Map<string, { name: string; sessionID: string }>();
    const activeByDir = new Map<string, Set<string>>();
    const turnStarts = new Map<string, number>();
    const sessionOwners = new Map<string, { directory: string | undefined; at: number }>();
    const titleCache = new Map<string, { title: string | undefined; at: number }>();
    const debug = (...args: unknown[]) => {
      if (process.env.OPENCODE_POCKET_DEBUG === "1") console.error("[opencode-pocket]", ...args);
    };
    const previewTunnels = new PreviewTunnels({ enabled: options.tunnelPreview !== false, debug });

    /** Validate a project folder for file uploads (same safe-roots policy as the app). */
    async function safeDirectoryRoot(directory: string): Promise<{ root: string } | { error: string }> {
      if (!isSafeProjectDirectory(directory)) return { error: "unsafe-directory" };
      const root = path.resolve(directory.trim());
      try {
        const stat = await fs.stat(root);
        if (!stat.isDirectory()) return { error: "not-a-directory" };
      } catch {
        return { error: "directory-not-found" };
      }
      return { root };
    }

    function insideRoot(realRoot: string, candidate: string): boolean {
      const relReal = path.relative(realRoot, candidate);
      return !!relReal && !relReal.startsWith("..") && !path.isAbsolute(relReal);
    }

    /** Refuse paths that would traverse a symlink/junction out of the project folder. */
    async function parentStaysInside(root: string, relParent: string): Promise<boolean> {
      const realRoot = await fs.realpath(root).catch(() => null);
      if (!realRoot) return false;
      let current = root;
      for (const seg of relParent.split("/").filter(Boolean)) {
        current = path.join(current, seg);
        try {
          const stat = await fs.lstat(current);
          const real = await fs.realpath(current);
          if (real !== realRoot && !insideRoot(realRoot, real)) return false;
          if (!stat.isDirectory() && !stat.isSymbolicLink()) return false;
        } catch (error: any) {
          if (error?.code === "ENOENT") return true;
          return false;
        }
      }
      return true;
    }

    if (options.webPush) {
      await mutateState((state) => {
        if (!state.vapid) state.vapid = generateVapid();
      });
    }

    let emitUpdated: (reason: string) => void = () => {};
    let lastSendableSession: string | undefined;

    async function getSessionInfo(sessionID?: string): Promise<{ title?: string; directory?: string }> {
      if (!sessionID) return {};
      const cached = titleCache.get(sessionID);
      if (cached && Date.now() - cached.at < 30_000) {
        const owner = sessionOwners.get(sessionID);
        return { title: cached.title, directory: owner?.directory };
      }
      try {
        const info: any = await ctx.session.get({ sessionID: sessionID as any });
        const title = typeof info?.title === "string" && info.title.trim() ? info.title.trim() : undefined;
        const directory = typeof info?.location?.directory === "string" ? info.location.directory : undefined;
        titleCache.set(sessionID, { title, at: Date.now() });
        sessionOwners.set(sessionID, { directory, at: Date.now() });
        return { title, directory };
      } catch {
        return {};
      }
    }

    async function getSessionTitle(sessionID?: string): Promise<string | undefined> {
      return (await getSessionInfo(sessionID)).title;
    }

    /** Only the plugin instance for a session's own location handles its changes. */
    async function ownsSession(sessionID?: string): Promise<boolean> {
      if (!sessionID) return false;
      const cached = sessionOwners.get(sessionID);
      if (cached && Date.now() - cached.at < 60_000) {
        return !!cached.directory && samePath(cached.directory, locationDir);
      }
      const info = await getSessionInfo(sessionID);
      if (info.directory) return samePath(info.directory, locationDir);
      return true;
    }

    async function shareFiles(params: {
      paths: string[];
      title?: string;
      note?: string;
      sessionID?: string;
      directory: string;
      origin: "agent" | "auto";
    }): Promise<{ items: Deliverable[]; urls: string[] }> {
      const directory = params.directory;
      const sessionID = params.sessionID;
      const sessionTitle = await getSessionTitle(sessionID);
      const at = Date.now();
      const resolved: { rel: string; abs: string; size: number; mtime: number }[] = [];
      for (const candidate of params.paths) {
        const hit = resolveInDirectory(directory, candidate);
        if (!hit) continue;
        try {
          const stat = await fs.stat(hit.abs);
          if (!stat.isFile()) continue;
          resolved.push({ rel: hit.rel, abs: hit.abs, size: stat.size, mtime: Math.round(stat.mtimeMs) });
        } catch {
          // file missing — skip
        }
      }
      if (resolved.length === 0) return { items: [], urls: [] };

      const items = await mutateState((state) => {
        const collected: Deliverable[] = [];
        for (const file of resolved) {
          const id = fileId(directory, file.rel);
          const existing = state.deliverables[id];
          const name = path.posix.basename(file.rel);
          const origin: "agent" | "auto" = params.origin === "agent" ? "agent" : (existing?.origin ?? "auto");
          const item: Deliverable = compact({
            ...(existing ?? {}),
            id,
            path: file.rel,
            directory,
            name,
            kind: kindOf(name),
            origin,
            title: params.title ?? existing?.title,
            note: params.note ?? existing?.note,
            sessionID: sessionID ?? existing?.sessionID,
            sessionTitle: sessionTitle ?? existing?.sessionTitle,
            size: file.size,
            mtime: file.mtime,
            createdAt: existing?.createdAt ?? at,
            updatedAt: at,
            sharedAt: at,
          } as Deliverable);
          state.deliverables[id] = item;
          collected.push(item);
        }
        trimState(state, options.maxDeliverables, options.maxChanges);
        return collected;
      });

      const urls: string[] = [];
      for (const item of items) {
        const url = fileDeepLink(options.pwaUrl, {
          directory: item.directory,
          path: item.path,
          sessionID: item.sessionID,
        });
        if (url) urls.push(url);
      }
      emitUpdated("share");
      return { items, urls };
    }

    async function notifyTurn(
      sessionID: string,
      files: { rel: string; name: string; kind: string }[],
      outcome: Outcome,
    ) {
      if (options.notify === "off") return;
      const plainDone = outcome === "succeeded" && options.notify === "changes";
      if (files.length === 0 && plainDone) return;

      const sessionTitle = (await getSessionTitle(sessionID)) ?? "OpenCode Pocket";
      const body =
        files.length > 0
          ? `${files.length} file${files.length === 1 ? "" : "s"} changed: ${humanList(files.map((f) => f.name), 3)}`
          : outcome === "failed"
            ? "Prompt failed"
            : outcome === "interrupted"
              ? "Prompt stopped"
              : "Prompt finished";
      const url = chatDeepLink(options.pwaUrl, sessionID) ?? options.pwaUrl ?? undefined;
      const title = sessionTitle.length > 80 ? `${sessionTitle.slice(0, 77)}…` : sessionTitle;

      if (options.webPush) {
        const payload: PushPayload = { title, body, url, tag: `pocket:${sessionID}` };
        const result = await mutateState(async (state) => {
          const sent = await sendWebPush(state, payload);
          if (sent.gone.length > 0) {
            state.subscriptions = state.subscriptions.filter((s) => !sent.gone.includes(s.endpoint));
          }
          return sent;
        });
        if (result.failed > 0 && result.errors.length > 0) {
          console.error(`[opencode-pocket] web push failed: ${result.errors.join(" | ")}`);
        }
        debug("web push", result);
      }

      if (options.nativePush) {
        const push = (ctx as any).experimental?.push;
        if (push && typeof push.send === "function") {
          try {
            await push.send({
              id: `pocket:${sessionID}`,
              sessionID,
              title,
              body,
              attention: false,
            });
          } catch (error) {
            console.error(`[opencode-pocket] native push failed: ${String(error)}`);
          }
        }
      }
    }

    // ------------------------------------------------------------------ RPC
    const registration = await ctx.rpc.register(PocketRpc as any, {
      info: async () => {
        const state = await readState();
        return compact({
          version: VERSION,
          appUrl: options.pwaUrl ?? undefined,
          webPush: options.webPush,
          nativePush: options.nativePush,
          vapidPublicKey: options.webPush ? state.vapid?.publicKey : undefined,
          subscriptions: state.subscriptions.length,
          lanAddresses: lanAddresses(),
        } as any);
      },
      upload: async (input: unknown) => {
        const data = (input ?? {}) as { directory?: string; path?: string; data?: string; overwrite?: boolean };
        const rel = safeRelativePath(String(data.path ?? ""));
        if (!rel) return { ok: false, error: "invalid-path" };
        const dir = await safeDirectoryRoot(String(data.directory ?? ""));
        if ("error" in dir) return { ok: false, error: dir.error };
        const abs = path.resolve(dir.root, rel);
        const inside = path.relative(dir.root, abs);
        if (!inside || inside.startsWith("..") || path.isAbsolute(inside)) return { ok: false, error: "invalid-path" };
        const base64 = String(data.data ?? "");
        if (!base64) return { ok: false, error: "empty-file" };
        if (base64.length > 70 * 1024 * 1024) return { ok: false, error: "too-large" };
        const buffer = Buffer.from(base64, "base64");
        if (buffer.length === 0) return { ok: false, error: "empty-file" };
        if (buffer.length > 50 * 1024 * 1024) return { ok: false, error: "too-large" };
        const relParent = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
        if (!(await parentStaysInside(dir.root, relParent))) return { ok: false, error: "invalid-path" };
        const existing = await fs.lstat(abs).catch(() => null);
        if (existing) {
          if (existing.isSymbolicLink() || existing.isDirectory()) return { ok: false, error: "invalid-path" };
          if (data.overwrite === false) return { ok: false, error: "exists" };
        }
        try {
          await fs.mkdir(path.dirname(abs), { recursive: true });
          const realRoot = await fs.realpath(dir.root);
          const realParent = await fs.realpath(path.dirname(abs));
          if (realParent !== realRoot && !insideRoot(realRoot, realParent)) return { ok: false, error: "invalid-path" };
          await fs.writeFile(abs, buffer);
        } catch (error: any) {
          const denied = error?.code === "EACCES" || error?.code === "EPERM";
          return { ok: false, error: denied ? "permission-denied" : "write-failed" };
        }
        emitUpdated("upload");
        return compact({ ok: true, path: rel, size: buffer.length } as any);
      },
      mkdir: async (input: unknown) => {
        const data = (input ?? {}) as { directory?: string; path?: string };
        const rel = safeRelativePath(String(data.path ?? ""));
        if (!rel) return { ok: false, error: "invalid-path" };
        const dir = await safeDirectoryRoot(String(data.directory ?? ""));
        if ("error" in dir) return { ok: false, error: dir.error };
        const abs = path.resolve(dir.root, rel);
        const inside = path.relative(dir.root, abs);
        if (!inside || inside.startsWith("..") || path.isAbsolute(inside)) return { ok: false, error: "invalid-path" };
        const relParent = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
        if (!(await parentStaysInside(dir.root, relParent))) return { ok: false, error: "invalid-path" };
        try {
          const existing = await fs.lstat(abs).catch(() => null);
          if (existing) {
            if (existing.isSymbolicLink()) {
              const target = await fs.stat(abs).catch(() => null);
              return { ok: false, error: target?.isDirectory() ? "exists" : "file-exists" };
            }
            return { ok: false, error: existing.isDirectory() ? "exists" : "file-exists" };
          }
          await fs.mkdir(abs, { recursive: true });
        } catch (error: any) {
          const denied = error?.code === "EACCES" || error?.code === "EPERM";
          return { ok: false, error: denied ? "permission-denied" : "write-failed" };
        }
        emitUpdated("upload");
        return compact({ ok: true, path: rel } as any);
      },
      preview: async (input: unknown) => {
        const { sessionID } = (input ?? {}) as { sessionID?: string };
        if (!sessionID) return {};
        const state = await readState();
        const entry = state.previews?.[sessionID];
        if (!entry?.url) return {};
        const active = previewTunnels.activeUrl(sessionID, entry.url);
        if (!active && options.tunnelPreview !== false) {
          // Auto-upgrade existing previews — or reconnect after a restart — in the background.
          void previewTunnels
            .ensure(sessionID, entry.url)
            .then((tunnelUrl) => {
              if (tunnelUrl) emitUpdated("preview");
            })
            .catch(() => {});
        }
        return compact({ url: active ?? entry.url, title: entry.title } as any);
      },
      setPreview: async (input: unknown) => {
        const data = (input ?? {}) as { sessionID?: string; url?: string; title?: string };
        const url = normalizePreviewUrl(data.url ?? "");
        if (!data.sessionID || !url) return { ok: false };
        const title = typeof data.title === "string" && data.title.trim() ? data.title.trim().slice(0, 80) : undefined;
        await mutateState((state) => {
          if (!state.previews) state.previews = {};
          state.previews[data.sessionID!] = compact({ url, title, at: Date.now() });
          trimState(state, options.maxDeliverables, options.maxChanges);
        });
        let publicUrl = url;
        if (options.tunnelPreview !== false) {
          const tunnelUrl = await previewTunnels.ensure(data.sessionID, url).catch(() => null);
          if (tunnelUrl) publicUrl = tunnelUrl;
        }
        emitUpdated("preview");
        return compact({ ok: true, url: publicUrl, title } as any);
      },
      clearPreview: async (input: unknown) => {
        const { sessionID } = (input ?? {}) as { sessionID?: string };
        if (!sessionID) return { ok: false };
        await previewTunnels.close(sessionID).catch(() => {});
        await mutateState((state) => {
          if (state.previews) delete state.previews[sessionID];
        });
        emitUpdated("preview");
        return { ok: true };
      },
      deliverables: async () => {
        const state = await readState();
        return { items: sortedDeliverables(state) as any };
      },
      changes: async (input: unknown) => {
        const { sessionID } = (input ?? {}) as { sessionID?: string };
        const state = await readState();
        const items = sessionID ? state.changes.filter((c) => c.sessionID === sessionID) : state.changes;
        return { items: [...items].sort((a, b) => b.at - a.at) as any };
      },
      share: async (input: unknown) => {
        const data = (input ?? {}) as { paths: string[]; title?: string; note?: string; sessionID?: string };
        const result = await shareFiles({
          paths: data.paths ?? [],
          title: data.title,
          note: data.note,
          sessionID: data.sessionID,
          directory: locationDir,
          origin: "agent",
        });
        return { items: result.items as any, urls: result.urls };
      },
      remove: async (input: unknown) => {
        const { id } = (input ?? {}) as { id?: string };
        if (!id) return { ok: false };
        const removed = await mutateState((state) => {
          if (!state.deliverables[id]) return false;
          delete state.deliverables[id];
          return true;
        });
        if (removed) emitUpdated("remove");
        return { ok: removed };
      },
      clearChanges: async (input: unknown) => {
        const { sessionID } = (input ?? {}) as { sessionID?: string };
        await mutateState((state) => {
          state.changes = sessionID ? state.changes.filter((c) => c.sessionID !== sessionID) : [];
        });
        emitUpdated("clearChanges");
        return { ok: true };
      },
      subscribe: async (input: unknown) => {
        const data = (input ?? {}) as {
          endpoint?: string;
          keys?: { p256dh?: string; auth?: string };
          expirationTime?: number;
          userAgent?: string;
        };
        if (!data.endpoint || !data.keys?.p256dh || !data.keys?.auth)
          return { ok: false, count: (await readState()).subscriptions.length };
        const count = await mutateState((state) => {
          const record = compact({
            endpoint: data.endpoint!,
            keys: { p256dh: data.keys!.p256dh!, auth: data.keys!.auth! },
            expirationTime: data.expirationTime ?? null,
            createdAt: Date.now(),
            userAgent: data.userAgent ?? undefined,
          } as any);
          state.subscriptions = [...state.subscriptions.filter((s) => s.endpoint !== record.endpoint), record];
          return state.subscriptions.length;
        });
        emitUpdated("subscribe");
        return { ok: true, count };
      },
      unsubscribe: async (input: unknown) => {
        const { endpoint } = (input ?? {}) as { endpoint?: string };
        const count = await mutateState((state) => {
          state.subscriptions = state.subscriptions.filter((s) => s.endpoint !== endpoint);
          return state.subscriptions.length;
        });
        emitUpdated("subscribe");
        return { ok: true, count };
      },
      testNotification: async (input: unknown) => {
        const data = (input ?? {}) as { title?: string; body?: string };
        const title = data.title?.trim() || "OpenCode Pocket";
        const body = data.body?.trim() || "Notifications are working. You will hear from Pocket when files are ready.";
        const testUrl = chatListDeepLink(options.pwaUrl) ?? options.pwaUrl ?? undefined;
        const result = await mutateState(async (state) => {
          const sent = await sendWebPush(state, {
            title,
            body,
            url: testUrl,
            tag: "pocket:test",
          });
          if (sent.gone.length > 0) {
            state.subscriptions = state.subscriptions.filter((s) => !sent.gone.includes(s.endpoint));
          }
          return sent;
        });
        let native = false;
        const push = (ctx as any).experimental?.push;
        if (options.nativePush && push && typeof push.send === "function") {
          const state = await readState();
          const sessionID = lastSendableSession ?? state.changes[state.changes.length - 1]?.sessionID;
          if (sessionID) {
            try {
              await push.send({ id: "pocket:test", sessionID, title, body, attention: false });
              native = true;
            } catch {
              native = false;
            }
          }
        }
        return compact({
          ok: result.failed === 0 && (result.sent > 0 || native),
          webSent: result.sent,
          webFailed: result.failed,
          native,
          errors: result.errors.length > 0 ? result.errors : undefined,
        } as any);
      },
    } as any);

    emitUpdated = (reason: string) => {
      try {
        void Promise.resolve((registration as any).events?.emit?.("updated", { reason })).catch(() => {});
      } catch {
        // events are best-effort
      }
    };

    // ------------------------------------------------------------------ Tool
    await ctx.tool.transform((editor) => {
      editor.namespace({
        name: "pocket",
        description: "Share workspace files with the user's phone through OpenCode Pocket.",
      });
      editor.add({
        name: "share",
        description:
          "Publish files from this workspace to OpenCode Pocket so the user can preview, download and share them from their phone. " +
          "Call this whenever you create or update a deliverable (PDF, Word/Excel/PowerPoint, image, archive, report, data export) or " +
          "any file the user will want on their phone. Returns tap-to-open links; include them in your final reply.",
        input: {
          type: "object",
          properties: {
            paths: {
              type: "array",
              items: { type: "string" },
              minItems: 1,
              description: "Workspace-relative paths of the files to share.",
            },
            title: { type: "string", description: "Optional short title for the deliverable." },
            note: { type: "string", description: "Optional one-line note shown in Pocket." },
          },
          required: ["paths"],
          additionalProperties: false,
        },
        options: { namespace: "pocket", codemode: true },
        execute: async (input: unknown, toolCtx: any) => {
          const data = (input ?? {}) as { paths?: unknown; title?: string; note?: string };
          const paths = Array.isArray(data.paths) ? data.paths.filter((p): p is string => typeof p === "string" && !!p.trim()) : [];
          if (paths.length === 0) {
            return { content: "pocket_share: no file paths were provided." };
          }
          const sessionID: string | undefined = toolCtx?.sessionID;
          const result = await shareFiles({
            paths,
            title: data.title,
            note: data.note,
            sessionID,
            directory: locationDir,
            origin: "agent",
          });
          if (result.items.length === 0) {
            return {
              content:
                "pocket_share: none of those files exist inside this workspace: " + paths.join(", ") + ". Pass workspace-relative paths to files that exist.",
            };
          }
          const lines = result.items.map((item, index) => {
            const url = result.urls[index];
            const extra = url ? ` — ${url}` : "";
            return `- ${item.path} (${item.kind})${extra}`;
          });
          let content = `Shared ${result.items.length} file${result.items.length === 1 ? "" : "s"} with OpenCode Pocket:\n${lines.join("\n")}`;
          if (result.urls.length > 0) {
            content += "\nInclude these links in your reply so the user can tap them on their phone.";
          }
          return {
            content,
            metadata: { items: result.items, urls: result.urls },
          };
        },
      });
      editor.add({
        name: "preview",
        description:
          "Expose a live web preview URL for the current chat (a running dev server or web page the user should see, e.g. http://localhost:5173). " +
          "Call this when you build or change a website/web app and a dev server is running, or when the user asks to view the page. " +
          "Pocket shows a Live button at the top of the chat that opens the URL in the user's phone browser or in-app viewer. " +
          "If the dev server only listens on localhost, restart it bound to 0.0.0.0 (e.g. --host) so the phone can reach it.",
        input: {
          type: "object",
          properties: {
            url: { type: "string", description: "HTTP(S) URL to preview, e.g. http://localhost:5173" },
            title: { type: "string", description: "Optional short label, e.g. the page or app name." },
          },
          required: ["url"],
          additionalProperties: false,
        },
        options: { namespace: "pocket", codemode: true },
        execute: async (input: unknown, toolCtx: any) => {
          const data = (input ?? {}) as { url?: unknown; title?: unknown };
          const url = normalizePreviewUrl(typeof data.url === "string" ? data.url : "");
          if (!url) {
            return { content: "pocket_preview: pass an http(s) URL, for example http://localhost:5173." };
          }
          const sessionID: string | undefined = toolCtx?.sessionID;
          if (!sessionID) {
            return { content: "pocket_preview: no active session — the preview URL was not saved." };
          }
          const title = typeof data.title === "string" && data.title.trim() ? data.title.trim().slice(0, 80) : undefined;
          await mutateState((state) => {
            if (!state.previews) state.previews = {};
            state.previews[sessionID] = compact({ url, title, at: Date.now() });
            trimState(state, options.maxDeliverables, options.maxChanges);
          });
          let tunnelUrl: string | null = null;
          if (options.tunnelPreview !== false) {
            try {
              tunnelUrl = await previewTunnels.ensure(sessionID, url);
            } catch {
              tunnelUrl = null;
            }
          }
          emitUpdated("preview");
          if (tunnelUrl) {
            return {
              content:
                `Live preview ready over HTTPS: ${tunnelUrl} — routed through this computer's OpenTunnel tunnel, so it opens ` +
                `in Pocket's Live viewer on the phone from any network (with HMR live reload). ` +
                `The route is temporary and closes when the preview changes or OpenCode stops.`,
              metadata: { url: tunnelUrl, target: url, title, tunneled: true },
            };
          }
          const blocked = previewTunnels.lastError(sessionID) === "blocked-host";
          return {
            content:
              `Live preview set for this chat: ${url}. The user sees a Live button at the top of this chat in Pocket ` +
              `(on their phone, localhost is replaced with this computer's LAN address; no HTTPS tunnel was available). ` +
              (blocked
                ? `The dev server rejected the tunnel host — allow ".opentunnel.xyz" in its allowed hosts (Vite: server.allowedHosts) and call pocket.preview again. `
                : "") +
              `If the page is not reachable from the phone, make sure the dev server listens on 0.0.0.0 and that the phone is on the same Wi-Fi.`,
            metadata: { url, target: url, title, tunneled: false },
          };
        },
      });
    });

    // ------------------------------------------------------ Agent instructions
    await ctx.session.hook("context", (event: any) => {
      event.system.push({ type: "text", text: POCKET_INSTRUCTIONS });
    });

    // ------------------------------------------------------- Change detection
    const rememberChange = (sessionID: string, rawPath: string) => {
      const hit = resolveInDirectory(locationDir, rawPath);
      if (!hit) return;
      if (hit.rel.split("/").some((segment) => segment === "node_modules" || segment === ".git" || segment === "__pycache__")) return;
      let entry = pending.get(sessionID);
      if (!entry) {
        entry = { directory: locationDir, files: new Set() };
        pending.set(sessionID, entry);
      }
      entry.files.add(hit.rel);
      debug("remember change", sessionID, hit.rel);
    };

    async function flushSession(sessionID: string, outcome: Outcome) {
      const entry = pending.get(sessionID);
      pending.delete(sessionID);
      const candidates = new Set<string>(entry ? entry.files : []);
      const startedAt = turnStarts.get(sessionID);
      turnStarts.delete(sessionID);
      const scanSince = startedAt ?? Date.now() - 120_000;
      try {
        for (const rel of await scanRecentFiles(locationDir, scanSince - 1500)) candidates.add(rel);
      } catch (error) {
        debug("scan failed", String(error));
      }
      const existing: { rel: string; abs: string; size: number; mtime: number; name: string; kind: string }[] = [];
      for (const rel of candidates) {
        if (rel.split("/").some((segment) => IGNORED_DIRS.has(segment))) continue;
        try {
          const abs = path.resolve(locationDir, rel);
          const stat = await fs.stat(abs);
          if (!stat.isFile()) continue;
          existing.push({
            rel,
            abs,
            size: stat.size,
            mtime: Math.round(stat.mtimeMs),
            name: path.posix.basename(rel),
            kind: kindOf(rel),
          });
        } catch {
          // deleted or moved — ignore
        }
      }

      const sessionTitle = await getSessionTitle(sessionID);
      if (existing.length > 0) {
        lastSendableSession = sessionID;
        const at = Date.now();
        await mutateState((state) => {
          for (const file of existing) {
            const id = fileId(locationDir, file.rel);
            const previous = state.deliverables[id];
            const item: Deliverable = compact({
              ...(previous ?? {}),
              id,
              path: file.rel,
              directory: locationDir,
              name: file.name,
              kind: kindOf(file.name),
              origin: previous?.origin === "agent" ? "agent" : "auto",
              sessionID,
              sessionTitle: sessionTitle ?? previous?.sessionTitle,
              size: file.size,
              mtime: file.mtime,
              createdAt: previous?.createdAt ?? at,
              updatedAt: at,
            } as Deliverable);
            state.deliverables[id] = item;
            const change: ChangeRecord = {
              id,
              path: file.rel,
              directory: locationDir,
              name: file.name,
              kind: kindOf(file.name),
              sessionID,
              origin: "auto",
              at,
            };
            state.changes.push(change);
          }
          trimState(state, options.maxDeliverables, options.maxChanges);
        });
        emitUpdated("changes");
      }

      try {
        await notifyTurn(sessionID, existing, outcome);
      } catch (error) {
        console.error(`[opencode-pocket] notify failed: ${String(error)}`);
      }
    }

    await ctx.tool.hook("execute.after", async (event: any) => {
      if (event.status !== "completed") return;
      if (!(await ownsSession(String(event.sessionID)))) return;
      const paths = extractToolPaths(String(event.tool ?? ""), event.input);
      for (const p of paths) rememberChange(String(event.sessionID), p);
    });

    // ------------------------------------------------------------- Event loop
    const controller = new AbortController();
    const run = async () => {
      for await (const event of ctx.event.subscribe({
        types: [
          "session.execution.started",
          "session.execution.succeeded",
          "session.execution.failed",
          "session.execution.interrupted",
          "session.tool.input.started",
          "session.tool.called",
          "filesystem.changed",
        ],
        signal: controller.signal,
      } as any)) {
        const ev = event as any;
        const type: string = ev.type;
        const data = ev.data ?? {};

        if (type === "session.execution.started") {
          const sessionID: string | undefined = data.sessionID;
          if (!sessionID) continue;
          if (!(await ownsSession(sessionID))) continue;
          const key = dirKey(locationDir);
          const set = activeByDir.get(key) ?? new Set<string>();
          if (!set.has(sessionID)) {
            set.add(sessionID);
            turnStarts.set(sessionID, Date.now());
          }
          activeByDir.set(key, set);
          debug("execution started", sessionID);
          continue;
        }

        if (type === "session.tool.input.started") {
          if (data.id && data.name) {
            toolNames.set(String(data.id), { name: String(data.name), sessionID: String(data.sessionID ?? "") });
          }
          continue;
        }

        if (type === "session.tool.called") {
          const sessionID = String(data.sessionID ?? "");
          const call = toolNames.get(String(data.id));
          if (!call || !sessionID) continue;
          if (!(await ownsSession(sessionID))) continue;
          const paths = extractToolPaths(call.name, data.input);
          for (const p of paths) rememberChange(sessionID, p);
          continue;
        }

        if (type === "filesystem.changed") {
          const file = data.file;
          if (typeof file !== "string" || !file) continue;
          const eventDir = typeof ev.location?.directory === "string" ? ev.location.directory : locationDir;
          if (!samePath(eventDir, locationDir)) continue;
          const key = dirKey(locationDir);
          const active = activeByDir.get(key);
          if (!active || active.size === 0) continue;
          for (const sessionID of active) rememberChange(sessionID, file);
          continue;
        }

        if (
          type === "session.execution.succeeded" ||
          type === "session.execution.failed" ||
          type === "session.execution.interrupted"
        ) {
          const sessionID: string | undefined = data.sessionID;
          if (!sessionID) continue;
          const key = dirKey(locationDir);
          const active = activeByDir.get(key);
          const wasActive = active?.has(sessionID) ?? false;
          if (active && wasActive) {
            active.delete(sessionID);
            if (active.size === 0) activeByDir.delete(key);
          }
          if (!wasActive && !(await ownsSession(sessionID))) continue;
          const outcome: Outcome = type.endsWith(".failed")
            ? "failed"
            : type.endsWith(".interrupted")
              ? "interrupted"
              : "succeeded";
          debug("execution end", type, sessionID);
          await flushSession(sessionID, outcome);
        }
      }
    };

    void run().catch((error) => {
      if (!controller.signal.aborted) {
        console.error(`[opencode-pocket] event loop stopped: ${String(error)}`);
      }
    });

    return () => {
      controller.abort();
      void previewTunnels.dispose();
    };
  },
});
