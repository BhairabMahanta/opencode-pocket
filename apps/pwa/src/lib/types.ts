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
  lanAddresses?: string[];
}

export interface PreviewInfo {
  url?: string;
  title?: string;
}

export interface ModelInfo {
  id: string;
  modelID?: string;
  providerID?: string;
  name?: string;
  type?: string;
  family?: string;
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
  cost?: number;
  tokens?: unknown;
}

export interface CommandInfo {
  name: string;
  description?: string;
}

export interface AgentInfo {
  id: string;
  name?: string;
  description?: string;
  mode?: "primary" | "subagent" | "all" | string;
  hidden?: boolean;
  color?: string;
}

export interface ContextUsage {
  sessionID?: string;
  throughSeq?: number;
  compacted?: boolean;
  compactionCount?: number;
  estimatedTotal?: number;
  window?: {
    measured?: number;
    limit?: number;
    compactionTrigger?: number;
    reserve?: number;
    lastOutput?: number;
    lastReasoning?: number;
    model?: { id?: string; providerID?: string; variant?: string };
  };
  cache?: {
    last?: { input?: number; cacheRead?: number; cacheWrite?: number };
    session?: { input?: number; cacheRead?: number; cacheWrite?: number };
    misses?: number;
  };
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

export interface ChatAttachment {
  /** Base64 data (no data: prefix) for inline attachments stored on user messages. */
  data?: string;
  mime?: string;
  name?: string;
  description?: string;
  source?: unknown;
  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  type: "user" | "assistant" | "idle" | "system" | "agent-switched" | "compaction" | string;
  time?: { created?: number };
  /** User messages carry text directly. */
  text?: string;
  /** Photos/files attached to a user prompt. */
  files?: ChatAttachment[];
  agent?: string;
  model?: { providerID?: string; id?: string; variant?: string };
  content?: ChatPart[];
  /** Compaction messages (`type: "compaction"`). */
  status?: "running" | "completed" | "failed" | string;
  reason?: "auto" | "manual" | string;
  summary?: string;
  error?: unknown;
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
