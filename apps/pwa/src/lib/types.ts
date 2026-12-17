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
  model?: { providerID?: string; id?: string };
  agent?: string;
  outcome?: string;
}

export interface FsEntry {
  /** Path relative to the location directory (POSIX separators, no trailing slash). */
  path: string;
  type: "file" | "directory";
}
