import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import DOMPurify from "dompurify";
import { marked } from "marked";
import { useApp } from "../state";
import { Shell } from "../components/Shell";
import { EmptyState } from "../components/FileCard";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/Sheet";
import { baseName, formatDateTime, timeAgo, toPosix } from "../lib/kinds";
import { goBack, navigate } from "../lib/router";
import { isSafeRoot, safeProjectDirs } from "../lib/safety";
import type { ChatMessage, ChatPart, PermissionRequest, SessionInfo } from "../lib/types";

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
];

/* -------------------------------------------------------------------------- */
/* Chat list                                                                  */
/* -------------------------------------------------------------------------- */

export function ChatListPage() {
  const { api, offline, projects, deliverables } = useApp();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);

  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      if (offline) {
        setLoading(false);
        return;
      }
      if (!options?.silent) setLoading(true);
      try {
        const list = (await api.sessions(40)).filter(
          (session) => !!session.location?.directory && isSafeRoot(session.location.directory),
        );
        setSessions(list);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((session) => {
      const hay = `${session.title ?? ""} ${session.location?.directory ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sessions, query]);

  const directories = useMemo(() => {
    const fromProjects = projects.map((project) => project.canonical);
    const fromDeliverables = deliverables.map((item) => item.directory);
    return safeProjectDirs([...fromProjects, ...fromDeliverables]);
  }, [projects, deliverables]);

  return (
    <Shell active="chat">
      <div className="masthead">
        <div className="masthead-row">
          <h1 className="masthead-title">Chat</h1>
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

          <div className="section-head">
            <h2 className="section-title">Recent</h2>
            <span className="section-rule" aria-hidden="true" />
            <span className="section-count">{filtered.length} conversation{filtered.length === 1 ? "" : "s"}</span>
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
          ) : filtered.length === 0 ? (
            <EmptyState
              icon="chat"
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
              {query ? `Nothing matches “${query}”.` : "Start a conversation with your agent — it runs on your computer with the same sessions as the OpenCode app."}
            </EmptyState>
          ) : (
            <div className="manifest">
              {filtered.map((session) => {
                const busy = isBusySession(session);
                return (
                  <button
                    type="button"
                    className="row-btn chat-session-row"
                    key={session.id}
                    onClick={() => navigate({ name: "chatSession", id: session.id })}
                  >
                    <span className={`row-tile chat-tile${busy ? " busy" : ""}`}>
                      <Icon name="chat" size={20} />
                    </span>
                    <span className="row-main">
                      <span className="row-title">{session.title?.trim() || "Untitled chat"}</span>
                      <span className="row-sub">
                        {projectLabel(session.location?.directory) || "Project"}
                        {session.model?.id ? ` · ${session.model.id}` : ""}
                      </span>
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
                      <Icon name="chevronRight" size={18} className="row-chevron" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <NewChatSheet
            open={newChatOpen}
            onClose={() => setNewChatOpen(false)}
            directories={directories}
            onCreate={async (directory, text) => {
              const session = await api.createSession(directory);
              if (text.trim()) {
                // Let the session page send the first prompt so errors surface there with the composer.
                sessionStorage.setItem(`pocket:draft:${session.id}`, text);
              }
              setNewChatOpen(false);
              navigate({ name: "chatSession", id: session.id });
            }}
          />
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
  onCreate: (directory: string, text: string) => Promise<void>;
}) {
  const { toast } = useApp();
  const [directory, setDirectory] = useState(directories[0] ?? "");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && !directories.includes(directory)) setDirectory(directories[0] ?? "");
  }, [open, directories, directory]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    if (!directory) {
      setError("Open a project in OpenCode first, then start a chat here.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreate(directory, text);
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
    <Sheet open={open} title="New chat" onClose={onClose}>
      <form className="sheet-form" onSubmit={submit}>
        <div className="field">
          <span className="field-label">Project</span>
          {directories.length === 0 ? (
            <div className="field-input static muted">No safe project folders found yet</div>
          ) : (
            <div className="project-options" role="listbox" aria-label="Choose project">
              {directories.map((dir) => (
                <button
                  type="button"
                  key={dir}
                  role="option"
                  aria-selected={directory === dir}
                  className={`project-option${directory === dir ? " active" : ""}`}
                  onClick={() => setDirectory(dir)}
                >
                  <span className="project-option-name">{projectLabel(dir)}</span>
                  <span className="project-option-path">{dir}</span>
                </button>
              ))}
            </div>
          )}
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
      </form>
    </Sheet>
  );
}

/* -------------------------------------------------------------------------- */
/* Chat session                                                               */
/* -------------------------------------------------------------------------- */

export function ChatSessionPage({ id }: { id: string }) {
  const { api, offline, toast, refresh } = useApp();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [replyingPermission, setReplyingPermission] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [live, setLive] = useState<Record<string, string>>({});
  const [liveNonce, setLiveNonce] = useState(0);

  const liveRef = useRef<Record<string, string>>({});
  const liveFlushTimer = useRef<number | undefined>(undefined);
  const timelineTimer = useRef<number | undefined>(undefined);
  const messagesRef = useRef<ChatMessage[]>([]);
  const mountedRef = useRef(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const firstPromptSentRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const refreshSessionInfo = useCallback(async () => {
    if (offline) return;
    try {
      const info = await api.session(id);
      if (mountedRef.current) setSession(info);
    } catch {
      // ignore
    }
  }, [api, id, offline]);

  const refreshTimeline = useCallback(async () => {
    if (offline) return;
    try {
      const page = await api.messages(id, { limit: 150, order: "desc" });
      const ordered = [...page.data].reverse();
      if (!mountedRef.current) return;
      setMessages(ordered);
      setError(null);
      const ids = new Set(ordered.map((message) => message.id));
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
      if (mountedRef.current && err?.status === 404) setError("This chat no longer exists.");
    }
  }, [api, id, offline]);

  const scheduleTimelineRefresh = useCallback(
    (delay = 150) => {
      if (timelineTimer.current) window.clearTimeout(timelineTimer.current);
      timelineTimer.current = window.setTimeout(() => void refreshTimeline(), delay);
    },
    [refreshTimeline],
  );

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
    if (offline) {
      setLoading(false);
      return () => {
        mountedRef.current = false;
      };
    }
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const info = await api.session(id);
        if (!info.location?.directory || !isSafeRoot(info.location.directory)) {
          if (mountedRef.current) {
            setBlocked(true);
            setError("This chat is outside Pocket's allowed project folders (drive root, home or system folders are blocked).");
            setLoading(false);
          }
          return;
        }
        const [page, pending] = await Promise.all([
          api.messages(id, { limit: 150, order: "desc" }),
          api.sessionPermissions(id).catch(() => [] as PermissionRequest[]),
        ]);
        if (!mountedRef.current) return;
        setSession(info);
        setMessages([...page.data].reverse());
        setPermissions(pending);
        setBusy(isBusySession(info));
      } catch (err: any) {
        if (mountedRef.current) setError(err?.status === 404 ? "This chat no longer exists." : err?.message ?? "Could not load this chat");
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    })();
    return () => {
      mountedRef.current = false;
    };
  }, [api, id, offline]);

  // First message handed over from "New chat".
  useEffect(() => {
    if (offline || blocked || loading || firstPromptSentRef.current) return;
    const key = `pocket:draft:${id}`;
    const pending = sessionStorage.getItem(key);
    if (!pending) return;
    firstPromptSentRef.current = true;
    sessionStorage.removeItem(key);
    void (async () => {
      try {
        setBusy(true);
        await api.prompt(id, pending);
        scheduleTimelineRefresh(200);
      } catch (err: any) {
        toast(err?.message ?? "Could not send message");
        setDraft(pending);
      }
    })();
  }, [api, id, loading, offline, blocked, scheduleTimelineRefresh, toast]);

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
                setBusy(true);
                scheduleTimelineRefresh(120);
                break;
              case "session.execution.succeeded":
              case "session.execution.failed":
              case "session.execution.interrupted":
                setBusy(false);
                liveRef.current = {};
                setLive({});
                scheduleTimelineRefresh(180);
                void refreshSessionInfo();
                if (type === "session.execution.failed") toast("Turn failed — open the chat to see details");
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
      setBusy((prev) => (prev === value ? prev : value));
    };

    void connect();
    return () => {
      stopped = true;
      controller.abort();
      if (retry) window.clearTimeout(retry);
      if (timelineTimer.current) window.clearTimeout(timelineTimer.current);
      if (liveFlushTimer.current) window.clearTimeout(liveFlushTimer.current);
    };
  }, [api, id, offline, blocked, refreshSessionInfo, scheduleTimelineRefresh, toast]);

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

  const sendPrompt = useCallback(async () => {
    const text = draft.trim();
    if (!text || sending || offline) return;
    setSending(true);
    setDraft("");
    stickRef.current = true;
    try {
      setBusy(true);
      await api.prompt(id, text);
      scheduleTimelineRefresh(180);
    } catch (err: any) {
      setDraft(text);
      toast(err?.message ?? "Could not send message");
    } finally {
      setSending(false);
    }
  }, [api, draft, id, offline, scheduleTimelineRefresh, sending, toast]);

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
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendPrompt();
    }
  }

  const liveEntries = Object.entries(live).filter(([messageID]) => !messages.some((message) => message.id === messageID));
  const title = session?.title?.trim() || "Chat";
  const project = projectLabel(session?.location?.directory);
  const modelLabel = session?.model?.id ? session.model.id : "";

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
            {busy ? " · working" : ""}
            {modelLabel ? ` · ${modelLabel}` : ""}
          </div>
        </div>
        {!offline && (
          <button
            type="button"
            className="icon-btn bordered"
            onClick={() => navigate({ name: "session", id })}
            aria-label="View files in this chat"
            title="Files in this chat"
          >
            <Icon name="inbox" size={19} />
          </button>
        )}
      </header>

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
                {messages.length === 0 && liveEntries.length === 0 && !busy && (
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
                {messages.map(renderTimelineMessage)}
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
                    Working…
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
            <textarea
              className="composer-input"
              rows={1}
              placeholder={busy ? "Add a follow-up while it works…" : "Message your agent…"}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onComposerKeyDown}
              aria-label="Message"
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
              disabled={!draft.trim() || sending}
              aria-label="Send message"
            >
              {sending ? <span className="spinner spinner-light" /> : <Icon name="arrowUp" size={20} />}
            </button>
          </footer>
          )}
        </>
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

function renderTimelineMessage(message: ChatMessage) {
  if (message.type === "user") {
    if (!message.text) return null;
    return (
      <div className="chat-row user" key={message.id}>
        <div className="chat-bubble user">
          <div className="chat-user-text">{message.text}</div>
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
  if (message.type === "agent-switched") {
    return (
      <div className="chat-notice" key={message.id}>
        Switched agent
      </div>
    );
  }
  return null;
}
