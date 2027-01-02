import type {
  AgentInfo,
  ChangeRecord,
  ChatMessage,
  CommandInfo,
  ContextUsage,
  Deliverable,
  FsEntry,
  ModelInfo,
  PermissionRequest,
  PocketInfo,
  PreviewInfo,
  ProjectInfo,
  ServerInfo,
  SessionInfo,
} from "./types";
import { cleanRelative, isFolderBrowsePath, isSafeRoot, normalizeBrowseDir } from "./safety";

/** Prompt OpenCode's /btw uses for one-shot side answers (same as the TUI). */
export const BTW_PREFIX =
  "The user is asking a quick side question about the conversation so far. " +
  "Answer directly and concisely in markdown from what you already know. " +
  "Do not call any tools and do not take any actions.";

export interface Connection {
  url: string;
  password: string;
  /** Optional display label. */
  label?: string;
  /** Server machine hostname from /api/info — lets a new pairing URL update the same saved computer in place. */
  hostname?: string;
}

/** A file attached to a prompt — OpenCode accepts data: URLs (up to 20 MB) or server file: URLs. */
export interface PromptFileInput {
  uri: string;
  name?: string;
  description?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function normalizeServerUrl(raw: string): string {
  let value = raw.trim();
  if (!value) return "";
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  const url = new URL(value);
  const pathname = url.pathname.replace(/\/+$/, "");
  return `${url.origin}${pathname}`;
}

function basicAuth(password: string): string {
  const raw = `opencode:${password}`;
  try {
    return `Basic ${btoa(raw)}`;
  } catch {
    return `Basic ${btoa(unescape(encodeURIComponent(raw)))}`;
  }
}

interface RequestOptions {
  method?: string;
  params?: Record<string, string | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export class Api {
  readonly base: string;
  private readonly authHeader: string;
  readonly connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
    this.base = normalizeServerUrl(connection.url);
    this.authHeader = basicAuth(connection.password);
  }

  get host(): string {
    try {
      return new URL(this.base).host;
    } catch {
      return this.base;
    }
  }

