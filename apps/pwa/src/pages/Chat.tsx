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
import type {
  AgentInfo,
  ChatMessage,
  ChatPart,
  CommandInfo,
  ContextUsage,
  PermissionRequest,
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
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [commands, setCommands] = useState<CommandInfo[]>([]);
  const [usage, setUsage] = useState<ContextUsage | null>(null);
  const [modeOpen, setModeOpen] = useState(false);
  const [commandsOpen, setCommandsOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [switchingAgent, setSwitchingAgent] = useState<string | null>(null);

  const liveRef = useRef<Record<string, string>>({});
  const liveFlushTimer = useRef<number | undefined>(undefined);
  const timelineTimer = useRef<number | undefined>(undefined);
  const usageTimer = useRef<number | undefined>(undefined);
  const commandsRef = useRef<CommandInfo[]>([]);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const mountedRef = useRef(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const firstPromptSentRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    commandsRef.current = commands;
  }, [commands]);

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
        void api
          .contextUsage(id)
          .then((next) => {
            if (mountedRef.current && next) setUsage(next);
          })
          .catch(() => {});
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
                break;
              case "session.compaction.ended":
              case "session.compaction.failed":
                scheduleUsageRefresh(250);
                scheduleTimelineRefresh(220);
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
      if (usageTimer.current) window.clearTimeout(usageTimer.current);
      if (liveFlushTimer.current) window.clearTimeout(liveFlushTimer.current);
    };
  }, [api, id, offline, blocked, refreshSessionInfo, scheduleTimelineRefresh, scheduleUsageRefresh, toast]);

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

  const sendPrompt = useCallback(async () => {
    const text = draft.trim();
    if (!text || sending || offline) return;
    setSending(true);
    setDraft("");
    stickRef.current = true;
    const ok = await deliverText(text);
    if (!ok) setDraft(text);
    setSending(false);
  }, [deliverText, draft, offline, sending]);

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

  // Slash-command autocomplete while the draft is just "/something".
  const slashQuery = useMemo(() => {
    const match = /^\/([a-zA-Z0-9_:.-]*)$/.exec(draft);
    return match ? match[1]!.toLowerCase() : null;
  }, [draft]);
  const commandSuggestions = useMemo(() => {
    if (slashQuery === null) return [];
    return commands.filter((item) => item.name.toLowerCase().includes(slashQuery)).slice(0, 8);
  }, [commands, slashQuery]);
  const showCommandMenu = !offline && !error && slashQuery !== null && commandSuggestions.length > 0 && !commandsOpen;

  // Context-window figures.
  const usageWindow = usage?.window;
  const contextLimit = usageWindow?.limit ?? 0;
  const contextUsed = usageWindow?.measured ?? usage?.estimatedTotal ?? 0;
  const contextPct = contextLimit > 0 ? Math.max(0, Math.min(100, Math.round((contextUsed / contextLimit) * 100))) : 0;
  const contextTone = contextPct >= 85 ? "hot" : contextPct >= 65 ? "warm" : "";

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
            <>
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
              <footer className="chat-composer">
                <button
                  type="button"
                  className="composer-slash"
                  onClick={() => setCommandsOpen(true)}
                  aria-label="Commands"
                  title="Slash commands"
                >
                  /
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
                  aria-label="Message"
                  title="Enter adds a new line · Ctrl/Cmd+Enter sends"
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
            </>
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
        {commands.length === 0 ? (
          <div className="command-empty">No slash commands found for this project.</div>
        ) : (
          <div className="command-list" role="listbox" aria-label="Slash commands">
            {commands.map((item) => (
              <button type="button" key={item.name} className="command-sheet-item" onClick={() => applyCommand(item.name)}>
                <span className="command-sheet-name">/{item.name}</span>
                {item.description && <span className="command-sheet-desc">{item.description}</span>}
              </button>
            ))}
          </div>
        )}
        <p className="sheet-hint">
          Type / in the message box to pick a command, add arguments after it (e.g. /review fix the header), then tap send.
          Project-defined commands appear here too.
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
                  <span>Compactions</span>
                  <span>{usage.compactionCount}</span>
                </div>
              )}
            </div>
            <p className="sheet-hint">
              Live estimate reported by the OpenCode server for this chat. OpenCode compacts automatically near the limit.
            </p>
          </div>
        ) : (
          <div className="command-empty">Context usage isn’t available for this chat yet.</div>
        )}
      </Sheet>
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
    const agent = typeof (message as any).agent === "string" ? String((message as any).agent) : "";
    return (
      <div className="chat-notice" key={message.id}>
        {agent ? `Switched to ${agent}` : "Switched mode"}
      </div>
    );
  }
  return null;
}
