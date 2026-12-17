import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppContext, type AppState } from "./state";
import { Api, fetchDeliverables, type Connection } from "./lib/api";
import {
  applyTheme,
  clearConnection,
  loadConnection,
  loadTheme,
  saveConnection,
  saveTheme,
  type ThemeChoice,
} from "./lib/connection";
import { navigate, useRoute, type Route } from "./lib/router";
import { ConnectPage } from "./pages/Connect";
import { HomePage } from "./pages/Home";
import { BrowsePage } from "./pages/Browse";
import { FileViewPage } from "./pages/FileView";
import { SessionPage } from "./pages/Session";
import { SettingsPage } from "./pages/Settings";
import { Icon, LogoMark } from "./components/Icon";
import type { Deliverable, PocketInfo, ProjectInfo, ServerInfo } from "./lib/types";

export default function App() {
  const [connection, setConnection] = useState<Connection | null>(() => loadConnection());
  const [theme, setThemeState] = useState<ThemeChoice>(() => loadTheme());
  const route = useRoute();

  const setTheme = useCallback((next: ThemeChoice) => {
    setThemeState(next);
    saveTheme(next);
    applyTheme(next);
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = () => {
      if (theme === "system") applyTheme("system");
    };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [theme]);

  if (!connection) {
    return (
      <ConnectPage
        theme={theme}
        setTheme={setTheme}
        initial={route.name === "connect" ? { url: route.url, password: route.password } : undefined}
        onConnected={(next) => {
          saveConnection(next);
          setConnection(next);
          if (window.location.hash.startsWith("#/connect")) navigate({ name: "home" }, { replace: true });
        }}
      />
    );
  }

  return (
    <ConnectedApp
      key={`${connection.url}|${connection.password}`}
      connection={connection}
      theme={theme}
      setTheme={setTheme}
      onDisconnect={() => {
        clearConnection();
        setConnection(null);
      }}
      onUpdateConnection={(next) => {
        saveConnection(next);
        setConnection(next);
      }}
    />
  );
}

function ConnectedApp({
  connection,
  theme,
  setTheme,
  onDisconnect,
  onUpdateConnection,
}: {
  connection: Connection;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  onDisconnect: () => void;
  onUpdateConnection: (connection: Connection) => void;
}) {
  const api = useMemo(() => new Api(connection), [connection.url, connection.password]);
  const route = useRoute();

  const [pocket, setPocket] = useState<PocketInfo | null>(null);
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(null);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [online, setOnline] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{ id: number; message: string } | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const loadedRef = useRef(false);
  const refreshTimer = useRef<number | undefined>(undefined);
  const refreshingRef = useRef(false);

  const toast = useCallback((message: string) => {
    setToastState({ id: Date.now() + Math.random(), message });
  }, []);

  useEffect(() => {
    if (!toastState) return;
    const handle = window.setTimeout(() => setToastState(null), 3200);
    return () => window.clearTimeout(handle);
  }, [toastState]);

  const refresh = useCallback(
    async (options?: { silent?: boolean }) => {
      if (refreshingRef.current && options?.silent) return;
      refreshingRef.current = true;
      if (!options?.silent) setRefreshing(true);
      try {
        const [del, proj, pInfo] = await Promise.all([
          fetchDeliverables(api).catch((error) => {
            if (error?.status === 401) throw error;
            return null;
          }),
          api.projects().catch(() => null),
          api.rpc<PocketInfo>("info", {}).catch((error) => {
            if (error?.status === 401) throw error;
            return null;
          }),
        ]);
        if (del) setDeliverables(del);
        if (proj) setProjects(proj);
        if (pInfo) setPocket(pInfo);
        loadedRef.current = true;
        setLoaded(true);
        setFatal(null);
      } catch (error: any) {
        if (error?.status === 401) {
          setFatal("That password no longer works for this server (it may have changed).");
        } else if (!loadedRef.current) {
          setFatal(error?.message || "Couldn't reach the OpenCode server.");
        }
      } finally {
        refreshingRef.current = false;
        if (!options?.silent) setRefreshing(false);
      }
    },
    [api],
  );

  const scheduleRefresh = useCallback(
    (delay = 120) => {
      if (refreshTimer.current) window.clearTimeout(refreshTimer.current);
      refreshTimer.current = window.setTimeout(() => {
        void refresh({ silent: true });
      }, delay);
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
    api
      .info()
      .then((info) => setServerInfo(info))
      .catch(() => undefined);
    const tick = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(tick);
  }, [api, refresh]);

  // Live updates (SSE) with auto-reconnect.
  useEffect(() => {
    const controller = new AbortController();
    let stopped = false;
    let retry: number | undefined;

    const connect = async () => {
      try {
        await api.eventStream(["rpc.pocket.updated", "session.idle"], controller.signal, {
          onOpen: () => setOnline(true),
          onEvent: (event) => {
            if (event?.type === "rpc.pocket.updated") scheduleRefresh(120);
            if (event?.type === "session.idle") scheduleRefresh(700);
          },
        });
      } catch {
        // handled below
      }
      if (stopped) return;
      setOnline(false);
      retry = window.setTimeout(() => void connect(), 3000);
    };
    void connect();

    return () => {
      stopped = true;
      controller.abort();
      if (retry) window.clearTimeout(retry);
      if (refreshTimer.current) window.clearTimeout(refreshTimer.current);
    };
  }, [api, scheduleRefresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") scheduleRefresh(50);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [scheduleRefresh]);

  const ctx: AppState = {
    api,
    connection,
    pocket,
    serverInfo,
    deliverables,
    projects,
    online,
    loaded,
    refreshing,
    refresh,
    toast,
    disconnect: onDisconnect,
    updateConnection: onUpdateConnection,
    theme,
    setTheme,
    clock,
  };

  return (
    <AppContext.Provider value={ctx}>
      {fatal ? (
        <div className="fatal-screen">
          <LogoMark size={62} />
          <h1>Can't reach Pocket</h1>
          <p>{fatal}</p>
          <div className="fatal-actions">
            <button type="button" className="btn btn-primary" onClick={() => void refresh()}>
              <Icon name="refresh" size={18} />
              Try again
            </button>
            <button type="button" className="btn btn-secondary" onClick={onDisconnect}>
              Change connection
            </button>
          </div>
        </div>
      ) : (
        <Routed route={route} />
      )}
      {toastState && (
        <div className="toast" key={toastState.id} role="status">
          {toastState.message}
        </div>
      )}
    </AppContext.Provider>
  );
}

function Routed({ route }: { route: Route }) {
  switch (route.name) {
    case "file":
      return (
        <FileViewPage
          key={`${route.dir ?? ""}|${route.path}|${route.session ?? ""}`}
          dir={route.dir}
          path={route.path}
          session={route.session}
        />
      );
    case "session":
      return <SessionPage key={route.id} id={route.id} />;
    case "browse":
      return <BrowsePage key={`${route.dir ?? ""}|${route.path ?? ""}`} dir={route.dir} path={route.path} />;
    case "settings":
      return <SettingsPage />;
    default:
      return <HomePage />;
  }
}
