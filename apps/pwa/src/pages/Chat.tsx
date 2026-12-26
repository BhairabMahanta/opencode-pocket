import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import DOMPurify from "dompurify";
import { marked } from "marked";
import { useApp } from "../state";
import { Shell } from "../components/Shell";
import { EmptyState } from "../components/FileCard";
import { Icon } from "../components/Icon";
import { Sheet, SheetAction } from "../components/Sheet";
import { FolderBrowser } from "../components/FolderBrowser";
import { baseName, dirKey, formatBytes, formatDateTime, timeAgo, toPosix } from "../lib/kinds";
import {
  canEmbedPreview,
  extractPreviewCandidates,
  normalizePreviewUrl,
  resolvePreviewTarget,
  withPreviewNonce,
} from "../lib/preview";
import { goBack, navigate } from "../lib/router";
import { browseRootsFrom, isSafeRoot, safeProjectDirs } from "../lib/safety";
import { copyText } from "../lib/share";
import { MAX_PROMPT_FILES, preparePromptAttachment, type ComposerAttachment } from "../lib/images";
import type {
  AgentInfo,
  ChatAttachment,
  ChatMessage,
  ChatPart,
  CommandInfo,
  ContextUsage,
  ModelInfo,
  PermissionRequest,
  PreviewInfo,
  SessionInfo,
} from "../lib/types";

function projectLabel(directory?: string): string {
  if (!directory) return "";
  return baseName(toPosix(directory).replace(/\/+$/, ""));
}

function isBusySession(session: SessionInfo | null | undefined): boolean {
  const time = session?.time;
  if (!time) return false;
  if (time.busy === undefined) return false;
  return time.idle === undefined || time.busy > time.idle;
}

/** Server timestamp for when the current busy turn started, so the timer survives reopening the chat/app. */
function busyStartFromSession(session: SessionInfo | null | undefined): number {
  if (!isBusySession(session)) return 0;
  const busy = session?.time?.busy;
  return typeof busy === "number" && busy > 0 ? busy : 0;
}

