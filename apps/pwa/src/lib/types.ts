export type FileKind =
  | "pdf"
  | "doc"
  | "sheet"
  | "slides"
  | "image"
  | "video"
  | "audio"
  | "archive"
  | "html"
  | "text"
  | "code"
  | "other";

export interface Deliverable {
  id: string;
  path: string;
  directory: string;
  name: string;
  kind: FileKind;
  origin: "agent" | "auto";
  title?: string;
  note?: string;
  sessionID?: string;
  sessionTitle?: string;
  size?: number;
  mtime?: number;
  createdAt: number;
  updatedAt: number;
  sharedAt?: number;
}

export interface ChangeRecord {
  id: string;
  path: string;
  directory: string;
  name: string;
  kind: FileKind;
  sessionID: string;
  origin: "auto" | "agent";
  at: number;
}

export interface PocketInfo {
  version: string;
  appUrl?: string;
  webPush: boolean;
  nativePush: boolean;
  vapidPublicKey?: string;
  subscriptions: number;
}

export interface ServerInfo {
  version: string;
  pid?: number;
  hostname?: string;
  urls?: string[];
  capabilities?: Record<string, unknown>;
}

export interface ProjectInfo {
  id: string;
  canonical: string;
  vcs?: string;
}

export interface SessionInfo {
  id: string;
  title?: string;
  location?: { directory?: string };
  time?: { created?: number; updated?: number; idle?: number; busy?: number };
  model?: { providerID?: string; id?: string; variant?: string };
  agent?: string;
  outcome?: string;
}

export interface FsEntry {
  /** Path relative to the location directory (POSIX separators, no trailing slash). */
  path: string;
  type: "file" | "directory";
}

export interface ChatToolState {
  status?: "pending" | "running" | "completed" | "error" | string;
  input?: Record<string, unknown>;
  content?: Array<{ type?: string; text?: string }> | unknown;
  error?: { message?: string; type?: string } | unknown;
  metadata?: Record<string, unknown>;
}

export type ChatPart =
  | { type: "text"; text: string }
  | { type: "reasoning"; text: string }
  | { type: "tool"; id?: string; name?: string; state?: ChatToolState }
  | { type: string; [key: string]: unknown };

export interface ChatMessage {
  id: string;
  type: "user" | "assistant" | "idle" | "system" | "agent-switched" | string;
  time?: { created?: number };
  /** User messages carry text directly. */
  text?: string;
  agent?: string;
  model?: { providerID?: string; id?: string; variant?: string };
  content?: ChatPart[];
  [key: string]: unknown;
}

export interface PermissionRequest {
  id: string;
  sessionID: string;
  action: string;
  resources: string[];
  save?: string[];
  message?: string;
  metadata?: Record<string, unknown>;
  source?: Record<string, unknown>;
}