  private buildUrl(path: string, params?: Record<string, string | undefined>): string {
    const url = new URL(this.base + path);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "") url.searchParams.set(key, value);
      }
    }
    return url.toString();
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const method = options.method ?? "GET";
    const url = this.buildUrl(path, options.params);
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(options.headers ?? {}),
    };
    const isForm = options.body instanceof FormData;
    if (options.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
    if (method !== "GET" && method !== "HEAD") headers.Authorization = this.authHeader;
    else headers.Authorization = this.authHeader;

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: options.body !== undefined ? (isForm ? (options.body as FormData) : JSON.stringify(options.body)) : undefined,
        signal: options.signal,
      });
    } catch (error: any) {
      if (error?.name === "AbortError") throw error;
      throw new ApiError(0, `Can't reach the server at ${this.base}`);
    }

    const text = await response.text();
    let data: any = undefined;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (!response.ok) {
      const message =
        (data && typeof data === "object" && (data.message || data.error)) ||
        (typeof data === "string" && data.slice(0, 200)) ||
        `${response.status} ${response.statusText}`;
      throw new ApiError(response.status, String(message));
    }
    return data as T;
  }

  info(): Promise<ServerInfo> {
    return this.request<ServerInfo>("/api/info");
  }

  async projects(): Promise<ProjectInfo[]> {
    const data = await this.request<ProjectInfo[] | { data: ProjectInfo[] }>("/api/project");
    const list = Array.isArray(data) ? data : data?.data ?? [];
    // Pocket refuses drive roots, system folders, the home folder and OpenCode's own config.
    return list.filter((project) => isSafeRoot(project.canonical));
  }

  async sessions(limit = 30, search?: string): Promise<SessionInfo[]> {
    const data = await this.request<{ data?: SessionInfo[] }>("/api/session", {
      params: { limit: String(limit), search: search?.trim() || undefined },
    });
    return data?.data ?? [];
  }

  async session(id: string): Promise<SessionInfo> {
    const data = await this.request<SessionInfo | { data: SessionInfo }>(`/api/session/${encodeURIComponent(id)}`);
    return (data as any)?.data ?? (data as SessionInfo);
  }

  /**
   * Match a folder to OpenCode's canonical project path (fixes casing on Windows).
   * Sessions created with different path casing get a separate project and stay
   * hidden from the laptop TUI, so always prefer the project's canonical path.
   */
  private async canonicalDirectory(directory: string): Promise<string> {
    const trimmed = directory.trim();
    const key = trimmed.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
    try {
      const list = await this.projects();
      const match = list.find((project) => project.canonical.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase() === key);
      if (match?.canonical) return match.canonical;
    } catch {
      // fall back to the folder the picker gave us
    }
    return trimmed;
  }

  async createSession(
    directory: string,
    title?: string,
    options: { model?: { id: string; providerID: string; variant?: string }; agent?: string } = {},
  ): Promise<SessionInfo> {
    if (!isSafeRoot(directory)) {
      throw new ApiError(403, "Pocket can only start chats in a normal project folder, not a drive or system folder.");
    }
    const canonical = await this.canonicalDirectory(directory);
    if (!isSafeRoot(canonical)) {
      throw new ApiError(403, "Pocket can only start chats in a normal project folder, not a drive or system folder.");
    }
    const data = await this.request<{ data: SessionInfo }>("/api/session", {
      method: "POST",
      body: {
        title: title?.trim() || undefined,
        model: options.model,
        agent: options.agent,
        location: { directory: canonical },
      },
    });
    return (data as any)?.data ?? (data as unknown as SessionInfo);
  }

  async messages(
    sessionID: string,
    options: { limit?: number; order?: "asc" | "desc"; cursor?: string; type?: string; signal?: AbortSignal } = {},
  ): Promise<{ data: ChatMessage[]; cursor?: { previous?: string | null; next?: string | null } }> {
    const params: Record<string, string | undefined> = {
      limit: String(options.limit ?? 100),
      type: options.type || undefined,
      cursor: options.cursor || undefined,
    };
    // OpenCode rejects `order` combined with a cursor; the cursor already encodes it.
    if (!options.cursor) params.order = options.order ?? "desc";
    const data = await this.request<{ data?: ChatMessage[]; cursor?: { previous?: string | null; next?: string | null } }>(
      `/api/session/${encodeURIComponent(sessionID)}/message`,
      { params, signal: options.signal },
    );
    return { data: data?.data ?? [], cursor: data?.cursor };
  }

  /** Delete a session on the computer (also deletes its child/forked sessions). */
  async deleteSession(sessionID: string): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}`, { method: "DELETE" });
  }

  /** Fork a session into a new child session. Omit `before` to copy the full history. */
  async forkSession(sessionID: string, before?: string): Promise<SessionInfo> {
    const data = await this.request<SessionInfo | { data?: SessionInfo }>(
      `/api/session/${encodeURIComponent(sessionID)}/fork`,
      { method: "POST", body: before ? { before } : {} },
    );
    return (data as any)?.data ?? (data as SessionInfo);
  }

  /** Move a session to another safe project folder on the computer. */
  async moveSession(sessionID: string, directory: string): Promise<void> {
    if (!isSafeRoot(directory)) {
      throw new ApiError(403, "Pocket can only move chats into a normal project folder.");
    }
    const canonical = await this.canonicalDirectory(directory);
    if (!isSafeRoot(canonical)) {
      throw new ApiError(403, "Pocket can only move chats into a normal project folder.");
    }
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/move`, {
      method: "POST",
      body: { directory: canonical },
    });
  }

  async prompt(
    sessionID: string,
    text: string,
    options: { delivery?: "steer" | "queue"; files?: PromptFileInput[] } = {},
  ): Promise<void> {
    const files = options.files?.length
      ? options.files.map((file) => ({
          uri: file.uri,
          name: file.name,
          description: file.description,
        }))
      : undefined;
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/prompt`, {
      method: "POST",
      body: { text, files, delivery: options.delivery ?? undefined },
    });
  }

  /** Slash commands available in a project directory (built-ins + project-defined). */
  async commands(directory: string): Promise<CommandInfo[]> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const data = await this.request<{ data?: CommandInfo[] }>("/api/command", {
      params: { "location[directory]": directory },
    });
    return Array.isArray(data?.data) ? data.data.filter((item) => typeof item?.name === "string") : [];
  }

  /** Agents (modes) available for a project directory. */
  async agents(directory: string): Promise<AgentInfo[]> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const data = await this.request<{ data?: AgentInfo[] }>("/api/agent", {
      params: { "location[directory]": directory },
    });
    return Array.isArray(data?.data) ? data.data.filter((item) => typeof item?.id === "string") : [];
  }

  /** Run a slash command in a session. `text` carries the command's arguments. */
  async runCommand(sessionID: string, name: string, text: string): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/command`, {
      method: "POST",
      body: { name, text },
    });
  }

  /** Switch the agent (mode) used by a session, e.g. build ↔ plan. */
  async switchAgent(sessionID: string, agent: string): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/agent`, {
      method: "POST",
      body: { agent },
    });
  }

  /** Switch the model used by a session. */
  async switchModel(sessionID: string, model: { id: string; providerID: string; variant?: string }): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/model`, {
      method: "POST",
      body: { model },
    });
  }

  /** Context-window usage for a session. Returns null when the server doesn't expose it. */
  async contextUsage(sessionID: string): Promise<ContextUsage | null> {
    try {
      const data = await this.request<{ data?: ContextUsage }>(
        `/api/experimental/session/${encodeURIComponent(sessionID)}/context/usage`,
      );
      return data?.data ?? null;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw error;
      return null;
    }
  }

  /** One-shot side answer from the session's context — `/btw`. Not added to the conversation. */
  async aside(sessionID: string, question: string): Promise<string> {
    const data = await this.request<{ data?: { text?: string } }>(
      `/api/session/${encodeURIComponent(sessionID)}/generate`,
      { method: "POST", body: { prompt: `${BTW_PREFIX} ${question}` } },
    );
    return data?.data?.text ?? "";
  }

  /** Compact the session's context now — `/compact`. */
  async compactSession(sessionID: string): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/compact`, { method: "POST", body: {} });
  }

  /** Rename a session — `/rename`. */
  async renameSession(sessionID: string, title: string): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}`, { method: "PATCH", body: { title } });
  }

  /** Chat models available for a project directory — `/model`. */
  async models(directory: string): Promise<ModelInfo[]> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const data = await this.request<{ data?: ModelInfo[] }>("/api/model", {
      params: { "location[directory]": directory },
    });
    const list = Array.isArray(data?.data) ? data.data : [];
    return list.filter((item) => typeof item?.id === "string" && item.providerID && (!item.type || item.type === "chat"));
  }

  /** The model OpenCode uses when a session has no explicit model selection. */
  async defaultModel(directory?: string): Promise<ModelInfo | null> {
    try {
      const data = await this.request<{ data?: ModelInfo }>("/api/model/default", {
        params: directory && isSafeRoot(directory) ? { "location[directory]": directory } : undefined,
      });
      return data?.data ?? null;
    } catch {
      return null;
    }
  }

  /** Live preview URL registered by the pocket_preview tool / RPC for a session. */
  async preview(sessionID: string): Promise<PreviewInfo> {
    const result = await this.rpc<PreviewInfo>("preview", { sessionID });
    return result && result.url ? result : {};
  }

  async setPreview(sessionID: string, url: string, title?: string): Promise<PreviewInfo> {
    return this.rpc<PreviewInfo>("setPreview", { sessionID, url, title });
  }

  async clearPreview(sessionID: string): Promise<void> {
    await this.rpc("clearPreview", { sessionID });
  }

  /** Upload a file (base64, no data: prefix) into a folder of a project on the computer. */
  async uploadFile(
    directory: string,
    path: string,
    dataBase64: string,
    overwrite = true,
  ): Promise<{ ok: boolean; path?: string; size?: number; error?: string }> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const cleaned = cleanRelative(path);
    if (!cleaned) throw new ApiError(400, "That path is not allowed.");
    const result = await this.rpc<{ ok: boolean; path?: string; size?: number; error?: string }>("upload", {
      directory,
      path: cleaned,
      data: dataBase64,
      overwrite,
    });
    return result ?? { ok: false, error: "write-failed" };
  }

  /** Create a folder inside a project on the computer. */
  async createFolder(directory: string, path: string): Promise<{ ok: boolean; path?: string; error?: string }> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const cleaned = cleanRelative(path);
    if (!cleaned) throw new ApiError(400, "That path is not allowed.");
    const result = await this.rpc<{ ok: boolean; path?: string; error?: string }>("mkdir", { directory, path: cleaned });
    return result ?? { ok: false, error: "write-failed" };
  }

  async interrupt(sessionID: string): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/interrupt`, { method: "POST" });
  }

  /** Hard stop from the phone: interrupt the turn, cancel its background jobs and drop queued inbox items. */
  async forceStopSession(sessionID: string): Promise<void> {
    await this.interrupt(sessionID).catch(() => {});
    const [jobs, inbox] = await Promise.all([this.runningJobs(sessionID), this.sessionInbox(sessionID)]);
    await Promise.allSettled([
      ...jobs.map((job) => this.cancelBackgroundJob(job.id)),
      ...inbox.map((item) => this.cancelInboxItem(sessionID, item.id)),
    ]);
    // Interrupt again after cancelling jobs so the session settles to idle if a tool was what held it.
    await this.interrupt(sessionID).catch(() => {});
  }

  private async runningJobs(sessionID: string): Promise<Array<{ id: string; status?: string }>> {
    try {
      const data = await this.request<{ data?: Array<{ id?: string; status?: string }> }>("/api/experimental/job", {
        params: { sessionID, status: "running" },
      });
      return (Array.isArray(data?.data) ? data.data : []).filter(
        (job): job is { id: string; status?: string } => typeof job?.id === "string" && (!job.status || job.status === "running"),
      );
    } catch {
      return [];
    }
  }

  private async cancelBackgroundJob(id: string): Promise<void> {
    await this.request(`/api/experimental/job/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      params: { quiet: "true" },
    });
  }

  private async sessionInbox(sessionID: string): Promise<Array<{ id: string }>> {
    try {
      const data = await this.request<{ data?: Array<{ id?: string }> }>(
        `/api/session/${encodeURIComponent(sessionID)}/inbox`,
      );
      return (Array.isArray(data?.data) ? data.data : []).filter(
        (item): item is { id: string } => typeof item?.id === "string",
      );
    } catch {
      return [];
    }
  }

  private async cancelInboxItem(sessionID: string, inboxID: string): Promise<void> {
    await this.request(`/api/session/${encodeURIComponent(sessionID)}/inbox/${encodeURIComponent(inboxID)}`, {
      method: "DELETE",
    });
  }

  async sessionPermissions(sessionID: string): Promise<PermissionRequest[]> {
    const data = await this.request<{ data?: PermissionRequest[] }>(
      `/api/session/${encodeURIComponent(sessionID)}/permission`,
    );
    return data?.data ?? [];
  }

  async replyPermission(sessionID: string, requestID: string, decision: "once" | "always" | "reject"): Promise<void> {
    await this.request(
      `/api/session/${encodeURIComponent(sessionID)}/permission/${encodeURIComponent(requestID)}/reply`,
      { method: "POST", body: { decision } },
    );
  }

  async fsList(directory: string, path?: string): Promise<FsEntry[]> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const rel = cleanRelative(path ?? "");
    if (rel === null) throw new ApiError(400, "That path is not allowed.");
    const data = await this.request<{ data?: any[] }>("/api/fs/list", {
      params: { "location[directory]": directory, path: rel || undefined },
    });
    return (data?.data ?? []).map(normalizeEntry);
  }

  /**
   * List direct subfolder names of a folder for the folder picker. This can
   * start at a drive root or home folder so a project that OpenCode has not
   * seen yet can be found; the picker only lets a safe project folder be
   * chosen and never reads files from navigation-only folders.
   */
  async listFolders(parentDir: string, options: { signal?: AbortSignal } = {}): Promise<string[]> {
    const dir = normalizeBrowseDir(parentDir);
    if (!dir || !isFolderBrowsePath(dir)) throw new ApiError(403, "That folder can't be browsed.");
    const data = await this.request<{ data?: any[] }>("/api/fs/list", {
      params: { "location[directory]": dir },
      signal: options.signal,
    });
    return (data?.data ?? [])
      .map(normalizeEntry)
      .filter((entry) => entry.type === "directory" && !!entry.path && !entry.path.includes("/"))
      .map((entry) => entry.path);
  }

  async fsFind(directory: string, query: string, limit = 80): Promise<FsEntry[]> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const data = await this.request<{ data?: any[] }>("/api/fs/find", {
      params: { "location[directory]": directory, query, limit: String(limit) },
    });
    return (data?.data ?? []).map(normalizeEntry);
  }

  async fileResponse(directory: string, relPath: string, options: { signal?: AbortSignal; range?: string } = {}): Promise<Response> {
    if (!isSafeRoot(directory)) throw new ApiError(403, "That folder is outside Pocket's allowed projects.");
    const cleaned = cleanRelative(relPath);
    if (!cleaned) throw new ApiError(400, "That path is not allowed.");
    const encoded = cleaned
      .split("/")
      .filter((s) => s.length > 0)
      .map((s) => encodeURIComponent(s))
      .join("/");
    const url = this.buildUrl(`/api/fs/read/${encoded}`, { "location[directory]": directory });
    const headers: Record<string, string> = { Authorization: this.authHeader };
    if (options.range) headers.Range = options.range;
    const response = await fetch(url, { headers, signal: options.signal });
    if (!response.ok) {
      throw new ApiError(response.status, response.status === 404 ? "File not found on the server" : `Could not read file (${response.status})`);
    }
    return response;
  }

  async readFileBlob(directory: string, relPath: string, signal?: AbortSignal): Promise<Blob> {
    const response = await this.fileResponse(directory, relPath, { signal });
    return response.blob();
  }

  async readFileText(directory: string, relPath: string, options: { signal?: AbortSignal; maxBytes?: number } = {}): Promise<string> {
    const maxBytes = options.maxBytes ?? 512 * 1024;
    const response = await this.fileResponse(directory, relPath, {
      signal: options.signal,
      range: `bytes=0-${maxBytes - 1}`,
    });
    return response.text();
  }

  async rpc<T>(method: string, input: unknown = {}, signal?: AbortSignal): Promise<T> {
    const url = this.buildUrl(`/api/rpc/pocket/${method}`);
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: this.authHeader,
        },
        body: JSON.stringify({ input }),
        signal,
      });
    } catch (error: any) {
      if (error?.name === "AbortError") throw error;
      throw new ApiError(0, `Can't reach the server at ${this.base}`);
    }
    const text = await response.text();
    let data: any = undefined;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = undefined;
      }
    }
    if (!response.ok) {
      const message = data?.message || data?.error || `Pocket plugin call failed (${response.status})`;
      throw new ApiError(response.status, message);
    }
    if (data && typeof data === "object" && "output" in data) return data.output as T;
    return data as T;
  }

  async eventStream(
    types: string[],
    signal: AbortSignal,
    handlers: { onEvent: (event: any) => void; onOpen?: () => void },
  ): Promise<void> {
    const url = new URL(this.buildUrl("/api/event"));
    // The server expects repeated `types` params (form-exploded array); a comma-joined value is rejected.
    for (const type of types) url.searchParams.append("types", type);
    let response: Response;
    try {
      response = await fetch(url.toString(), {
        headers: { Accept: "text/event-stream", Authorization: this.authHeader },
        signal,
      });
    } catch (error: any) {
      if (error?.name === "AbortError") return;
      throw new ApiError(0, "Event stream unreachable");
    }
    if (!response.ok || !response.body) {
      throw new ApiError(response.status, `Event stream failed (${response.status})`);
    }
    handlers.onOpen?.();
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
        let boundary = buffer.indexOf("\n\n");
        while (boundary >= 0) {
          const chunk = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          for (const line of chunk.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload) continue;
            try {
              handlers.onEvent(JSON.parse(payload));
            } catch {
              // ignore malformed frames
            }
          }
          boundary = buffer.indexOf("\n\n");
        }
      }
    } catch (error: any) {
      if (error?.name !== "AbortError") throw error;
    }
  }
}

function normalizeEntry(raw: any): FsEntry {
  const rawPath = String(raw?.path ?? raw?.name ?? "");
  const posix = rawPath.replace(/\\/g, "/").replace(/^\.\//, "");
  const isDir = raw?.type === "directory" || rawPath.endsWith("/") || rawPath.endsWith("\\");
  return { path: posix.replace(/\/+$/, ""), type: isDir ? "directory" : "file" };
}

/** Fetch only the Pocket RPC pieces for a connection, without needing the rest of the API surface. */
export async function fetchPocketInfo(api: Api): Promise<PocketInfo> {
  return api.rpc<PocketInfo>("info", {});
}

export async function fetchDeliverables(api: Api): Promise<Deliverable[]> {
  const result = await api.rpc<{ items: Deliverable[] }>("deliverables", {});
  return result?.items ?? [];
}

export async function fetchChanges(api: Api, sessionID?: string): Promise<ChangeRecord[]> {
  const result = await api.rpc<{ items: ChangeRecord[] }>("changes", sessionID ? { sessionID } : {});
  return result?.items ?? [];
}