function formatTokens(value: number | undefined | null): string {
  if (value === undefined || value === null || !Number.isFinite(value) || value <= 0) return "0";
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${Math.abs(m - Math.round(m)) < 0.005 ? Math.round(m) : m.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}M`;
  }
  if (value >= 1000) {
    const k = value / 1000;
    return `${k >= 100 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(Math.round(value));
}

function agentDisplayName(agent: AgentInfo | undefined, id: string | undefined): string {
  if (agent?.name?.trim()) return agent.name.trim();
  if (!id) return "Mode";
  return id.charAt(0).toUpperCase() + id.slice(1);
}

/** `/name args` on one line — the shape OpenCode slash commands use. */
const SLASH_COMMAND_RE = /^\/([a-zA-Z0-9_:.-]+)(?:\s+([\s\S]*))?$/;

/** Built-in OpenCode TUI commands Pocket implements client-side (plus a couple of Pocket conveniences). */
const POCKET_COMMANDS: CommandInfo[] = [
  { name: "btw", description: "Quick side question — answered from this chat's context, not added to the conversation" },
  { name: "compact", description: "Compact this session's context now" },
  { name: "new", description: "Start a new chat in this project" },
  { name: "rename", description: "Rename this chat: /rename New title" },
  { name: "model", description: "Switch the model for this chat" },
  { name: "copy", description: "Copy the last assistant reply" },
  { name: "context", description: "Show context window usage" },
  { name: "help", description: "List all commands" },
];

const PREVIEW_STORE_KEY = "opencode-pocket.preview.v1";

function loadManualPreview(sessionID: string): string {
  try {
    const raw = localStorage.getItem(PREVIEW_STORE_KEY);
    if (!raw) return "";
    const map = JSON.parse(raw) as Record<string, string>;
    return typeof map[sessionID] === "string" ? map[sessionID] : "";
  } catch {
    return "";
  }
}

function saveManualPreview(sessionID: string, url: string): void {
  try {
    const raw = localStorage.getItem(PREVIEW_STORE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    if (url) map[sessionID] = url;
    else delete map[sessionID];
    localStorage.setItem(PREVIEW_STORE_KEY, JSON.stringify(map));
  } catch {
    // storage unavailable — ignore
  }
}

const CHAT_EVENTS = [
  "session.text.started",
  "session.text.delta",
  "session.text.ended",
  "session.tool.input.started",
  "session.tool.called",
  "session.tool.success",
  "session.tool.failed",
  "session.execution.started",
  "session.execution.succeeded",
  "session.execution.failed",
  "session.execution.interrupted",
  "session.inbox.enqueued",
  "session.inbox.delivered",
  "permission.asked",
  "permission.replied",
  "session.renamed",
  "session.agent.selected",
  "session.model.selected",
  "session.usage.updated",
  "session.compaction.started",
  "session.compaction.ended",
  "session.compaction.failed",
  "rpc.pocket.updated",
  "session.idle",
];

const MESSAGE_PAGE_SIZE = 40;
const REFRESH_PAGE_SIZE = 20;
const COMPACTION_PAGE_SIZE = 20;
const SHOW_ALL_HISTORY_PREFIX = "pocket:showAll:";

/** One-shot flag set when a forked chat should open with older history expanded. */
function peekShowAllHistory(sessionID: string): boolean {
  try {
    return sessionStorage.getItem(`${SHOW_ALL_HISTORY_PREFIX}${sessionID}`) === "1";
  } catch {
    return false;
  }
}

function clearShowAllHistory(sessionID: string): void {
  try {
    sessionStorage.removeItem(`${SHOW_ALL_HISTORY_PREFIX}${sessionID}`);
  } catch {
    // ignore storage limits
  }
}

function messageTime(message: ChatMessage): number {
  return typeof message.time?.created === "number" ? message.time.created : 0;
}

function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${String(seconds % 60).padStart(2, "0")}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
}

function sortChronological(messages: ChatMessage[]): ChatMessage[] {
  return [...messages].sort((a, b) => messageTime(a) - messageTime(b));
}

/** Merge a fresh newest-page fetch into the already loaded timeline without dropping older pages. */
function mergeLatestMessages(prev: ChatMessage[], latest: ChatMessage[]): ChatMessage[] {
  if (latest.length === 0) return prev;
  const map = new Map(prev.map((message) => [message.id, message]));
  for (const message of latest) map.set(message.id, message);
  return sortChronological([...map.values()]);
}

/** Prepend a page of older messages, deduping anything already loaded. */
function mergeOlderMessages(prev: ChatMessage[], older: ChatMessage[]): ChatMessage[] {
  if (older.length === 0) return prev;
  const existing = new Set(prev.map((message) => message.id));
  const additions = older.filter((message) => !existing.has(message.id));
  if (additions.length === 0) return prev;
  return sortChronological([...additions, ...prev]);
}

function compactionStatus(message: ChatMessage): string {
  return typeof message.status === "string" && message.status ? message.status : "completed";
}

function latestCompletedCompaction(compactions: ChatMessage[]): ChatMessage | null {
  // `compactions` is chronological; walk backwards to the newest completed one.
  for (let index = compactions.length - 1; index >= 0; index--) {
    const item = compactions[index]!;
    if (compactionStatus(item) === "completed") return item;
  }
  return null;
}

/**
 * Timeline shown in the chat:
 * - No compaction: every loaded message (older pages load on demand).
 * - Compaction exists & history collapsed: latest completed compaction + messages after it only.
 * - History expanded: loaded history, with the latest compaction card kept pinned as a boundary.
 */
function buildVisibleTimeline(
  messages: ChatMessage[],
  compactions: ChatMessage[],
  boundary: ChatMessage | null,
  historyExpanded: boolean,
): ChatMessage[] {
  const byId = new Map(messages.map((message) => [message.id, message]));
  if (!boundary) return sortChronological([...byId.values()]);

  if (historyExpanded) {
    if (!byId.has(boundary.id)) byId.set(boundary.id, boundary);
    const oldest = messages.length > 0 ? messageTime(sortChronological(messages)[0]!) : 0;
    for (const compaction of compactions) {
      if (!byId.has(compaction.id) && messageTime(compaction) >= oldest) byId.set(compaction.id, compaction);
    }
    return sortChronological([...byId.values()]);
  }

  if (!byId.has(boundary.id)) byId.set(boundary.id, boundary);
  const cutoff = messageTime(boundary);
  const result: ChatMessage[] = [];
  for (const message of byId.values()) {
    if (message.id === boundary.id) result.push(message);
    else if (messageTime(message) > cutoff) result.push(message);
  }
  for (const compaction of compactions) {
    if (compaction.id !== boundary.id && !byId.has(compaction.id) && messageTime(compaction) >= cutoff) {
      result.push(compaction);
    }
  }
  return sortChronological(result);
}

/* -------------------------------------------------------------------------- */
/* Chat list                                                                  */
/* -------------------------------------------------------------------------- */

interface ChatFolderGroup {
  key: string;
  directory: string;
  label: string;
  sessions: SessionInfo[];
  updated: number;
}

interface FolderOption {
  key: string;
  directory: string;
  label: string;
  count: number;
  updated: number;
}

export function ChatListPage() {
  const { api, offline, projects, deliverables, toast } = useApp();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [folderFilter, setFolderFilter] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => new Set());
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [menuSession, setMenuSession] = useState<SessionInfo | null>(null);
  const initializedExpanded = useRef(false);

  const enterSelectMode = useCallback((preselect?: string) => {
    setSelectMode(true);
    setSelectedIds(preselect ? new Set([preselect]) : new Set());
  }, []);

  const exitSelectMode = useCallback(() => {
    setSelectMode(false);
    setSelectedIds(new Set());
  }, []);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      if (offline) {
        setLoading(false);
        return;
      }
      if (!options?.silent) setLoading(true);
      try {
        // 200 recent sessions covers every project folder without paging.
        const list = (await api.sessions(200)).filter(
          (session) => !!session.location?.directory && isSafeRoot(session.location.directory),
        );
        setSessions(list);
        setSelectedIds((prev) => {
          if (prev.size === 0) return prev;
          const known = new Set(list.map((session) => session.id));
          const next = new Set([...prev].filter((id) => known.has(id)));
          return next.size === prev.size ? prev : next;
        });
        setError(null);
      } catch (err: any) {
        if (!options?.silent) setError(err?.message ?? "Could not load sessions");
      } finally {
        setLoading(false);
      }
    },
    [api, offline],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (offline) return;
    const tick = window.setInterval(() => void load({ silent: true }), 8000);
    const onFocus = () => void load({ silent: true });
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("focus", onFocus);
    };
  }, [load, offline]);

  const folderOptions = useMemo<FolderOption[]>(() => {
    const map = new Map<string, FolderOption>();
    for (const session of sessions) {
      const dir = session.location?.directory;
      if (!dir) continue;
      const key = dirKey(dir);
      const updated = session.time?.updated ?? session.time?.created ?? 0;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.updated = Math.max(existing.updated, updated);
      } else {
        map.set(key, {
          key,
          directory: dir,
          label: projectLabel(dir) || dir,
          count: 1,
          updated,
        });
      }
    }
    return [...map.values()].sort((a, b) => b.updated - a.updated);
  }, [sessions]);

  // If the selected folder no longer has any sessions, fall back to All folders.
  useEffect(() => {
    if (folderFilter && !folderOptions.some((folder) => folder.key === folderFilter)) setFolderFilter(null);
  }, [folderFilter, folderOptions]);

  // Open the most recent project's group by default; keep the rest folded.
  useEffect(() => {
    if (initializedExpanded.current || folderOptions.length === 0) return;
    initializedExpanded.current = true;
    setExpandedFolders(new Set([folderOptions[0]!.key]));
  }, [folderOptions]);

  const searched = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((session) => {
      const hay = `${session.title ?? ""} ${session.location?.directory ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sessions, query]);

  const visibleSessions = useMemo(() => {
    if (!folderFilter) return searched;
    return searched.filter((session) => {
      const dir = session.location?.directory;
      return dir ? dirKey(dir) === folderFilter : false;
    });
  }, [searched, folderFilter]);

  const groups = useMemo<ChatFolderGroup[]>(() => {
    const map = new Map<string, ChatFolderGroup>();
    for (const session of visibleSessions) {
      const dir = session.location?.directory;
      if (!dir) continue;
      const key = dirKey(dir);
      const updated = session.time?.updated ?? session.time?.created ?? 0;
      let group = map.get(key);
      if (!group) {
        group = { key, directory: dir, label: projectLabel(dir) || dir, sessions: [], updated: 0 };
        map.set(key, group);
      }
      group.sessions.push(session);
      group.updated = Math.max(group.updated, updated);
    }
    return [...map.values()]
      .sort((a, b) => b.updated - a.updated)
      .map((group) => ({
        ...group,
        sessions: group.sessions
          .slice()
          .sort((a, b) => (b.time?.updated ?? b.time?.created ?? 0) - (a.time?.updated ?? a.time?.created ?? 0)),
      }));
  }, [visibleSessions]);

  // Folders for New chat: folders with recent chats first, then OpenCode projects
  // and folders that have delivered files.
  const directories = useMemo(() => {
    const ordered: (string | undefined)[] = [];
    // Canonical project paths first so case-mismatched old session paths don't win dedupe.
    for (const project of projects) ordered.push(project.canonical);
    for (const item of deliverables) ordered.push(item.directory);
    for (const session of sessions) ordered.push(session.location?.directory);
    return safeProjectDirs(ordered);
  }, [sessions, projects, deliverables]);

  const toggleFolder = useCallback((key: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const activeFolder = folderFilter ? folderOptions.find((folder) => folder.key === folderFilter) ?? null : null;
  const forceExpanded = query.trim() !== "" || folderFilter !== null;
  const allVisibleSelected = visibleSessions.length > 0 && visibleSessions.every((session) => selectedIds.has(session.id));

  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      const visibleIds = visibleSessions.map((session) => session.id);
      if (visibleIds.length > 0 && visibleIds.every((id) => prev.has(id))) return new Set();
      return new Set(visibleIds);
    });
  }, [visibleSessions]);

  const deleteSessions = useCallback(
    async (ids: string[]) => {
      if (offline || deleting) return;
      const unique = [...new Set(ids)];
      if (unique.length === 0) return;
      const first = sessions.find((session) => session.id === unique[0]);
      const firstTitle = first?.title?.trim() || "Untitled chat";
      const message =
        unique.length === 1
          ? `Delete “${firstTitle}” from your computer?\n\nThis cannot be undone. Files on disk are untouched. Any chats forked from this chat are also deleted.`
          : `Delete ${unique.length} chats from your computer?\n\nThis cannot be undone. Files on disk are untouched. Any chats forked from these chats are also deleted.`;
      if (!window.confirm(message)) return;
      setDeleting(true);
      try {
        const results = await Promise.allSettled(
          unique.map(async (sessionID) => {
            await api.deleteSession(sessionID);
          }),
        );
        const deleted = new Set<string>();
        let failed = 0;
        results.forEach((result, index) => {
          const sessionID = unique[index]!;
          if (result.status === "fulfilled") {
            deleted.add(sessionID);
          } else {
            const reason: any = result.reason;
            if (reason?.status === 404) deleted.add(sessionID);
            else failed += 1;
          }
        });
        for (const sessionID of deleted) saveManualPreview(sessionID, "");
        if (deleted.size > 0) {
          setSessions((prev) => prev.filter((session) => !deleted.has(session.id)));
          setSelectedIds((prev) => {
            const next = new Set(prev);
            for (const sessionID of deleted) next.delete(sessionID);
            return next;
          });
        }
        if (failed === 0) {
          toast(deleted.size === 1 ? "Chat deleted" : `${deleted.size} chats deleted`);
          exitSelectMode();
        } else if (deleted.size > 0) {
          toast(`Deleted ${deleted.size} chat${deleted.size === 1 ? "" : "s"} · ${failed} failed`);
        } else {
          toast(unique.length === 1 ? "Could not delete this chat" : "Could not delete those chats");
        }
        void load({ silent: true });
      } finally {
        setDeleting(false);
      }
    },
    [api, deleting, exitSelectMode, load, offline, sessions, toast],
  );

  return (
    <Shell active="chat">
      <div className="masthead">
        <div className="masthead-row">
          <h1 className="masthead-title">Chat</h1>
          {!offline && !loading && sessions.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-small chat-select-btn"
              onClick={() => (selectMode ? exitSelectMode() : enterSelectMode())}
            >
              {selectMode ? "Done" : "Select"}
            </button>
          )}
        </div>
        <p className="masthead-sub">
          Prompt your agent <em>from right here.</em>
        </p>
      </div>

      {offline ? (
        <EmptyState
          icon="wifiOff"
          title="Chat needs your computer"
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate({ name: "home" })}>
              <Icon name="inbox" size={18} />
              Open saved files
            </button>
          }
        >
          You're offline right now. Files saved on this phone still open under Files — reconnect to your computer to chat.
        </EmptyState>
      ) : (
        <>
          <button type="button" className="btn btn-primary btn-block new-chat-btn" onClick={() => setNewChatOpen(true)}>
            <Icon name="chat" size={18} />
            New chat
          </button>

          <div className="search-box chat-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Search conversations…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search conversations"
            />
            {query && (
              <button type="button" className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">
                <Icon name="close" size={16} />
              </button>
            )}
          </div>

          {folderOptions.length > 0 && (
            <div className="chip-row chat-folder-chips" role="tablist" aria-label="Filter chats by folder">
              <button
                type="button"
                role="tab"
                aria-selected={folderFilter === null}
                className={`chip${folderFilter === null ? " chip-active" : ""}`}
                onClick={() => setFolderFilter(null)}
              >
                <span className="chip-label">All folders</span>
                <span className="chip-count">{sessions.length}</span>
              </button>
              {folderOptions.map((folder) => (
                <button
                  key={folder.key}
                  type="button"
                  role="tab"
                  aria-selected={folderFilter === folder.key}
                  className={`chip${folderFilter === folder.key ? " chip-active" : ""}`}
                  onClick={() => setFolderFilter(folderFilter === folder.key ? null : folder.key)}
                  title={folder.directory}
                >
                  <Icon name="folder" size={13} />
                  <span className="chip-label">{folder.label}</span>
                  <span className="chip-count">{folder.count}</span>
                </button>
              ))}
            </div>
          )}

          <div className="section-head">
            <h2 className="section-title">{activeFolder ? activeFolder.label : "By folder"}</h2>
            <span className="section-rule" aria-hidden="true" />
            <span className="section-count">
              {visibleSessions.length} chat{visibleSessions.length === 1 ? "" : "s"}
              {groups.length > 0 ? ` · ${groups.length} folder${groups.length === 1 ? "" : "s"}` : ""}
            </span>
          </div>

          {error && (
            <div className="alert alert-error">
              <Icon name="info" size={18} />
              <span>{error}</span>
            </div>
          )}

          {loading && sessions.length === 0 ? (
            <div className="manifest">
              {[0, 1, 2].map((index) => (
                <div className="row-btn skeleton" key={index}>
                  <div className="row-tile skeleton-tile" />
                  <div className="skeleton-lines">
                    <div className="skeleton-line w-60" />
                    <div className="skeleton-line w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleSessions.length === 0 ? (
            <EmptyState
              icon={query ? "search" : "chat"}
              title={query ? "No matches" : "No conversations yet"}
              action={
                !query ? (
                  <button type="button" className="btn btn-primary" onClick={() => setNewChatOpen(true)}>
                    <Icon name="chat" size={18} />
                    Start a chat
                  </button>
                ) : undefined
              }
            >
              {query
                ? `Nothing matches “${query}”${folderFilter ? " in this folder" : ""}.`
                : "Start a conversation with your agent — it runs on your computer with the same sessions as the OpenCode app."}
            </EmptyState>
          ) : (
            <div className="chat-folders">
              {groups.map((group, index) => {
                const open = forceExpanded || expandedFolders.has(group.key);
                const panelId = `chat-folder-${index}`;
                const head = (
                  <>
                    <span className="row-tile folder-tile small">
                      <Icon name="folder" size={18} />
                    </span>
                    <span className="row-main">
                      <span className="row-title">{group.label}</span>
                      <span className="row-sub" title={group.directory}>
                        {group.directory}
                      </span>
                    </span>
                    <span className="chat-folder-side">
                      <span className="chat-folder-count">
                        {group.sessions.length} chat{group.sessions.length === 1 ? "" : "s"}
                      </span>
                      {!forceExpanded && (
                        <span className={`chat-folder-chevron${open ? " is-open" : ""}`} aria-hidden="true">
                          <Icon name="chevronDown" size={16} />
                        </span>
                      )}
                    </span>
                  </>
                );

                return (
                  <section className={`chat-folder${open ? " is-open" : ""}`} key={group.key}>
                    {forceExpanded ? (
                      <div className="chat-folder-head chat-folder-head--static">{head}</div>
                    ) : (
                      <button
                        type="button"
                        className="chat-folder-head"
                        onClick={() => toggleFolder(group.key)}
                        aria-expanded={open}
                        aria-controls={panelId}
                      >
                        {head}
                      </button>
                    )}
                    {open && (
                      <div className="chat-folder-list" id={panelId}>
                        {group.sessions.map((session) => {
                          const busy = isBusySession(session);
                          const title = session.title?.trim() || "Untitled chat";
                          const selected = selectedIds.has(session.id);
                          const rowContent = (
                            <>
                              <span className={`row-tile chat-tile small${busy ? " busy" : ""}`}>
                                <Icon name="chat" size={18} />
                              </span>
                              <span className="row-main">
                                <span className="row-title">{title}</span>
                                <span className="row-sub">{session.model?.id ? session.model.id : "OpenCode chat"}</span>
                              </span>
                              <span className="chat-session-side">
                                {busy ? (
                                  <span className="running-tag">
                                    <span className="live-dot" />
                                    working
                                  </span>
                                ) : (
                                  <span className="meta-chip">{timeAgo(session.time?.updated ?? session.time?.created)}</span>
                                )}
                                {!selectMode && <Icon name="chevronRight" size={18} className="row-chevron" />}
                              </span>
                            </>
                          );
                          return (
                            <div
                              className={`row-btn chat-session-row${selectMode ? " is-selecting" : ""}${selected ? " is-selected" : ""}`}
                              key={session.id}
                            >
                              {selectMode ? (
                                <>
                                  <button
                                    type="button"
                                    className={`chat-select-check${selected ? " checked" : ""}`}
                                    onClick={() => toggleSelect(session.id)}
                                    aria-label={selected ? `Deselect ${title}` : `Select ${title}`}
                                    aria-pressed={selected}
                                  >
                                    {selected && <Icon name="check" size={15} strokeWidth={2.5} />}
                                  </button>
                                  <button type="button" className="chat-session-open" onClick={() => toggleSelect(session.id)}>
                                    {rowContent}
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="chat-session-open"
                                    onClick={() => navigate({ name: "chatSession", id: session.id })}
                                  >
                                    {rowContent}
                                  </button>
                                  <button
                                    type="button"
                                    className="icon-btn chat-row-more"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setMenuSession(session);
                                    }}
                                    aria-label={`Actions for ${title}`}
                                    title="Chat actions"
                                  >
                                    <Icon name="more" size={18} />
                                  </button>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {selectMode && (
            <div className="chat-bulk-bar" role="region" aria-label="Selected chats">
              <button type="button" className="link-btn" onClick={toggleSelectAll} disabled={deleting}>
                {allVisibleSelected ? "Clear all" : "Select all"}
              </button>
              <span className="chat-bulk-count">
                {selectedIds.size} selected
              </span>
              <button
                type="button"
                className="btn btn-small chat-bulk-delete"
                disabled={selectedIds.size === 0 || deleting}
                onClick={() => void deleteSessions([...selectedIds])}
              >
                {deleting ? <span className="spinner" /> : <Icon name="trash" size={15} />}
                Delete
              </button>
            </div>
          )}

          <NewChatSheet
            open={newChatOpen}
            onClose={() => setNewChatOpen(false)}
            directories={directories}
            onCreate={async (directory, text, model) => {
              const clean = text.replace(/\s+/g, " ").trim();
              const title = clean ? (clean.length > 72 ? `${clean.slice(0, 69)}…` : clean) : "New chat";
              const session = await api.createSession(directory, title, {
                model: model?.providerID ? { id: model.id, providerID: model.providerID } : undefined,
              });
              if (text.trim()) {
                // Let the session page send the first prompt so errors surface there with the composer.
                sessionStorage.setItem(`pocket:draft:${session.id}`, text);
              }
              setNewChatOpen(false);
              navigate({ name: "chatSession", id: session.id });
            }}
          />

          <Sheet
            open={!!menuSession}
            title={menuSession?.title?.trim() || "Chat"}
            onClose={() => setMenuSession(null)}
          >
            {menuSession && (
              <>
                <SheetAction
                  icon="chat"
                  label="Open chat"
                  onClick={() => {
                    const sessionID = menuSession.id;
                    setMenuSession(null);
                    navigate({ name: "chatSession", id: sessionID });
                  }}
                />
                <SheetAction
                  icon="check"
                  label="Select"
                  hint="Pick chats to delete in bulk"
                  onClick={() => {
                    const sessionID = menuSession.id;
                    setMenuSession(null);
                    enterSelectMode(sessionID);
                  }}
                />
                <SheetAction
                  icon="trash"
                  label="Delete chat"
                  hint="Delete on your computer; files stay untouched"
                  danger
                  onClick={() => {
                    const sessionID = menuSession.id;
                    setMenuSession(null);
                    void deleteSessions([sessionID]);
                  }}
                />
              </>
            )}
          </Sheet>
        </>
      )}
    </Shell>
  );
}

function NewChatSheet({
  open,
  onClose,
  directories,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  directories: string[];
  onCreate: (directory: string, text: string, model: ModelInfo | null) => Promise<void>;
}) {
  const { api, toast } = useApp();
  const [directory, setDirectory] = useState(directories[0] ?? "");
  const [browsing, setBrowsing] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelQuery, setModelQuery] = useState("");
  const modelTouchedRef = useRef(false);

  const roots = useMemo(() => browseRootsFrom(directories), [directories]);

  // Each time the sheet opens, show the project list again. Keep a previously
  // picked custom folder if it is still a safe project folder.
  useEffect(() => {
    if (!open) return;
    setBrowsing(false);
    setError(null);
    setModelOpen(false);
    setModelQuery("");
    setModel(null);
    modelTouchedRef.current = false;
    setDirectory((prev) => (prev && isSafeRoot(prev) ? prev : directories[0] ?? ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // If the sheet opened before projects/sessions finished loading, default to
  // the first known folder once it arrives.
  useEffect(() => {
    if (open && !directory && directories.length > 0) setDirectory(directories[0]!);
  }, [open, directory, directories]);

  // Load the server's default model for the chosen folder (falls back to the
  // DeepSeek Flash model when the server doesn't report a default).
  useEffect(() => {
    if (!open || !directory || !isSafeRoot(directory)) return;
    let alive = true;
    setModelLoading(true);
    api
      .defaultModel(directory)
      .then(async (next) => {
        if (next) return next;
        const list = await api.models(directory).catch(() => [] as ModelInfo[]);
        return list.find((item) => /deepseek.*flash/i.test(`${item.id} ${item.name ?? ""}`)) ?? list[0] ?? null;
      })
      .then((next) => {
        if (!alive) return;
        if (!modelTouchedRef.current) setModel(next);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setModelLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [api, open, directory]);

  // Include a folder just picked through the browser even though it is not in
  // the known-projects list yet.
  const options = useMemo(() => {
    const known = directories.filter((dir) => isSafeRoot(dir));
    if (directory && isSafeRoot(directory) && !known.includes(directory)) return [directory, ...known];
    return known;
  }, [directories, directory]);

  const filteredModels = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    if (!q) return models;
    return models.filter((item) => `${item.name ?? ""} ${item.id} ${item.providerID ?? ""}`.toLowerCase().includes(q));
  }, [modelQuery, models]);

  async function openModelPicker() {
    setModelOpen(true);
    setModelQuery("");
    if (!directory || !isSafeRoot(directory)) return;
    setModelsLoading(true);
    try {
      const list = await api.models(directory);
      const merged =
        model && !list.some((item) => item.id === model.id && item.providerID === model.providerID)
          ? [model, ...list]
          : list;
      setModels(merged);
    } catch (err: any) {
      toast(err?.message ?? "Could not load models");
    } finally {
      setModelsLoading(false);
    }
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy || browsing) return;
    if (!directory) {
      setError("Choose a project folder for this chat first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreate(directory, text, model);
      setText("");
    } catch (err: any) {
      const message = err?.message ?? "Could not start a chat";
      setError(message);
      toast(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <Sheet open={open} title={browsing ? "Choose a folder" : "New chat"} onClose={onClose}>
      <form className="sheet-form" onSubmit={submit}>
        {browsing ? (
          <FolderBrowser
            roots={roots}
            onPick={(dir) => {
              setDirectory(dir);
              setError(null);
              setBrowsing(false);
            }}
            onCancel={() => setBrowsing(false)}
            pickLabel="Use this folder"
            pickHint="New chats in this folder run inside it on your computer."
            busy={busy}
          />
        ) : (
          <>
            <div className="field">
              <span className="field-label">Project folder</span>
              {options.length === 0 ? (
                <div className="field-input static muted">No known projects yet — browse folders on your computer to pick one.</div>
              ) : (
                <div className="project-options" role="listbox" aria-label="Choose project folder">
                  {options.map((dir) => (
                    <button
                      type="button"
                      key={dir}
                      role="option"
                      aria-selected={directory === dir}
                      className={`project-option${directory === dir ? " active" : ""}`}
                      onClick={() => setDirectory(dir)}
                    >
                      <span className="project-option-name">
                        {projectLabel(dir) || dir}
                        {!directories.includes(dir) && <span className="project-option-custom">just picked</span>}
                      </span>
                      <span className="project-option-path">{dir}</span>
                    </button>
                  ))}
                </div>
              )}
              <button type="button" className="browse-folders-btn" onClick={() => setBrowsing(true)}>
                <span className="browse-folders-icon">
                  <Icon name="folder" size={18} />
                </span>
                <span className="browse-folders-text">
                  <span className="browse-folders-title">Browse folders on this computer</span>
                  <span className="browse-folders-sub">Pick any folder on a drive, then use that folder for this chat</span>
                </span>
                <Icon name="chevronRight" size={16} className="row-chevron" />
              </button>
            </div>
            <div className="field">
              <span className="field-label">Model</span>
              <button type="button" className="model-pick-btn" onClick={() => void openModelPicker()}>
                <span className="model-pick-icon">
                  <Icon name="sliders" size={16} />
                </span>
                <span className="model-pick-main">
                  <span className="model-pick-name">
                    {modelLoading && !model
                      ? "Loading default model…"
                      : model
                        ? model.name || model.id
                        : "OpenCode default"}
                  </span>
                  <span className="model-pick-sub">
                    {model ? `${model.providerID ?? ""}${model.providerID ? " · " : ""}${model.id}` : "Server default model"}
                  </span>
                </span>
                <span className="meta-chip">Change</span>
              </button>
            </div>
            <label className="field">
              <span className="field-label">First message (optional)</span>
              <textarea
                className="composer-input sheet-textarea"
                rows={3}
                placeholder="What should your agent do?"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </label>
            {error && (
              <div className="alert alert-error">
                <Icon name="info" size={18} />
                <span>{error}</span>
              </div>
            )}
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? <span className="spinner spinner-light" /> : <Icon name="arrowRight" size={18} />}
              {busy ? "Starting…" : "Start chat"}
            </button>
          </>
        )}
      </form>
    </Sheet>
    <Sheet open={modelOpen} title="Model for this chat" onClose={() => setModelOpen(false)}>
      <div className="model-sheet">
        <input
          className="field-input model-search"
          type="search"
          placeholder="Search models…"
          value={modelQuery}
          onChange={(event) => setModelQuery(event.target.value)}
          aria-label="Search models"
        />
        {modelsLoading && models.length === 0 ? (
          <div className="aside-loading">
            <span className="spinner" />
            <span>Loading models…</span>
          </div>
        ) : (
          <div className="model-list" role="listbox" aria-label="Models">
            {filteredModels.map((item) => {
              const active = model?.id === item.id && model?.providerID === item.providerID;
              const label = item.name || item.id;
              return (
                <button
                  type="button"
                  key={`${item.providerID}/${item.id}`}
                  role="option"
                  aria-selected={active}
                  className={`model-option${active ? " active" : ""}`}
                  onClick={() => {
                    modelTouchedRef.current = true;
                    setModel(item);
                    setModelOpen(false);
                  }}
                >
                  <span className="model-option-top">
                    <span className="model-option-name">{label}</span>
                    {active ? <Icon name="check" size={16} /> : null}
                  </span>
                  <span className="model-option-meta">
                    {item.providerID}
                    {item.id !== label ? ` · ${item.id}` : ""}
                  </span>
                </button>
              );
            })}
            {!modelsLoading && filteredModels.length === 0 && (
              <div className="command-empty">No models match “{modelQuery}”.</div>
            )}
          </div>
        )}
        <p className="sheet-hint">
          Used when this new chat starts — you can still switch models inside the chat later.
        </p>
      </div>
    </Sheet>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Chat session                                                               */
/* -------------------------------------------------------------------------- */

function ForkChatSheet({
  open,
  mode,
  sourceDirectory,
  directories,
  busy,
  error,
  onClose,
  onFork,
}: {
  open: boolean;
  mode: "compaction" | "full" | "move";
  sourceDirectory: string;
  directories: string[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onFork: (directory: string) => void;
}) {
  const [directory, setDirectory] = useState(sourceDirectory || directories[0] || "");
  const [browsing, setBrowsing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBrowsing(false);
    setDirectory(sourceDirectory || directories[0] || "");
    // Reset each time the fork sheet opens (or its mode/source changes).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, sourceDirectory]);

  const roots = useMemo(
    () => browseRootsFrom([sourceDirectory, directory, ...directories]),
    [directories, directory, sourceDirectory],
  );

  const options = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const dir of [sourceDirectory, directory, ...directories]) {
      if (!dir || !isSafeRoot(dir)) continue;
      const key = dirKey(dir);
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(dir);
    }
    return list;
  }, [directories, directory, sourceDirectory]);

  const differentFolder = !!directory && (!sourceDirectory || dirKey(directory) !== dirKey(sourceDirectory));
  const knownKeys = useMemo(() => new Set(directories.map((dir) => dirKey(dir))), [directories]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy || browsing) return;
    if (!directory || !isSafeRoot(directory)) return;
    if (mode === "move" && !differentFolder) return;
    onFork(directory);
  }

  const title = browsing
    ? "Choose a folder"
    : mode === "move"
      ? "Move chat"
      : mode === "compaction"
        ? "Fork from latest compaction"
        : "Fork entire chat";

  let buttonLabel = differentFolder ? "Fork to this folder" : "Fork here";
  if (busy) buttonLabel = mode === "move" ? "Moving…" : "Forking…";
  else if (mode === "move") buttonLabel = differentFolder ? "Move chat here" : "Pick another folder";

  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <form className="sheet-form" onSubmit={submit}>
        {browsing ? (
          <FolderBrowser
            roots={roots}
            startPath={directory || sourceDirectory}
            onPick={(dir) => {
              setDirectory(dir);
              setBrowsing(false);
            }}
            onCancel={() => setBrowsing(false)}
            pickLabel="Use this folder"
            pickHint={
              mode === "move"
                ? "The chat will run in this folder after moving."
                : "The forked chat will run in this folder on your computer."
            }
            busy={busy}
          />
        ) : (
          <>
            <p className="sheet-hint fork-sheet-hint">
              {mode === "move"
                ? "Moves this chat into another project folder and keeps its full history. Pick a different folder below — files on disk are not moved."
                : mode === "compaction"
                  ? "New chat starts with the latest compaction summary + messages after it; older history stays hidden. OpenCode copies old compactions into the session log, but only the latest summary + active messages count toward model context tokens."
                  : "Copies this chat's full history into a new chat."}
            </p>
            <div className="field">
              <span className="field-label">Project folder for the forked chat</span>
              {options.length === 0 ? (
                <div className="field-input static muted">
                  No known projects yet — browse folders on your computer to pick one.
                </div>
              ) : (
                <div className="project-options" role="listbox" aria-label="Choose folder for forked chat">
                  {options.map((dir) => {
                    const selected = dirKey(dir) === dirKey(directory);
                    const isCurrent = !!sourceDirectory && dirKey(dir) === dirKey(sourceDirectory);
                    const isCustom = !knownKeys.has(dirKey(dir));
                    return (
                      <button
                        type="button"
                        key={dir}
                        role="option"
                        aria-selected={selected}
                        className={`project-option${selected ? " active" : ""}`}
                        onClick={() => setDirectory(dir)}
                      >
                        <span className="project-option-name">
                          {projectLabel(dir) || dir}
                          {isCurrent && <span className="project-option-custom">current</span>}
                          {isCustom && !isCurrent && <span className="project-option-custom">just picked</span>}
                        </span>
                        <span className="project-option-path">{dir}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <button type="button" className="browse-folders-btn" onClick={() => setBrowsing(true)}>
                <span className="browse-folders-icon">
                  <Icon name="folder" size={18} />
                </span>
                <span className="browse-folders-text">
                  <span className="browse-folders-title">Browse folders on this computer</span>
                  <span className="browse-folders-sub">Pick any folder on a drive for the forked chat</span>
                </span>
                <Icon name="chevronRight" size={16} className="row-chevron" />
              </button>
            </div>
            {error && (
              <div className="alert alert-error">
                <Icon name="info" size={18} />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={busy || !directory || !isSafeRoot(directory) || (mode === "move" && !differentFolder)}
            >
              {busy ? (
                <span className="spinner spinner-light" />
              ) : (
                <Icon name={mode === "move" ? "arrowRight" : "fork"} size={18} />
              )}
              {buttonLabel}
            </button>
            {differentFolder && !busy && mode !== "move" && (
              <p className="sheet-hint">
                The forked chat will be moved to this folder. Files on disk are not copied or changed.
              </p>
            )}
            {differentFolder && !busy && mode === "move" && (
              <p className="sheet-hint">
                After moving, this chat appears under the selected folder in Chat. Files on disk stay where they are.
              </p>
            )}
          </>
        )}
      </form>
    </Sheet>
  );
}

export function ChatSessionPage({ id }: { id: string }) {
  const { api, offline, toast, refresh, pocket, serverInfo, projects, deliverables } = useApp();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [replyingPermission, setReplyingPermission] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [attaching, setAttaching] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [forcingStop, setForcingStop] = useState(false);
  const [busyElapsed, setBusyElapsed] = useState(0);
  const [live, setLive] = useState<Record<string, string>>({});
  const [liveNonce, setLiveNonce] = useState(0);
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [commands, setCommands] = useState<CommandInfo[]>([]);
  const [usage, setUsage] = useState<ContextUsage | null>(null);
  const [modeOpen, setModeOpen] = useState(false);
  const [commandsOpen, setCommandsOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [switchingAgent, setSwitchingAgent] = useState<string | null>(null);
  const [modelOpen, setModelOpen] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelQuery, setModelQuery] = useState("");
  const [switchingModel, setSwitchingModel] = useState<string | null>(null);
  const [sideLoading, setSideLoading] = useState<string | null>(null);
  const [sideAnswer, setSideAnswer] = useState<{ question: string; text: string } | null>(null);
  const [pluginPreview, setPluginPreview] = useState<PreviewInfo | null>(null);
  const [manualPreview, setManualPreview] = useState<string>(() => loadManualPreview(id));
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerDraft, setViewerDraft] = useState("");
  const [frameNonce, setFrameNonce] = useState(0);
  const [streamNonce, setStreamNonce] = useState(0);
  const [compactions, setCompactions] = useState<ChatMessage[]>([]);
  const [olderCursor, setOlderCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [forkMode, setForkMode] = useState<"compaction" | "full" | "move" | null>(null);
  const [forkError, setForkError] = useState<string | null>(null);
  const [forking, setForking] = useState(false);
  const [movingChat, setMovingChat] = useState(false);
  const [deletingChat, setDeletingChat] = useState(false);

  const liveRef = useRef<Record<string, string>>({});
  const liveFlushTimer = useRef<number | undefined>(undefined);
  const timelineTimer = useRef<number | undefined>(undefined);
  const usageTimer = useRef<number | undefined>(undefined);
  const commandsRef = useRef<CommandInfo[]>([]);
  const pocketCommandRef = useRef<(name: string, args: string) => Promise<boolean>>(async () => false);
  const sideReqRef = useRef(0);
  const prevBusyRef = useRef(false);
  const busySinceRef = useRef(0);
  const pollBusyRef = useRef(false);
  const wakeTimer = useRef<number | undefined>(undefined);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const mountedRef = useRef(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const firstPromptSentRef = useRef(false);
  const activeIdRef = useRef(id);
  const requestSeqRef = useRef(0);
  const olderCursorRef = useRef<string | null>(null);
  const loadingOlderRef = useRef(false);
  activeIdRef.current = id;

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const setOlderCursorValue = useCallback((cursor: string | null) => {
    olderCursorRef.current = cursor;
    setOlderCursor(cursor);
  }, []);

  const allCommands = useMemo(() => {
    const own = new Set(POCKET_COMMANDS.map((item) => item.name));
    return [...POCKET_COMMANDS, ...commands.filter((item) => !own.has(item.name))];
  }, [commands]);

  useEffect(() => {
    commandsRef.current = allCommands;
  }, [allCommands]);

  // Opening a different chat (e.g. via /new) resets per-session viewer state.
  useEffect(() => {
    setManualPreview(loadManualPreview(id));
    setPluginPreview(null);
    setViewerOpen(false);
    setSideAnswer(null);
    setSideLoading(null);
    setModels([]);
    setModelOpen(false);
    setChatMenuOpen(false);
    setForkMode(null);
    setForkError(null);
    setForking(false);
    setMovingChat(false);
    setDeletingChat(false);
    setForcingStop(false);
    setBusyElapsed(0);
  }, [id]);

  useEffect(() => {
    if (busy) {
      if (!busySinceRef.current) busySinceRef.current = Date.now();
    } else {
      busySinceRef.current = 0;
    }
  }, [busy]);

  useEffect(() => {
    if (!busy) {
      setBusyElapsed(0);
      return;
    }
    if (!busySinceRef.current) busySinceRef.current = Date.now();
    const update = () =>
      setBusyElapsed(
        busySinceRef.current ? Math.max(0, Math.floor((Date.now() - busySinceRef.current) / 1000)) : 0,
      );
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  const refreshSessionInfo = useCallback(async () => {
    if (offline) return;
    try {
      const info = await api.session(id);
      if (!mountedRef.current) return;
      setSession(info);
      const serverStart = busyStartFromSession(info);
      if (serverStart) busySinceRef.current = serverStart;
      // If the server already finished the turn while our event stream was asleep, stop showing "working".
      if (!isBusySession(info) && busySinceRef.current && Date.now() - busySinceRef.current > 3500) {
        setBusy(false);
        busySinceRef.current = 0;
      }
    } catch {
      // ignore
    }
  }, [api, id, offline]);

  const refreshTimeline = useCallback(async () => {
    if (offline) return;
    try {
      const page = await api.messages(id, { limit: REFRESH_PAGE_SIZE, order: "desc" });
      const latest = sortChronological(page.data);
      if (!mountedRef.current || activeIdRef.current !== id) return;
      setMessages((prev) => mergeLatestMessages(prev, latest));
      setError(null);
      const ids = new Set(latest.map((message) => message.id));
      const nextLive: Record<string, string> = {};
      let changed = false;
      for (const [key, value] of Object.entries(liveRef.current)) {
        if (ids.has(key)) changed = true;
        else nextLive[key] = value;
      }
      if (changed) {
        liveRef.current = nextLive;
        setLive(nextLive);
      }
    } catch (err: any) {
      if (mountedRef.current && activeIdRef.current === id && err?.status === 404) setError("This chat no longer exists.");
    }
  }, [api, id, offline]);

  const refreshCompactions = useCallback(async () => {
    if (offline) return;
    try {
      const page = await api.messages(id, { limit: COMPACTION_PAGE_SIZE, order: "desc", type: "compaction" });
      if (!mountedRef.current || activeIdRef.current !== id) return;
      setCompactions(sortChronological(page.data));
    } catch {
      // Compaction metadata is best-effort; messages still carry compaction rows when present.
    }
  }, [api, id, offline]);

  const scheduleTimelineRefresh = useCallback(
    (delay = 150) => {
      if (timelineTimer.current) window.clearTimeout(timelineTimer.current);
      timelineTimer.current = window.setTimeout(() => void refreshTimeline(), delay);
    },
    [refreshTimeline],
  );

  const loadOlder = useCallback(async () => {
    if (offline) return;
    const cursor = olderCursorRef.current;
    if (!cursor || loadingOlderRef.current) return;
    loadingOlderRef.current = true;
    setLoadingOlder(true);
    const node = scrollRef.current;
    const previousHeight = node?.scrollHeight ?? 0;
    const previousTop = node?.scrollTop ?? 0;
    try {
      const page = await api.messages(id, { limit: MESSAGE_PAGE_SIZE, cursor });
      if (!mountedRef.current || activeIdRef.current !== id) return;
      const older = sortChronological(page.data);
      setOlderCursorValue(page.cursor?.next ?? null);
      if (older.length > 0) {
        setMessages((prev) => mergeOlderMessages(prev, older));
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const el = scrollRef.current;
            if (!el) return;
            el.scrollTop = previousTop + (el.scrollHeight - previousHeight);
            stickRef.current = false;
          });
        });
      }
    } catch (err: any) {
      if (!mountedRef.current || activeIdRef.current !== id) return;
      if (err?.status === 404) {
        setError("This chat no longer exists.");
      } else {
        if (err?.status === 400) setOlderCursorValue(null);
        toast(err?.message ?? "Couldn't load earlier messages");
      }
    } finally {
      loadingOlderRef.current = false;
      if (mountedRef.current && activeIdRef.current === id) setLoadingOlder(false);
    }
  }, [api, id, offline, setOlderCursorValue, toast]);

  const expandEarlierHistory = useCallback(() => {
    const node = scrollRef.current;
    const previousHeight = node?.scrollHeight ?? 0;
    const previousTop = node?.scrollTop ?? 0;
    setHistoryExpanded(true);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollTop = previousTop + (el.scrollHeight - previousHeight);
        stickRef.current = false;
      });
    });
    if (olderCursorRef.current) void loadOlder();
  }, [loadOlder]);

  const collapseEarlierHistory = useCallback(() => {
    setHistoryExpanded(false);
    stickRef.current = false;
  }, []);

  const forkChat = useCallback(
    async (revealAllHistory: boolean, destinationDirectory: string) => {
      if (offline || forking || movingChat || deletingChat) return;
      const destination = destinationDirectory.trim();
      if (!destination || !isSafeRoot(destination)) {
        const message = "Choose a normal project folder for the forked chat.";
        setForkError(message);
        toast(message);
        return;
      }
      const currentDirectory = session?.location?.directory ?? "";
      const moving = !currentDirectory || dirKey(currentDirectory) !== dirKey(destination);
      setForking(true);
      setForkError(null);
      let createdID = "";
      try {
        const created = await api.forkSession(id);
        createdID = created?.id ?? "";
        if (!createdID) throw new Error("Fork did not return a new chat.");
        if (moving) {
          try {
            await api.moveSession(createdID, destination);
          } catch (moveError: any) {
            // Don't leave an orphaned fork in the original folder if the move fails.
            try {
              await api.deleteSession(createdID);
            } catch {
              // best effort cleanup
            }
            throw moveError;
          }
        }
        if (revealAllHistory) {
          try {
            sessionStorage.setItem(`${SHOW_ALL_HISTORY_PREFIX}${createdID}`, "1");
          } catch {
            // ignore storage limits
          }
        }
        setChatMenuOpen(false);
        setForkMode(null);
        setForkError(null);
        const destinationName = projectLabel(destination) || destination;
        toast(
          moving
            ? `Chat forked to ${destinationName}`
            : revealAllHistory
              ? "Chat forked"
              : "Forked from latest compaction",
        );
        navigate({ name: "chatSession", id: createdID });
      } catch (err: any) {
        const message = err?.message ?? "Could not fork this chat";
        setForkError(message);
        toast(message);
      } finally {
        if (mountedRef.current) setForking(false);
      }
    },
    [api, deletingChat, forking, id, movingChat, offline, session?.location?.directory, toast],
  );

  const moveChat = useCallback(
    async (destinationDirectory: string) => {
      if (offline || movingChat || forking || deletingChat) return;
      const destination = destinationDirectory.trim();
      if (!destination || !isSafeRoot(destination)) {
        const message = "Choose a normal project folder for this chat.";
        setForkError(message);
        toast(message);
        return;
      }
      const currentDirectory = session?.location?.directory ?? "";
      if (currentDirectory && dirKey(currentDirectory) === dirKey(destination)) {
        setForkError("This chat is already in that folder.");
        return;
      }
      setMovingChat(true);
      setForkError(null);
      try {
        await api.moveSession(id, destination);
        const destinationName = projectLabel(destination) || destination;
        setSession((prev) =>
          prev ? { ...prev, location: { ...(prev.location ?? {}), directory: destination } } : prev,
        );
        void api
          .session(id)
          .then((info) => {
            if (mountedRef.current && activeIdRef.current === id) setSession(info);
          })
          .catch(() => {});
        setForkMode(null);
        setForkError(null);
        setChatMenuOpen(false);
        toast(`Moved chat to ${destinationName}`);
      } catch (err: any) {
        const message = err?.message ?? "Could not move this chat";
        setForkError(message);
        toast(message);
      } finally {
        if (mountedRef.current) setMovingChat(false);
      }
    },
    [api, deletingChat, forking, id, movingChat, offline, session?.location?.directory, toast],
  );

  const deleteChat = useCallback(async () => {
    if (offline || deletingChat || forking || movingChat) return;
    if (
      !window.confirm(
        "Delete this chat from your computer?\n\nThis cannot be undone. Files on disk are untouched. Any chats forked from this chat are also deleted.",
      )
    ) {
      return;
    }
    setDeletingChat(true);
    try {
      await api.deleteSession(id);
      saveManualPreview(id, "");
      try {
        sessionStorage.removeItem(`pocket:draft:${id}`);
      } catch {
        // ignore
      }
      setChatMenuOpen(false);
      toast("Chat deleted");
      navigate({ name: "chat" });
    } catch (err: any) {
      toast(err?.message ?? "Could not delete this chat");
    } finally {
      if (mountedRef.current) setDeletingChat(false);
    }
  }, [api, deletingChat, forking, id, movingChat, offline, toast]);

  const refreshUsage = useCallback(async () => {
    if (offline) return;
    try {
      const next = await api.contextUsage(id);
      if (mountedRef.current) setUsage(next);
    } catch {
      // keep the last known usage if the server hiccups
    }
  }, [api, id, offline]);

  const scheduleUsageRefresh = useCallback(
    (delay = 500) => {
      if (offline) return;
      if (usageTimer.current) window.clearTimeout(usageTimer.current);
      usageTimer.current = window.setTimeout(() => void refreshUsage(), delay);
    },
    [offline, refreshUsage],
  );

  const refreshPreview = useCallback(async () => {
    if (offline) return;
    try {
      const info = await api.preview(id);
      if (mountedRef.current) setPluginPreview(info?.url ? info : null);
    } catch {
      // preview RPC not available (older plugin) — auto-detection still works
    }
  }, [api, id, offline]);

  const refreshPermissions = useCallback(async () => {
    if (offline) return;
    try {
      const pending = await api.sessionPermissions(id);
      if (mountedRef.current) setPermissions(pending);
    } catch {
      // ignore
    }
  }, [api, id, offline]);

  // Initial load.
  useEffect(() => {
    mountedRef.current = true;
    const requestID = ++requestSeqRef.current;
    const revealAllHistory = peekShowAllHistory(id);
    loadingOlderRef.current = false;
    setLoadingOlder(false);
    setOlderCursorValue(null);
    setMessages([]);
    setCompactions([]);
    setHistoryExpanded(revealAllHistory);
    setPermissions([]);
    setBusy(false);
    setBlocked(false);
    setError(null);
    if (offline) {
      setLoading(false);
      return () => {
        mountedRef.current = false;
      };
    }
    setLoading(true);
    void (async () => {
      try {
        const info = await api.session(id);
        if (requestID !== requestSeqRef.current || !mountedRef.current) return;
        if (!info.location?.directory || !isSafeRoot(info.location.directory)) {
          if (requestID === requestSeqRef.current && mountedRef.current) {
            setBlocked(true);
            setError("This chat is outside Pocket's allowed project folders (drive root, home or system folders are blocked).");
            setLoading(false);
          }
          return;
        }
        const [page, compactionPage, pending] = await Promise.all([
          api.messages(id, { limit: MESSAGE_PAGE_SIZE, order: "desc" }),
          api.messages(id, { limit: COMPACTION_PAGE_SIZE, order: "desc", type: "compaction" }).catch(() => ({
            data: [] as ChatMessage[],
            cursor: undefined,
          })),
          api.sessionPermissions(id).catch(() => [] as PermissionRequest[]),
        ]);
        if (requestID !== requestSeqRef.current || !mountedRef.current) return;
        if (revealAllHistory) clearShowAllHistory(id);
        setSession(info);
        setMessages(sortChronological(page.data));
        setCompactions(sortChronological(compactionPage.data));
        setOlderCursorValue(page.cursor?.next ?? null);
        setPermissions(pending);
        const sessionBusy = isBusySession(info);
        busySinceRef.current = busyStartFromSession(info) || (sessionBusy ? Date.now() : 0);
        setBusy(sessionBusy);
        void api
          .contextUsage(id)
          .then((next) => {
            if (mountedRef.current && activeIdRef.current === id && next) setUsage(next);
          })
          .catch(() => {});
        void api
          .preview(id)
          .then((info) => {
            if (mountedRef.current && activeIdRef.current === id) setPluginPreview(info?.url ? info : null);
          })
          .catch(() => {});
      } catch (err: any) {
        if (requestID === requestSeqRef.current && mountedRef.current) {
          setError(err?.status === 404 ? "This chat no longer exists." : err?.message ?? "Could not load this chat");
        }
      } finally {
        if (requestID === requestSeqRef.current && mountedRef.current) setLoading(false);
      }
    })();
    return () => {
      mountedRef.current = false;
    };
  }, [api, id, offline, setOlderCursorValue]);

  // Commands and modes (agents) available for this chat's project folder.
  const sessionDir = session?.location?.directory ?? "";
  useEffect(() => {
    if (offline || blocked || !sessionDir || !isSafeRoot(sessionDir)) return;
    let alive = true;
    void (async () => {
      const [cmds, ags] = await Promise.allSettled([api.commands(sessionDir), api.agents(sessionDir)]);
      if (!alive) return;
      if (cmds.status === "fulfilled") setCommands(cmds.value);
      if (ags.status === "fulfilled") setAgents(ags.value);
    })();
    return () => {
      alive = false;
    };
  }, [api, offline, blocked, sessionDir]);

  // Live event stream for this chat.
  useEffect(() => {
    if (offline || blocked) return;
    const controller = new AbortController();
    let stopped = false;
    let retry: number | undefined;

    const appendLive = (messageID: string, delta: string) => {
      if (!messageID || !delta) return;
      liveRef.current = { ...liveRef.current, [messageID]: (liveRef.current[messageID] ?? "") + delta };
      if (liveFlushTimer.current) return;
      liveFlushTimer.current = window.setTimeout(() => {
        liveFlushTimer.current = undefined;
        if (!mountedRef.current) return;
        const current: Record<string, string> = {};
        const known = messagesRef.current;
        for (const [mid, text] of Object.entries(liveRef.current)) {
          if (!known.some((message) => message.id === mid)) current[mid] = text;
        }
        setLive(current);
        setLiveNonce((value) => value + 1);
      }, 60);
    };

    const connect = async () => {
      try {
        await api.eventStream(CHAT_EVENTS, controller.signal, {
          onOpen: () => {
            // Catch up on anything missed while disconnected (phone sleep, tunnel drop, reconnect).
            scheduleTimelineRefresh(60);
            void refreshCompactions();
            void refreshSessionInfo();
            void refreshPermissions();
            scheduleUsageRefresh(150);
            void refreshPreview();
          },
          onEvent: (event) => {
            const type: string = event?.type ?? "";
            const data = event?.data ?? {};
            if (data.sessionID && data.sessionID !== id) return;
            switch (type) {
              case "session.text.delta":
                addBusy(true);
                appendLive(String(data.assistantMessageID ?? ""), String(data.delta ?? ""));
                break;
              case "session.text.started":
                addBusy(true);
                break;
              case "session.text.ended":
                scheduleTimelineRefresh(180);
                break;
              case "session.tool.input.started":
              case "session.tool.called":
                addBusy(true);
                scheduleTimelineRefresh(350);
                break;
              case "session.tool.success":
              case "session.tool.failed":
                scheduleTimelineRefresh(220);
                break;
              case "session.execution.started":
                addBusy(true);
                scheduleTimelineRefresh(120);
                void refreshSessionInfo();
                break;
              case "session.execution.succeeded":
              case "session.execution.failed":
              case "session.execution.interrupted":
                setBusy(false);
                busySinceRef.current = 0;
                liveRef.current = {};
                setLive({});
                scheduleTimelineRefresh(180);
                scheduleUsageRefresh(350);
                void refreshSessionInfo();
                if (type === "session.execution.failed") toast("Turn failed — open the chat to see details");
                break;
              case "session.usage.updated":
                scheduleUsageRefresh(600);
                break;
              case "session.compaction.started":
                addBusy(true);
                scheduleUsageRefresh(400);
                void refreshCompactions();
                break;
              case "session.compaction.ended":
              case "session.compaction.failed":
                scheduleUsageRefresh(250);
                scheduleTimelineRefresh(220);
                void refreshCompactions();
                break;
              case "session.agent.selected":
                if (typeof data.agent === "string" && data.agent) {
                  setSession((prev) => (prev ? { ...prev, agent: String(data.agent) } : prev));
                }
                scheduleTimelineRefresh(160);
                void refreshSessionInfo();
                break;
              case "session.model.selected":
                scheduleTimelineRefresh(160);
                void refreshSessionInfo();
                break;
              case "rpc.pocket.updated":
                void refreshPreview();
                break;
              case "session.idle":
                setBusy(false);
                busySinceRef.current = 0;
                liveRef.current = {};
                setLive({});
                scheduleTimelineRefresh(160);
                void refreshSessionInfo();
                scheduleUsageRefresh(250);
                break;
              case "session.inbox.delivered":
              case "session.inbox.enqueued":
                scheduleTimelineRefresh(120);
                break;
              case "permission.asked":
                if (data.id) {
                  setPermissions((prev) => (prev.some((item) => item.id === data.id) ? prev : [...prev, data as PermissionRequest]));
                }
                break;
              case "permission.replied":
                if (data.requestID) setPermissions((prev) => prev.filter((item) => item.id !== data.requestID));
                break;
              case "session.renamed":
                void refreshSessionInfo();
                break;
              default:
                break;
            }
          },
        });
      } catch {
        // handled below
      }
      if (stopped) return;
      retry = window.setTimeout(() => void connect(), 2500);
    };

    const addBusy = (value: boolean) => {
      if (!mountedRef.current) return;
      if (value && !busySinceRef.current) busySinceRef.current = Date.now();
      setBusy((prev) => (prev === value ? prev : value));
    };

    void connect();
    return () => {
      stopped = true;
      controller.abort();
      if (retry) window.clearTimeout(retry);
      if (timelineTimer.current) window.clearTimeout(timelineTimer.current);
      if (usageTimer.current) window.clearTimeout(usageTimer.current);
      if (liveFlushTimer.current) window.clearTimeout(liveFlushTimer.current);
    };
  }, [
    api,
    id,
    offline,
    blocked,
    refreshSessionInfo,
    refreshCompactions,
    refreshPreview,
    refreshPermissions,
    scheduleTimelineRefresh,
    scheduleUsageRefresh,
    toast,
    streamNonce,
  ]);

  // Safety-net polling while this chat is open: catches missed SSE events after phone sleep, tunnel drops or
  // background throttling. Polls faster during a turn and slowly while idle; only while the page is visible.
  useEffect(() => {
    if (offline || blocked || loading || error) return;
    let cancelled = false;
    const tick = async () => {
      if (cancelled || pollBusyRef.current || document.visibilityState !== "visible") return;
      pollBusyRef.current = true;
      try {
        void refreshPreview();
        await refreshTimeline();
        if (cancelled || !mountedRef.current) return;
        const info = await api.session(id).catch(() => null);
        if (!info || cancelled || !mountedRef.current) return;
        setSession((prev) => (prev ? { ...prev, ...info } : info));
        const serverBusy = isBusySession(info);
        const serverStart = busyStartFromSession(info);
        if (serverStart) busySinceRef.current = serverStart;
        if (!serverBusy && busySinceRef.current && Date.now() - busySinceRef.current > 3500) {
          setBusy(false);
          busySinceRef.current = 0;
          liveRef.current = {};
          setLive({});
          scheduleUsageRefresh(120);
          void refreshPermissions();
        } else if (serverBusy && !busy) {
          setBusy(true);
        }
      } finally {
        pollBusyRef.current = false;
      }
    };
    const timer = window.setInterval(() => void tick(), busy ? 2500 : 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [api, id, offline, blocked, loading, error, busy, refreshPreview, refreshTimeline, refreshPermissions, scheduleUsageRefresh]);

  // When the app comes back to the foreground (or regains network), refresh everything and open a fresh
  // event stream — a suspended mobile SSE connection can otherwise stay silently dead for minutes.
  useEffect(() => {
    const wake = () => {
      if (offline || blocked) return;
      if (document.visibilityState === "hidden") return;
      void refreshTimeline();
      void refreshCompactions();
      void refreshSessionInfo();
      void refreshPermissions();
      scheduleUsageRefresh(80);
      void refreshPreview();
      if (wakeTimer.current) window.clearTimeout(wakeTimer.current);
      wakeTimer.current = window.setTimeout(() => {
        if (mountedRef.current) setStreamNonce((value) => value + 1);
      }, 350);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") wake();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", wake);
      window.removeEventListener("online", wake);
      if (wakeTimer.current) window.clearTimeout(wakeTimer.current);
    };
  }, [offline, blocked, refreshTimeline, refreshCompactions, refreshSessionInfo, refreshPermissions, scheduleUsageRefresh, refreshPreview]);

  // Keep the newest content in view when the user is already near the bottom.
  const liveText = Object.values(live).join("");
  useEffect(() => {
    if (!stickRef.current) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, liveText, liveNonce, permissions.length, busy, loading]);

  function onScroll() {
    const node = scrollRef.current;
    if (!node) return;
    stickRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 120;
  }

  /** Send a prompt — or run a slash command when the text starts with a known `/command`. */
  const deliverText = useCallback(
    async (raw: string): Promise<boolean> => {
      const text = raw.trim();
      if (!text || offline) return false;
      const match = SLASH_COMMAND_RE.exec(text);
      const known = commandsRef.current;
      const cmdName = match?.[1];
      const cmdArgs = (match?.[2] ?? "").trim();
      if (cmdName && POCKET_COMMANDS.some((item) => item.name === cmdName)) {
        return await pocketCommandRef.current(cmdName, cmdArgs);
      }
      const asCommand = !!cmdName && known.some((item) => item.name === cmdName);
      try {
        if (asCommand) await api.runCommand(id, cmdName!, cmdArgs);
        else await api.prompt(id, text);
        setBusy(true);
        scheduleTimelineRefresh(180);
        scheduleUsageRefresh(900);
        return true;
      } catch (err: any) {
        toast(err?.message ?? "Could not send message");
        return false;
      }
    },
    [api, id, offline, scheduleTimelineRefresh, scheduleUsageRefresh, toast],
  );

  async function addFiles(files: File[]) {
    if (offline || files.length === 0) return;
    const room = MAX_PROMPT_FILES - attachments.length;
    if (room <= 0) {
      toast(`You can attach up to ${MAX_PROMPT_FILES} files per message.`);
      return;
    }
    const batch = files.slice(0, room);
    if (files.length > room) toast(`Up to ${MAX_PROMPT_FILES} files per message — extra ones were skipped.`);
    setAttaching(true);
    try {
      for (const file of batch) {
        try {
          const item = await preparePromptAttachment(file);
          if (!mountedRef.current) return;
          setAttachments((prev) => (prev.length >= MAX_PROMPT_FILES ? prev : [...prev, item]));
        } catch (err: any) {
          toast(err?.message ?? `Couldn't add ${file.name || "that file"}`);
        }
      }
    } finally {
      if (mountedRef.current) setAttaching(false);
    }
  }

  function onComposerPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length > 0) {
      event.preventDefault();
      void addFiles(files);
    }
  }

  /** Send a prompt — with optional photos attached, or run a slash command when no photos are attached. */
  const sendPrompt = useCallback(async () => {
    const text = draft.trim();
    const files = attachments;
    if ((!text && files.length === 0) || sending || attaching || offline) return;
    setSending(true);
    setDraft("");
    if (files.length > 0) setAttachments([]);
    stickRef.current = true;
    let ok = false;
    if (files.length > 0) {
      try {
        await api.prompt(id, text, { files: files.map((item) => ({ uri: item.dataUrl, name: item.name })) });
        setBusy(true);
        busySinceRef.current = Date.now();
        scheduleTimelineRefresh(180);
        scheduleUsageRefresh(900);
        ok = true;
      } catch (err: any) {
        toast(err?.message ?? "Could not send message");
      }
    } else {
      ok = await deliverText(text);
    }
    if (!ok) {
      setDraft(text);
      if (files.length > 0) setAttachments(files);
    }
    setSending(false);
  }, [api, attaching, attachments, deliverText, draft, id, offline, scheduleTimelineRefresh, scheduleUsageRefresh, sending, toast]);

  // First message handed over from "New chat".
  useEffect(() => {
    if (offline || blocked || loading || firstPromptSentRef.current) return;
    const key = `pocket:draft:${id}`;
    const pending = sessionStorage.getItem(key);
    if (!pending) return;
    firstPromptSentRef.current = true;
    sessionStorage.removeItem(key);
    stickRef.current = true;
    void (async () => {
      const ok = await deliverText(pending);
      if (!ok) setDraft(pending);
    })();
  }, [blocked, deliverText, id, loading, offline]);

  async function stopTurn() {
    if (stopping) return;
    setStopping(true);
    try {
      await api.interrupt(id);
      toast("Stopping…");
      scheduleTimelineRefresh(400);
    } catch (err: any) {
      toast(err?.message ?? "Could not stop the turn");
    } finally {
      setStopping(false);
    }
  }

  async function forceStopTurn() {
    if (forcingStop) return;
    setForcingStop(true);
    try {
      await api.forceStopSession(id);
      liveRef.current = {};
      setLive({});
      setBusy(false);
      busySinceRef.current = 0;
      toast("Force-stopped this chat");
      scheduleTimelineRefresh(250);
      scheduleUsageRefresh(500);
      void refreshSessionInfo();
    } catch (err: any) {
      toast(err?.message ?? "Could not force stop this chat");
    } finally {
      setForcingStop(false);
    }
  }

  async function replyPermission(request: PermissionRequest, decision: "once" | "always" | "reject") {
    setReplyingPermission(request.id);
    try {
      await api.replyPermission(id, request.id, decision);
      setPermissions((prev) => prev.filter((item) => item.id !== request.id));
      toast(decision === "reject" ? "Permission rejected" : "Permission approved");
    } catch (err: any) {
      toast(err?.message ?? "Could not send the reply");
    } finally {
      setReplyingPermission(null);
    }
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter inserts a newline (mobile + desktop). Send with the button, or Ctrl/Cmd+Enter.
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendPrompt();
    }
  }

  function focusComposer() {
    window.setTimeout(() => {
      const el = composerRef.current;
      if (!el) return;
      el.focus();
      try {
        const end = el.value.length;
        el.setSelectionRange(end, end);
      } catch {
        // some mobile keyboards don't allow selection changes
      }
    }, 30);
  }

  function applyCommand(name: string) {
    setDraft(`/${name} `);
    setCommandsOpen(false);
    focusComposer();
  }

  const primaryAgents = useMemo(() => agents.filter((agent) => agent.mode === "primary" && !agent.hidden), [agents]);
  const currentAgentId = session?.agent ?? "";
  const currentAgent = agents.find((agent) => agent.id === currentAgentId);
  const agentLabel = agentDisplayName(currentAgent, currentAgentId || undefined);

  async function chooseAgent(agentId: string) {
    if (switchingAgent) return;
    if (agentId === currentAgentId) {
      setModeOpen(false);
      return;
    }
    setSwitchingAgent(agentId);
    try {
      await api.switchAgent(id, agentId);
      setSession((prev) => (prev ? { ...prev, agent: agentId } : prev));
      setModeOpen(false);
      toast(`Mode: ${agentDisplayName(agents.find((agent) => agent.id === agentId), agentId)}`);
      scheduleTimelineRefresh(200);
    } catch (err: any) {
      toast(err?.message ?? "Could not switch mode");
    } finally {
      setSwitchingAgent(null);
    }
  }

  async function openModelSheet(prefill = "") {
    setModelQuery(prefill);
    setModelOpen(true);
    if (offline || !sessionDir || !isSafeRoot(sessionDir)) return;
    setModelsLoading(true);
    try {
      const list = await api.models(sessionDir);
      if (mountedRef.current) setModels(list);
    } catch (err: any) {
      toast(err?.message ?? "Could not load models");
    } finally {
      if (mountedRef.current) setModelsLoading(false);
    }
  }

  async function chooseModel(model: ModelInfo) {
    if (switchingModel || !model.providerID) return;
    const current = session?.model;
    if (current && current.id === model.id && current.providerID === model.providerID) {
      setModelOpen(false);
      return;
    }
    setSwitchingModel(model.id);
    try {
      await api.switchModel(id, { id: model.id, providerID: model.providerID });
      setSession((prev) => (prev ? { ...prev, model: { id: model.id, providerID: model.providerID } } : prev));
      setModelOpen(false);
      toast(`Model: ${model.name || model.id}`);
      scheduleTimelineRefresh(200);
      void refreshSessionInfo();
    } catch (err: any) {
      toast(err?.message ?? "Could not switch model");
    } finally {
      setSwitchingModel(null);
    }
  }

  function closeAside() {
    sideReqRef.current += 1;
    setSideAnswer(null);
    setSideLoading(null);
  }

  function openViewer() {
    setViewerDraft(previewTargetUrl || previewRaw);
    setViewerOpen(true);
    setFrameNonce((value) => value + 1);
  }

  function applyViewerUrl(raw: string) {
    const normalized = normalizePreviewUrl(raw);
    if (!normalized) {
      toast("Enter a valid http(s) URL");
      return;
    }
    setManualPreview(normalized);
    saveManualPreview(id, normalized);
    const resolved = resolvePreviewTarget(normalized, { connectionUrl: api.base, lanAddresses: pocket?.lanAddresses });
    setViewerDraft(resolved?.url ?? normalized);
    setFrameNonce((value) => value + 1);
  }

  // Built-in commands handled on the phone (the TUI equivalents that make sense in Pocket).
  pocketCommandRef.current = async (name: string, args: string): Promise<boolean> => {
    switch (name) {
      case "btw": {
        if (!args) {
          toast("Usage: /btw <question>");
          return false;
        }
        const req = ++sideReqRef.current;
        setSideAnswer(null);
        setSideLoading(args);
        try {
          const text = await api.aside(id, args);
          if (sideReqRef.current !== req) return true;
          setSideAnswer({ question: args, text: text || "_(no answer)_" });
          setSideLoading(null);
          return true;
        } catch (err: any) {
          if (sideReqRef.current === req) setSideLoading(null);
          toast(err?.message ?? "Side question failed");
          return false;
        }
      }
      case "compact":
        try {
          await api.compactSession(id);
          setBusy(true);
          busySinceRef.current = Date.now();
          toast("Compacting context…");
          scheduleTimelineRefresh(400);
          scheduleUsageRefresh(700);
          return true;
        } catch (err: any) {
          toast(err?.message ?? "Could not compact context");
          return false;
        }
      case "new":
        try {
          if (!sessionDir || !isSafeRoot(sessionDir)) return false;
          const created = await api.createSession(sessionDir);
          navigate({ name: "chatSession", id: created.id });
          return true;
        } catch (err: any) {
          toast(err?.message ?? "Could not start a new chat");
          return false;
        }
      case "rename":
        if (!args) {
          toast("Usage: /rename New title");
          return false;
        }
        try {
          await api.renameSession(id, args);
          setSession((prev) => (prev ? { ...prev, title: args } : prev));
          toast("Renamed");
          void refreshSessionInfo();
          return true;
        } catch (err: any) {
          toast(err?.message ?? "Could not rename this chat");
          return false;
        }
      case "model":
        void openModelSheet(args);
        return true;
      case "copy": {
        const last = [...messagesRef.current]
          .reverse()
          .find(
            (message) =>
              message.type === "assistant" &&
              Array.isArray(message.content) &&
              message.content.some((part) => (part as any).type === "text" && String((part as any).text ?? "").trim()),
          );
        const text = last
          ? (last.content as any[])
              .filter((part) => part.type === "text")
              .map((part) => String(part.text ?? ""))
              .join("\n\n")
              .trim()
          : "";
        if (!text) {
          toast("Nothing to copy yet");
          return true;
        }
        const ok = await copyText(text);
        toast(ok ? "Copied last reply" : "Could not copy to clipboard");
        return true;
      }
      case "context":
        setContextOpen(true);
        return true;
      case "help":
        setCommandsOpen(true);
        return true;
      default:
        return false;
    }
  };

  // Slash-command autocomplete while the draft is just "/something".
  const slashQuery = useMemo(() => {
    const match = /^\/([a-zA-Z0-9_:.-]*)$/.exec(draft);
    return match ? match[1]!.toLowerCase() : null;
  }, [draft]);
  const commandSuggestions = useMemo(() => {
    if (slashQuery === null) return [];
    return allCommands
      .filter((item) => item.name.toLowerCase().includes(slashQuery))
      .sort(
        (a, b) =>
          Number(b.name.toLowerCase().startsWith(slashQuery)) - Number(a.name.toLowerCase().startsWith(slashQuery)),
      )
      .slice(0, 12);
  }, [allCommands, slashQuery]);
  const showCommandMenu = !offline && !error && slashQuery !== null && commandSuggestions.length > 0 && !commandsOpen;

  const knownCompactions = useMemo(() => {
    const map = new Map<string, ChatMessage>();
    for (const message of messages) {
      if (message.type === "compaction") map.set(message.id, message);
    }
    for (const compaction of compactions) map.set(compaction.id, compaction);
    return sortChronological([...map.values()]);
  }, [compactions, messages]);
  const compactionBoundary = useMemo(() => latestCompletedCompaction(knownCompactions), [knownCompactions]);
  const visibleMessages = useMemo(
    () => buildVisibleTimeline(messages, knownCompactions, compactionBoundary, historyExpanded),
    [messages, knownCompactions, compactionBoundary, historyExpanded],
  );
  const hiddenBeforeBoundary = useMemo(() => {
    if (!compactionBoundary) return false;
    const cutoff = messageTime(compactionBoundary);
    return messages.some((message) => message.id !== compactionBoundary.id && messageTime(message) < cutoff);
  }, [messages, compactionBoundary]);
  const completedCompactionCount = useMemo(() => {
    const loadedCount = knownCompactions.filter((message) => compactionStatus(message) === "completed").length;
    return Math.max(loadedCount, usage?.compactionCount ?? 0);
  }, [knownCompactions, usage]);
  const olderCompactionCount = Math.max(0, completedCompactionCount - 1);
  const hasOlder = !!olderCursor;
  const canShowEarlierHistory = !!compactionBoundary && (hasOlder || hiddenBeforeBoundary);
  const forkDirectories = useMemo(
    () =>
      safeProjectDirs([
        sessionDir,
        ...projects.map((project) => project.canonical),
        ...deliverables.map((item) => item.directory),
      ]),
    [deliverables, projects, sessionDir],
  );

  // ---- Live preview: plugin-registered URL > manual override > auto-detected from the conversation.
  const detectedPreview = useMemo(() => {
    const ignore = [api.base, ...(serverInfo?.urls ?? [])];
    return extractPreviewCandidates(visibleMessages, ignore)[0] ?? "";
  }, [api.base, visibleMessages, serverInfo]);
  const previewRaw = manualPreview || pluginPreview?.url || detectedPreview || "";
  const previewTargetUrl = useMemo(() => {
    if (!previewRaw) return "";
    return resolvePreviewTarget(previewRaw, { connectionUrl: api.base, lanAddresses: pocket?.lanAddresses })?.url ?? "";
  }, [previewRaw, api.base, pocket]);
  const pageProtocol = typeof window !== "undefined" ? window.location.protocol : "https:";
  const embeddability = useMemo(
    () => (previewTargetUrl ? canEmbedPreview(previewTargetUrl, pageProtocol) : { embed: false, reason: "invalid" as const }),
    [previewTargetUrl, pageProtocol],
  );
  const previewTitle = pluginPreview?.title || "";

  // Refresh the embedded preview when a turn finishes while the viewer is open.
  useEffect(() => {
    const wasBusy = prevBusyRef.current;
    prevBusyRef.current = busy;
    if (wasBusy && !busy && viewerOpen) setFrameNonce((value) => value + 1);
  }, [busy, viewerOpen]);

  const filteredModels = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    if (!q) return models;
    return models.filter((model) => `${model.name ?? ""} ${model.id} ${model.providerID ?? ""}`.toLowerCase().includes(q));
  }, [models, modelQuery]);

  // Context-window figures.
  const usageWindow = usage?.window;
  const contextLimit = usageWindow?.limit ?? 0;
  const contextUsed = usageWindow?.measured ?? usage?.estimatedTotal ?? 0;
  const contextPct = contextLimit > 0 ? Math.max(0, Math.min(100, Math.round((contextUsed / contextLimit) * 100))) : 0;
  const contextTone = contextPct >= 85 ? "hot" : contextPct >= 65 ? "warm" : "";

  const liveEntries = Object.entries(live).filter(([messageID]) => !messages.some((message) => message.id === messageID));
  const title = session?.title?.trim() || "Chat";
  const project = projectLabel(session?.location?.directory);
  const modelLabel = session?.model?.id || usageWindow?.model?.id || "";

  return (
    <div className="detail-page chat-page">
      <div className="airmail-rail" aria-hidden="true" />
      <header className="detail-bar">
        <button type="button" className="icon-btn bordered" onClick={() => goBack({ name: "chat" })} aria-label="Back">
          <Icon name="back" size={20} />
        </button>
        <div className="detail-title">
          <div className="detail-name">{title}</div>
          <div className="detail-sub">
            {project || "Chat"}
            {busy ? ` · working${busyElapsed > 0 ? ` ${formatDuration(busyElapsed)}` : ""}` : ""}
            {modelLabel ? ` · ${modelLabel}` : ""}
          </div>
        </div>
        {!offline && (
          <div className="chat-header-actions">
            <button
              type="button"
              className="icon-btn bordered"
              onClick={() => navigate({ name: "session", id })}
              aria-label="View files in this chat"
              title="Files in this chat"
            >
              <Icon name="inbox" size={19} />
            </button>
            <button
              type="button"
              className="icon-btn bordered"
              onClick={() => setChatMenuOpen(true)}
              aria-label="Chat actions"
              title="Chat actions"
            >
              <Icon name="more" size={19} />
            </button>
          </div>
        )}
      </header>

      {!offline && !loading && !error && (
        <div className="chat-tools">
          <button
            type="button"
            className="chat-tool-chip mode-chip"
            onClick={() => setModeOpen(true)}
            aria-label={`Mode: ${agentLabel}`}
            title="Switch agent mode"
          >
            <Icon name="sliders" size={14} />
            <span className="chip-text">{agentLabel}</span>
            <Icon name="chevronDown" size={13} />
          </button>
          {previewTargetUrl && (
            <button
              type="button"
              className={`chat-tool-chip live-chip${busy ? " live-busy" : ""}`}
              onClick={openViewer}
              aria-label="Live preview"
              title="Live preview"
            >
              <Icon name="globe" size={14} />
              <span className="chip-text">Live</span>
              <span className="live-dot" aria-hidden="true" />
            </button>
          )}
          {busy && (
            <button
              type="button"
              className="chat-tool-chip force-stop-chip"
              onClick={() => void forceStopTurn()}
              disabled={forcingStop}
              aria-label="Force stop this chat and its background jobs"
              title="Stop the turn, cancel background jobs and drop queued messages"
            >
              {forcingStop ? <span className="spinner" /> : <Icon name="square" size={11} />}
              <span className="chip-text">{forcingStop ? "Stopping…" : "Force stop"}</span>
            </button>
          )}
          <span className="chat-tools-spacer" aria-hidden="true" />
          {contextLimit > 0 && (
            <button
              type="button"
              className="chat-tool-chip context-chip"
              onClick={() => setContextOpen(true)}
              aria-label={`Context window ${contextPct}% used, ${formatTokens(contextUsed)} of ${formatTokens(contextLimit)} tokens`}
              title="Context window"
            >
              <span className="context-bar" aria-hidden="true">
                <span className={`context-fill ${contextTone}`} style={{ width: `${Math.max(contextPct, 2)}%` }} />
              </span>
              <span className="context-label">Context {contextPct}%</span>
              <span className="context-detail">
                {formatTokens(contextUsed)} / {formatTokens(contextLimit)}
              </span>
            </button>
          )}
        </div>
      )}

      {offline ? (
        <div className="chat-offline">
          <EmptyState
            icon="wifiOff"
            title="Chat needs your computer"
            action={
              <button type="button" className="btn btn-primary" onClick={() => navigate({ name: "home" })}>
                <Icon name="inbox" size={18} />
                Open saved files
              </button>
            }
          >
            You're offline. Reconnect to your computer to keep chatting — files saved on this phone are available under Files.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="chat-scroll" ref={scrollRef} onScroll={onScroll}>
            {loading ? (
              <div className="chat-loading">
                <div className="spinner" />
                <span>Loading conversation…</span>
              </div>
            ) : error ? (
              <div className="chat-offline">
                <EmptyState icon="info" title="Couldn't open this chat" action={
                  <button type="button" className="btn btn-secondary" onClick={() => navigate({ name: "chat" })}>
                    <Icon name="back" size={17} />
                    All chats
                  </button>
                }>
                  {error}
                </EmptyState>
              </div>
            ) : (
              <>
                {(canShowEarlierHistory ||
                  (historyExpanded && !!compactionBoundary) ||
                  (!compactionBoundary && hasOlder) ||
                  (historyExpanded && hasOlder)) && (
                  <div className="chat-history-controls">
                    {compactionBoundary && !historyExpanded && canShowEarlierHistory && (
                      <button type="button" className="chat-history-btn" onClick={expandEarlierHistory}>
                        <Icon name="chevronDown" size={14} />
                        Show earlier history
                        {olderCompactionCount > 0
                          ? ` · ${olderCompactionCount} older compaction${olderCompactionCount === 1 ? "" : "s"}`
                          : ""}
                      </button>
                    )}
                    {compactionBoundary && historyExpanded && (
                      <button type="button" className="chat-history-btn" onClick={collapseEarlierHistory}>
                        Hide earlier history
                      </button>
                    )}
                    {(!compactionBoundary || historyExpanded) && hasOlder && (
                      <button
                        type="button"
                        className="chat-history-btn"
                        onClick={() => void loadOlder()}
                        disabled={loadingOlder}
                      >
                        {loadingOlder ? <span className="spinner" /> : <Icon name="chevronDown" size={14} />}
                        {loadingOlder ? "Loading earlier…" : "Load earlier messages"}
                      </button>
                    )}
                  </div>
                )}
                {visibleMessages.length === 0 && liveEntries.length === 0 && !busy && (
                  <div className="chat-empty">
                    <div className="chat-empty-title">Say something.</div>
                    <div className="chat-empty-text">
                      Your agent runs on your computer with access to this project's files.
                    </div>
                    <div className="chat-suggestions">
                      {["Summarize what this project does", "Make a one-page PDF summary", "What files changed recently?"].map(
                        (suggestion) => (
                          <button
                            type="button"
                            key={suggestion}
                            className="chip"
                            onClick={() => setDraft(suggestion)}
                          >
                            {suggestion}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                )}
                {visibleMessages.map((message) => renderTimelineMessage(message, setLightbox))}
                {liveEntries.map(([messageID, text]) => (
                  <div className="chat-row assistant" key={`live-${messageID}`}>
                    <div className="chat-assistant">
                      <MarkdownText text={text} />
                      <span className="chat-stream-caret" aria-hidden="true" />
                    </div>
                  </div>
                ))}
                {busy && liveEntries.length === 0 && (
                  <div className="chat-thinking" role="status">
                    <span className="spinner" />
                    <span>
                      Working…{busyElapsed > 0 ? ` ${formatDuration(busyElapsed)}` : ""}
                    </span>
                    <button
                      type="button"
                      className="chat-force-stop-btn"
                      onClick={() => void forceStopTurn()}
                      disabled={forcingStop}
                    >
                      {forcingStop ? "Stopping…" : "Force stop"}
                    </button>
                  </div>
                )}
                {permissions.map((request) => (
                  <div className="perm-card" key={request.id}>
                    <div className="perm-head">
                      <span className="perm-badge">Needs approval</span>
                      <span className="perm-action">{request.action}</span>
                    </div>
                    {request.message && <div className="perm-message">{request.message}</div>}
                    {request.resources?.length > 0 && (
                      <ul className="perm-resources">
                        {request.resources.slice(0, 6).map((resource, index) => (
                          <li key={index}>{resource}</li>
                        ))}
                        {request.resources.length > 6 && <li>+{request.resources.length - 6} more</li>}
                      </ul>
                    )}
                    <div className="perm-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-small"
                        disabled={replyingPermission === request.id}
                        onClick={() => void replyPermission(request, "once")}
                      >
                        Allow once
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        disabled={replyingPermission === request.id}
                        onClick={() => void replyPermission(request, "always")}
                      >
                        Always
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-small danger-text"
                        disabled={replyingPermission === request.id}
                        onClick={() => void replyPermission(request, "reject")}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                <div className="chat-bottom" />
              </>
            )}
          </div>

          {!error && (
            <footer className="chat-composer">
              {showCommandMenu && (
                <div className="command-menu" role="listbox" aria-label="Commands">
                  {commandSuggestions.map((item) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      key={item.name}
                      className="command-menu-item"
                      onClick={() => applyCommand(item.name)}
                    >
                      <span className="command-menu-name">/{item.name}</span>
                      {item.description && <span className="command-menu-desc">{item.description}</span>}
                    </button>
                  ))}
                </div>
              )}
              {attachments.length > 0 && (
                <div className="composer-attachments" aria-label="Attached files">
                  {attachments.map((item) => (
                    <div className="composer-attachment" key={item.id} title={`${item.name} · ${formatBytes(item.size)}`}>
                      {item.kind === "image" ? (
                        <img src={item.dataUrl} alt={item.name} />
                      ) : (
                        <div className="composer-attachment-file">
                          <Icon name="inbox" size={18} />
                          <span>{item.name}</span>
                        </div>
                      )}
                      <button
                        type="button"
                        className="composer-attachment-remove"
                        onClick={() => setAttachments((prev) => prev.filter((entry) => entry.id !== item.id))}
                        aria-label={`Remove ${item.name}`}
                      >
                        <Icon name="close" size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="composer-row">
                <input
                  ref={fileInputRef}
                  className="composer-file"
                  type="file"
                  multiple
                  tabIndex={-1}
                  aria-label="Attach files"
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    if (files.length > 0) void addFiles(files);
                  }}
                />
                <button
                  type="button"
                  className="composer-slash"
                  onClick={() => setCommandsOpen(true)}
                  aria-label="Commands"
                  title="Slash commands"
                >
                  /
                </button>
                <button
                  type="button"
                  className="composer-slash composer-attach"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach files"
                  title="Attach photos or files"
                  disabled={attaching || offline}
                >
                  {attaching ? <span className="spinner" /> : <Icon name="paperclip" size={18} />}
                </button>
                <textarea
                  ref={composerRef}
                  className="composer-input"
                  rows={1}
                  enterKeyHint="enter"
                  placeholder={busy ? "Add a follow-up while it works…" : "Message or /command…"}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={onComposerKeyDown}
                  onPaste={onComposerPaste}
                  aria-label="Message"
                  title="Enter adds a new line · Ctrl/Cmd+Enter sends · paste images or files to attach"
                />
                {busy && (
                  <button type="button" className="btn btn-secondary btn-icon composer-btn" onClick={() => void stopTurn()} disabled={stopping} aria-label="Stop">
                    {stopping ? <span className="spinner" /> : <Icon name="square" size={16} />}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-icon composer-btn"
                  onClick={() => void sendPrompt()}
                  disabled={(!draft.trim() && attachments.length === 0) || sending || attaching}
                  aria-label="Send message"
                >
                  {sending ? <span className="spinner spinner-light" /> : <Icon name="arrowUp" size={20} />}
                </button>
              </div>
            </footer>
          )}
        </>
      )}

      <Sheet open={modeOpen} title="Mode" onClose={() => setModeOpen(false)}>
        {primaryAgents.length === 0 ? (
          <div className="command-empty">No modes available for this project.</div>
        ) : (
          <div className="mode-list" role="listbox" aria-label="Agent mode">
            {primaryAgents.map((agent) => {
              const active = agent.id === currentAgentId;
              const label = agentDisplayName(agent, agent.id);
              return (
                <button
                  type="button"
                  key={agent.id}
                  role="option"
                  aria-selected={active}
                  className={`mode-option${active ? " active" : ""}`}
                  disabled={!!switchingAgent}
                  onClick={() => void chooseAgent(agent.id)}
                >
                  <span className="mode-option-top">
                    <span className="mode-option-name">{label}</span>
                    {label.toLowerCase() !== agent.id.toLowerCase() && <span className="mode-option-id">{agent.id}</span>}
                    {switchingAgent === agent.id ? <span className="spinner" /> : active ? <Icon name="check" size={16} /> : null}
                  </span>
                  {agent.description && <span className="mode-option-desc">{agent.description}</span>}
                </button>
              );
            })}
          </div>
        )}
        <p className="sheet-hint">
          Changes the agent mode for this chat. Build edits files and runs tools; Plan only reads and proposes.
        </p>
      </Sheet>

      <Sheet open={commandsOpen} title="Commands" onClose={() => setCommandsOpen(false)}>
        {allCommands.length === 0 ? (
          <div className="command-empty">No slash commands found for this project.</div>
        ) : (
          <div className="command-list" role="listbox" aria-label="Slash commands">
            {allCommands.map((item) => (
              <button type="button" key={item.name} className="command-sheet-item" onClick={() => applyCommand(item.name)}>
                <span className="command-sheet-name">/{item.name}</span>
                {item.description && <span className="command-sheet-desc">{item.description}</span>}
              </button>
            ))}
          </div>
        )}
        <p className="sheet-hint">
          Type / in the message box to pick a command, add arguments after it (e.g. /btw what changed? or /review main), then tap
          send. Built-in OpenCode commands and project commands are both listed here.
        </p>
      </Sheet>

      <Sheet open={contextOpen} title="Context window" onClose={() => setContextOpen(false)}>
        {contextLimit > 0 ? (
          <div className="ctx-sheet">
            <div className="ctx-summary">
              <div className="ctx-summary-top">
                <span className="ctx-big">{contextPct}%</span>
                <span className="ctx-count">
                  {formatTokens(contextUsed)} / {formatTokens(contextLimit)} tokens
                </span>
              </div>
              <div className="ctx-meter" aria-hidden="true">
                <span className={`context-fill ${contextTone}`} style={{ width: `${Math.max(contextPct, 1)}%` }} />
              </div>
            </div>
            <div className="ctx-grid">
              <div>
                <span>Measured</span>
                <span>{formatTokens(usageWindow?.measured)}</span>
              </div>
              {usage?.estimatedTotal !== undefined && (
                <div>
                  <span>Estimated total</span>
                  <span>{formatTokens(usage.estimatedTotal)}</span>
                </div>
              )}
              {usageWindow?.compactionTrigger !== undefined && (
                <div>
                  <span>Auto-compact at</span>
                  <span>{formatTokens(usageWindow.compactionTrigger)}</span>
                </div>
              )}
              {usageWindow?.reserve !== undefined && (
                <div>
                  <span>Reserve</span>
                  <span>{formatTokens(usageWindow.reserve)}</span>
                </div>
              )}
              {usageWindow?.lastOutput !== undefined && (
                <div>
                  <span>Last output</span>
                  <span>{formatTokens(usageWindow.lastOutput)}</span>
                </div>
              )}
              {usageWindow?.lastReasoning !== undefined && (
                <div>
                  <span>Last reasoning</span>
                  <span>{formatTokens(usageWindow.lastReasoning)}</span>
                </div>
              )}
              {usage?.cache?.last && (
                <div>
                  <span>Cache read / write</span>
                  <span>
                    {formatTokens(usage.cache.last.cacheRead)} / {formatTokens(usage.cache.last.cacheWrite)}
                  </span>
                </div>
              )}
              {typeof usage?.compactionCount === "number" && (
                <div>
                  <span>Compaction history</span>
                  <span>{usage.compactionCount}</span>
                </div>
              )}
            </div>
            <p className="sheet-hint">
              Live estimate reported by the OpenCode server for this chat. Compaction history counts past summaries — only the
              latest summary + active messages count toward the current context tokens. OpenCode compacts automatically near
              the limit.
            </p>
          </div>
        ) : (
          <div className="command-empty">Context usage isn’t available for this chat yet.</div>
        )}
      </Sheet>

      <Sheet open={!!sideLoading || !!sideAnswer} title="/btw" onClose={closeAside}>
        {sideLoading ? (
          <div className="aside-loading">
            <span className="spinner" />
            <span>Asking from this chat's context…</span>
          </div>
        ) : sideAnswer ? (
          <div className="aside-answer">
            <div className="aside-question">{sideAnswer.question}</div>
            <div className="aside-body">
              <MarkdownText text={sideAnswer.text} />
            </div>
            <div className="panel-actions">
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={async () => {
                  const ok = await copyText(sideAnswer.text);
                  toast(ok ? "Copied" : "Could not copy to clipboard");
                }}
              >
                <Icon name="copy" size={15} />
                Copy answer
              </button>
              <button type="button" className="btn btn-primary btn-small" onClick={closeAside}>
                Done
              </button>
            </div>
            <p className="sheet-hint">Side answers use this chat's context but are not added to the conversation.</p>
          </div>
        ) : null}
      </Sheet>

      <Sheet open={modelOpen} title="Model" onClose={() => setModelOpen(false)}>
        <div className="model-sheet">
          <input
            className="field-input model-search"
            type="search"
            placeholder="Search models…"
            value={modelQuery}
            onChange={(event) => setModelQuery(event.target.value)}
            aria-label="Search models"
          />
          {modelsLoading && models.length === 0 ? (
            <div className="aside-loading">
              <span className="spinner" />
              <span>Loading models…</span>
            </div>
          ) : (
            <div className="model-list" role="listbox" aria-label="Models">
              {filteredModels.map((model) => {
                const active = session?.model?.id === model.id && session?.model?.providerID === model.providerID;
                const label = model.name || model.id;
                return (
                  <button
                    type="button"
                    key={`${model.providerID}/${model.id}`}
                    role="option"
                    aria-selected={active}
                    className={`model-option${active ? " active" : ""}`}
                    disabled={!!switchingModel}
                    onClick={() => void chooseModel(model)}
                  >
                    <span className="model-option-top">
                      <span className="model-option-name">{label}</span>
                      {switchingModel === model.id ? <span className="spinner" /> : active ? <Icon name="check" size={16} /> : null}
                    </span>
                    <span className="model-option-meta">
                      {model.providerID}
                      {model.id !== label ? ` · ${model.id}` : ""}
                    </span>
                  </button>
                );
              })}
              {!modelsLoading && filteredModels.length === 0 && (
                <div className="command-empty">No models match “{modelQuery}”.</div>
              )}
            </div>
          )}
          <p className="sheet-hint">Switches the model for this chat — the same model list OpenCode uses.</p>
        </div>
      </Sheet>

      <Sheet open={chatMenuOpen} title="Chat actions" onClose={() => setChatMenuOpen(false)}>
        {compactionBoundary && (
          <SheetAction
            icon="fork"
            label="Fork from latest compaction"
            hint="Latest summary + messages after it; pick the chat's folder"
            onClick={() => {
              setChatMenuOpen(false);
              setForkError(null);
              setForkMode("compaction");
            }}
          />
        )}
        <SheetAction
          icon="fork"
          label={compactionBoundary ? "Fork entire chat" : "Fork chat"}
          hint="Copy history to a new chat; pick the chat's folder"
          onClick={() => {
            setChatMenuOpen(false);
            setForkError(null);
            setForkMode("full");
          }}
        />
        <SheetAction
          icon="arrowRight"
          label="Move chat"
          hint="Move this chat to another project folder; keeps its history"
          onClick={() => {
            setChatMenuOpen(false);
            setForkError(null);
            setForkMode("move");
          }}
        />
        <SheetAction
          icon="trash"
          label="Delete chat"
          hint="Delete on your computer; files stay untouched"
          danger
          onClick={() => void deleteChat()}
        />
        <p className="sheet-hint">
          Fork copies a chat (into the same or another folder). Move relocates this chat itself, keeping full history — no old
          copy stays behind. Forked chats are child sessions — deleting a chat also deletes its forked chats. Deleting never
          removes files from disk.
        </p>
      </Sheet>

      <ForkChatSheet
        open={!!forkMode}
        mode={forkMode ?? "full"}
        sourceDirectory={sessionDir}
        directories={forkDirectories}
        busy={forking || movingChat}
        error={forkError}
        onClose={() => {
          if (forking || movingChat) return;
          setForkMode(null);
          setForkError(null);
        }}
        onFork={(directory) => {
          if (forkMode === "move") void moveChat(directory);
          else void forkChat(forkMode === "full", directory);
        }}
      />

      {lightbox && (
        <div
          className="chat-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Attached photo"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="chat-lightbox-close"
            onClick={() => setLightbox(null)}
            aria-label="Close photo"
          >
            <Icon name="close" size={20} />
          </button>
          <img src={lightbox} alt="Attached photo" onClick={(event) => event.stopPropagation()} />
        </div>
      )}

      {viewerOpen && previewTargetUrl && (
        <div className="preview-viewer" role="dialog" aria-label="Live preview">
          <header className="pv-bar">
            <button
              type="button"
              className="icon-btn bordered pv-icon"
              onClick={() => setViewerOpen(false)}
              aria-label="Back to chat"
            >
              <Icon name="back" size={20} />
            </button>
            <form
              className="pv-urlform"
              onSubmit={(event) => {
                event.preventDefault();
                applyViewerUrl(viewerDraft);
              }}
            >
              <input
                className="pv-url"
                value={viewerDraft}
                onChange={(event) => setViewerDraft(event.target.value)}
                placeholder="http://localhost:5173"
                inputMode="url"
                enterKeyHint="go"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label="Preview URL"
              />
            </form>
            <button
              type="button"
              className="icon-btn bordered pv-icon"
              onClick={() => setFrameNonce((value) => value + 1)}
              aria-label="Reload preview"
              title="Reload"
            >
              <Icon name="refresh" size={18} />
            </button>
            <a
              className="icon-btn bordered pv-icon"
              href={previewTargetUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in browser"
              title="Open in browser"
            >
              <Icon name="external" size={18} />
            </a>
          </header>
          <div className="pv-status">
            <span className={`pv-status-dot${busy ? " busy" : ""}`} aria-hidden="true" />
            <span className="pv-status-text">
              {busy
                ? "Agent is working — preview refreshes when the turn ends"
                : embeddability.embed
                  ? "Live preview · refreshes when a turn ends"
                  : "Live page — open in a browser tab"}
            </span>
            {previewTitle && <span className="pv-title">{previewTitle}</span>}
          </div>
          {embeddability.embed ? (
            <iframe
              key={`${previewTargetUrl}-${frameNonce}`}
              src={withPreviewNonce(previewTargetUrl, frameNonce)}
              title="Live preview"
              className="pv-frame"
              allow="clipboard-read; clipboard-write"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="pv-fallback">
              <span className="pv-fallback-icon">
                <Icon name="globe" size={34} />
              </span>
              <h3 className="pv-fallback-title">Your live page is ready to open</h3>
              {embeddability.reason === "mixed-content" ? (
                <p className="pv-fallback-text">
                  Pocket is served over HTTPS while the dev server is on plain HTTP, so browsers block showing it inside the app.
                  Open it in a browser tab instead — it stays live and reloads as your agent edits.
                </p>
              ) : (
                <p className="pv-fallback-text">This URL can't be shown inside the app. Open it in a browser tab instead.</p>
              )}
              <div className="pv-fallback-url">{previewTargetUrl}</div>
              <div className="pv-fallback-actions">
                <a className="btn btn-primary" href={previewTargetUrl} target="_blank" rel="noopener noreferrer">
                  <Icon name="external" size={18} />
                  Open in browser
                </a>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const ok = await copyText(previewTargetUrl);
                    toast(ok ? "Link copied" : "Could not copy link");
                  }}
                >
                  <Icon name="copy" size={16} />
                  Copy link
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setFrameNonce((value) => value + 1)}>
                  <Icon name="refresh" size={17} />
                  Retry
                </button>
              </div>
              <p className="pv-note">
                If it doesn't load, make sure your phone is on the same Wi-Fi as your computer and the dev server listens on 0.0.0.0
                (e.g. <code>npm run dev -- --host</code>). For previews that work anywhere — and inside Pocket itself — use an HTTPS
                URL (for example an OpenTunnel address, which Pocket creates automatically when one is available).
              </p>
              {pluginPreview?.url && manualPreview && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setManualPreview("");
                    saveManualPreview(id, "");
                    const target = pluginPreview.url ?? "";
                    const resolved = resolvePreviewTarget(target, {
                      connectionUrl: api.base,
                      lanAddresses: pocket?.lanAddresses,
                    });
                    setViewerDraft(resolved?.url ?? target);
                    setFrameNonce((value) => value + 1);
                  }}
                >
                  Reset to the agent's URL
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Message rendering                                                          */
/* -------------------------------------------------------------------------- */

function MarkdownText({ text }: { text: string }) {
  const html = useMemo(() => {
    let rendered = "";
    try {
      const result = marked.parse(text, { gfm: true, breaks: true, async: false });
      rendered = typeof result === "string" ? result : "";
    } catch {
      rendered = "";
    }
    return DOMPurify.sanitize(rendered, { USE_PROFILES: { html: true } });
  }, [text]);
  return <div className="prose chat-md" dangerouslySetInnerHTML={{ __html: html }} />;
}

function summarizeToolInput(input: unknown): string {
  if (!input || typeof input !== "object") return "";
  const record = input as Record<string, unknown>;
  const keys = ["description", "command", "path", "filePath", "file_path", "url", "query", "pattern", "prompt", "code"];
  let value: string | undefined;
  for (const key of keys) {
    if (typeof record[key] === "string" && (record[key] as string).trim()) {
      value = record[key] as string;
      break;
    }
  }
  if (!value) return "";
  const oneLine = value.replace(/\s+/g, " ").trim();
  return oneLine.length > 72 ? `${oneLine.slice(0, 71)}…` : oneLine;
}

function toolOutputText(state: Record<string, unknown> | undefined): string {
  if (!state) return "";
  if (typeof state.content === "string") return state.content.slice(0, 4000);
  if (Array.isArray(state.content)) {
    return state.content
      .map((entry: any) => (entry && entry.type === "text" ? String(entry.text ?? "") : ""))
      .filter(Boolean)
      .join("\n")
      .slice(0, 4000);
  }
  return "";
}

function ToolCard({ part }: { part: ChatPart }) {
  const record = part as Record<string, any>;
  const name = String(record.name ?? "tool");
  const state: Record<string, any> = record.state ?? {};
  const status = String(state.status ?? "running");
  const input = state.input ?? {};
  const brief = summarizeToolInput(input);
  const output = toolOutputText(state);
  const errorText =
    state.error === undefined
      ? ""
      : typeof state.error === "string"
        ? state.error
        : String(state.error?.message ?? JSON.stringify(state.error));
  return (
    <details className={`chat-tool status-${status}`}>
      <summary>
        <span className="chat-tool-dot" aria-hidden="true" />
        <span className="chat-tool-name">{name}</span>
        {brief && <span className="chat-tool-brief">{brief}</span>}
        <span className="chat-tool-status">{status}</span>
      </summary>
      <div className="chat-tool-body">
        {input && Object.keys(input).length > 0 && (
          <>
            <div className="chat-tool-label">Input</div>
            <pre className="chat-tool-pre">{JSON.stringify(input, null, 2).slice(0, 4000)}</pre>
          </>
        )}
        {output && (
          <>
            <div className="chat-tool-label">Output</div>
            <pre className="chat-tool-pre">{output}</pre>
          </>
        )}
        {errorText && (
          <>
            <div className="chat-tool-label">Error</div>
            <pre className="chat-tool-pre error">{errorText.slice(0, 2000)}</pre>
          </>
        )}
      </div>
    </details>
  );
}

function errorMessageText(error: unknown): string {
  if (!error) return "";
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const record = error as Record<string, any>;
    const value = record.message ?? record.error ?? record.type;
    if (typeof value === "string") return value;
  }
  return "";
}

function CompactionCard({ message }: { message: ChatMessage }) {
  const status = compactionStatus(message);
  const reason = typeof message.reason === "string" && message.reason ? message.reason : "auto";
  const summary = typeof message.summary === "string" ? message.summary.trim() : "";
  const failure = status === "failed" ? errorMessageText(message.error) : "";
  const label = status === "running" ? "Compacting context" : status === "failed" ? "Compaction failed" : "Context compacted";
  return (
    <div className={`chat-compaction status-${status}`}>
      <div className="chat-compaction-head">
        <span className="chat-compaction-badge">
          {status === "running" && <span className="spinner" />}
          {label}
        </span>
        <span className="meta-chip">{reason === "manual" ? "manual" : "auto"}</span>
        {message.time?.created && <span className="chat-compaction-time">{timeAgo(message.time.created)}</span>}
      </div>
      {status === "failed" ? (
        <div className="chat-compaction-note">{failure || "The context summary could not be generated."}</div>
      ) : status === "running" ? (
        <div className="chat-compaction-note">Summarising earlier messages…</div>
      ) : summary ? (
        <details className="chat-compaction-details">
          <summary>Show summary</summary>
          <div className="chat-compaction-summary">
            <MarkdownText text={summary} />
          </div>
        </details>
      ) : (
        <div className="chat-compaction-note">No summary text was saved for this compaction.</div>
      )}
    </div>
  );
}

function attachmentDataUrl(file: ChatAttachment | undefined): string | null {
  if (!file || !file.data || !file.mime) return null;
  const data = String(file.data);
  return data.startsWith("data:") ? data : `data:${String(file.mime)};base64,${data}`;
}

function attachmentImageSrc(file: ChatAttachment | undefined): string | null {
  if (!file || typeof file.mime !== "string" || !file.mime.startsWith("image/")) return null;
  return attachmentDataUrl(file);
}

function renderTimelineMessage(message: ChatMessage, onOpenImage?: (src: string) => void) {
  if (message.type === "user") {
    const files = Array.isArray(message.files) ? message.files : [];
    if (!message.text && files.length === 0) return null;
    return (
      <div className="chat-row user" key={message.id}>
        <div className="chat-bubble user">
          {files.length > 0 && (
            <div className="chat-user-files">
              {files.map((file, index) => {
                const src = attachmentImageSrc(file);
                if (src) {
                  return (
                    <button
                      type="button"
                      className="chat-user-image"
                      key={index}
                      onClick={() => onOpenImage?.(src)}
                      aria-label={`View photo${file.name ? ` ${file.name}` : ""}`}
                    >
                      <img src={src} alt={file.name || "Attached photo"} loading="lazy" />
                    </button>
                  );
                }
                const fileHref = attachmentDataUrl(file);
                if (fileHref) {
                  return (
                    <a
                      className="chat-user-file"
                      key={index}
                      href={fileHref}
                      download={file.name || "attachment"}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Download attachment"
                    >
                      <Icon name="inbox" size={13} />
                      {file.name || file.mime || "file"}
                    </a>
                  );
                }
                return (
                  <span className="chat-user-file" key={index}>
                    <Icon name="inbox" size={13} />
                    {file.name || file.mime || "file"}
                  </span>
                );
              })}
            </div>
          )}
          {message.text && <div className="chat-user-text">{message.text}</div>}
        </div>
      </div>
    );
  }
  if (message.type === "assistant") {
    const parts = Array.isArray(message.content) ? message.content : [];
    const visible = parts.filter(
      (part) =>
        (part.type === "text" && String((part as any).text ?? "").trim()) ||
        (part.type === "reasoning" && String((part as any).text ?? "").trim()) ||
        part.type === "tool",
    );
    if (visible.length === 0) return null;
    return (
      <div className="chat-row assistant" key={message.id}>
        <div className="chat-assistant">
          {parts.map((part, index) => {
            if (part.type === "reasoning") {
              const text = String((part as any).text ?? "");
              if (!text.trim()) return null;
              return (
                <details className="chat-reasoning" key={index}>
                  <summary>Thinking</summary>
                  <div className="chat-reasoning-text">{text}</div>
                </details>
              );
            }
            if (part.type === "tool") return <ToolCard part={part} key={index} />;
            if (part.type === "text") {
              const text = String((part as any).text ?? "");
              if (!text.trim()) return null;
              return <MarkdownText text={text} key={index} />;
            }
            return null;
          })}
        </div>
      </div>
    );
  }
  if (message.type === "compaction") {
    return <CompactionCard message={message} key={message.id} />;
  }
  if (message.type === "agent-switched") {
    const agent = typeof (message as any).agent === "string" ? String((message as any).agent) : "";
    return (
      <div className="chat-notice" key={message.id}>
        {agent ? `Switched to ${agent}` : "Switched mode"}
      </div>
    );
  }
  return null;
}
