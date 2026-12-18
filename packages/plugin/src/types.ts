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
  /** Path relative to `directory`, POSIX separators. */
  path: string;
  /** Absolute location directory the file belongs to. */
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

export interface StoredSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  expirationTime?: number | null;
  createdAt: number;
  userAgent?: string;
}

export interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

export interface StoredPreview {
  /** Local dev-server URL the user can open live (e.g. http://localhost:5173). */
  url: string;
  title?: string;
  at: number;
}

export interface PocketState {
  version: 1;
  deliverables: Record<string, Deliverable>;
  changes: ChangeRecord[];
  subscriptions: StoredSubscription[];
  vapid?: VapidKeys;
  /** Live preview URL per session (set by the pocket_preview tool / RPC). */
  previews?: Record<string, StoredPreview>;
}

export interface PocketOptions {
  /** Public URL of the Pocket PWA used for tap-to-open links (defaults to the hosted app; "" disables links). */
  pwaUrl: string | null;
  /** Send Web Push notifications to subscribed Pocket PWAs. */
  webPush: boolean;
  /** Send extra phone notifications through OpenCode's native push relay (official app). */
  nativePush: boolean;
  /** Expose Live previews over the existing OpenTunnel HTTPS identity when available. */
  tunnelPreview?: boolean;
  /** When to send notifications. */
  notify: "changes" | "always" | "off";
  maxDeliverables: number;
  maxChanges: number;
}

export const DEFAULT_OPTIONS: PocketOptions = {
  pwaUrl: "https://bhairabmahanta.github.io/opencode-pocket/",
  webPush: true,
  nativePush: true,
  tunnelPreview: true,
  notify: "changes",
  maxDeliverables: 300,
  maxChanges: 500,
};
