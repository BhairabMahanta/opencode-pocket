import type { ChangeRecord, Deliverable, FsEntry, PocketInfo, ProjectInfo, ServerInfo, SessionInfo } from "./types";

export interface Connection {
  url: string;
  password: string;
  /** Optional display label. */
  label?: string;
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
    return Array.isArray(data) ? data : data?.data ?? [];
  }

  async sessions(limit = 30): Promise<SessionInfo[]> {
    const data = await this.request<{ data?: SessionInfo[] }>("/api/session", { params: { limit: String(limit) } });
    return data?.data ?? [];
  }

  async session(id: string): Promise<SessionInfo> {
    const data = await this.request<SessionInfo | { data: SessionInfo }>(`/api/session/${encodeURIComponent(id)}`);
    return (data as any)?.data ?? (data as SessionInfo);
  }

  async fsList(directory: string, path?: string): Promise<FsEntry[]> {
    const data = await this.request<{ data?: any[] }>("/api/fs/list", {
      params: { "location[directory]": directory, path: path || undefined },
    });
    return (data?.data ?? []).map(normalizeEntry);
  }

  async fsFind(directory: string, query: string, limit = 80): Promise<FsEntry[]> {
    const data = await this.request<{ data?: any[] }>("/api/fs/find", {
      params: { "location[directory]": directory, query, limit: String(limit) },
    });
    return (data?.data ?? []).map(normalizeEntry);
  }

  async fileResponse(directory: string, relPath: string, options: { signal?: AbortSignal; range?: string } = {}): Promise<Response> {
    const encoded = relPath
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
    const url = this.buildUrl("/api/event", types.length ? { types: types.join(",") } : undefined);
    let response: Response;
    try {
      response = await fetch(url, {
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
