import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppContext, type AppState, type OfflineStorageInfo, type SavingState } from "./state";
import { Api, fetchDeliverables, type Connection } from "./lib/api";
import {
  applyTheme,
  deviceDisplayName,
  deviceToConnection,
  loadDeviceStore,
  loadTheme,
  pocketInfoCacheKey,
  removeDeviceFromStore,
  saveDeviceStore,
  saveTheme,
  switchActiveDevice,
  updateDeviceInStore,
  upsertDevice,
  type DeviceProfile,
  type DeviceStore,
  type ThemeChoice,
} from "./lib/connection";
import { navigate, useRoute, type Route } from "./lib/router";
import { ConnectPage } from "./pages/Connect";
import { HomePage } from "./pages/Home";
import { BrowsePage } from "./pages/Browse";
import { FileViewPage } from "./pages/FileView";
import { SessionPage } from "./pages/Session";
import { SettingsPage } from "./pages/Settings";
import { ChatListPage, ChatSessionPage } from "./pages/Chat";
import { UpdateBanner } from "./components/UpdateBanner";
import { initAppUpdates } from "./lib/updates";
import { Icon, LogoMark } from "./components/Icon";
import {
  MAX_AUTO_BYTES,
  clearSaved,
  eligibleForAutoSave,
  ensurePersisted,
  getSavedBlob,
  isFreshSaved,
  listSavedMeta,
  loadOfflinePrefs,
  putSaved,
  removeSaved,
  saveOfflinePrefs,
  storageEstimate,
  type OfflinePrefs,
  type SavedMeta,
} from "./lib/offline";
import { cleanRelative, isSafeRoot } from "./lib/safety";
import type { Deliverable, PocketInfo, ProjectInfo, ServerInfo } from "./lib/types";

function isSafeDeliverable(item: Pick<Deliverable, "directory" | "path">): boolean {
  return isSafeRoot(item.directory) && cleanRelative(item.path) !== null && !!item.path;
}

export default function App() {
  const [store, setStore] = useState<DeviceStore>(() => loadDeviceStore());
  const [theme, setThemeState] = useState<ThemeChoice>(() => loadTheme());
  const route = useRoute();

  useEffect(() => {
    void initAppUpdates();
  }, []);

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

  const applyStore = useCallback((next: DeviceStore) => {
    saveDeviceStore(next);
    setStore(next);
  }, []);

  const activeDevice = store.devices.find((device) => device.id === store.activeId) ?? null;
  const connection = activeDevice ? deviceToConnection(activeDevice) : null;

  const connectDevice = useCallback(
    (next: Connection) => {
      const fromPairLink =
        route.name === "connect" && !route.add && route.url !== undefined && route.password !== undefined;
      const updated = upsertDevice(
        store,
        { url: next.url, password: next.password, label: next.label, hostname: next.hostname },
        { makeActive: true, preferExisting: fromPairLink },
      ).store;
      applyStore(updated);
      if (window.location.hash.startsWith("#/connect")) navigate({ name: "home" }, { replace: true });
    },
    [applyStore, route, store],
  );

  const switchDevice = useCallback(
    (id: string) => {
      if (id === store.activeId) return;
      const updated = switchActiveDevice(store, id);
      if (updated === store) return;
      applyStore(updated);
      if (route.name === "chatSession" || route.name === "session" || route.name === "file") {
        navigate({ name: "home" });
      }
    },
    [applyStore, route.name, store],
  );

  const removeDevice = useCallback(
    (id: string) => {
      const updated = removeDeviceFromStore(store, id);
      if (updated === store) return;
      applyStore(updated);
    },
    [applyStore, store],
  );

  const updateActiveConnection = useCallback(
    (next: Connection) => {
      if (!store.activeId) return;
      const current = store.devices.find((device) => device.id === store.activeId);
      const updated = updateDeviceInStore(store, store.activeId, {
        url: next.url,
        password: next.password,
        label: next.label !== undefined ? next.label : current?.label ?? "",
        hostname: next.hostname,
      });
      applyStore(updated);
    },
    [applyStore, store],
  );

  if (!activeDevice || !connection || route.name === "connect") {
    const adding = !!connection;
    return (
      <>
        <ConnectPage
          theme={theme}
          setTheme={setTheme}
          mode={adding ? "add" : "connect"}
          initial={route.name === "connect" ? { url: route.url, password: route.password } : undefined}
          onCancel={adding ? () => navigate({ name: "home" }, { replace: true }) : undefined}
          onConnected={connectDevice}
        />
        <UpdateBanner />
      </>
    );
  }

  return (
    <>
      <ConnectedApp
        key={`${activeDevice.id}|${activeDevice.url}|${activeDevice.password}`}
        connection={connection}
        deviceId={activeDevice.id}
        deviceLabel={deviceDisplayName(activeDevice)}
        devices={store.devices}
        theme={theme}
        setTheme={setTheme}
        onSwitchDevice={switchDevice}
        onRemoveDevice={removeDevice}
        onDisconnect={() => removeDevice(activeDevice.id)}
        onUpdateConnection={updateActiveConnection}
      />
      <UpdateBanner />
    </>
  );
}

function ConnectedApp({
  connection,
  deviceId,
  deviceLabel,
  devices,
  theme,
  setTheme,
  onSwitchDevice,
  onRemoveDevice,
  onDisconnect,
  onUpdateConnection,
}: {
  connection: Connection;
  deviceId: string;
  deviceLabel: string;
  devices: DeviceProfile[];
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  onSwitchDevice: (id: string) => void;
  onRemoveDevice: (id: string) => void;
  onDisconnect: () => void;
  onUpdateConnection: (connection: Connection) => void;
}) {
  const api = useMemo(() => new Api(connection), [connection.url, connection.password]);
  const route = useRoute();
  // Saved copies, saved-copy lookups and the offline info cache are scoped to this computer.
  const scope = deviceId;
  const infoKey = pocketInfoCacheKey(deviceId);

  const [pocket, setPocket] = useState<PocketInfo | null>(() => {
    try {
      const raw = localStorage.getItem(infoKey);
      return raw ? (JSON.parse(raw) as PocketInfo) : null;
    } catch {
      return null;
    }
  });
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(null);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [online, setOnline] = useState(true);
  const [offline, setOffline] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{ id: number; message: string } | null>(null);
  const [clock, setClock] = useState(() => Date.now());

  const [saved, setSaved] = useState<Record<string, SavedMeta>>({});
  const [saving, setSaving] = useState<SavingState>({ active: false, done: 0, total: 0 });
  const [offlinePrefs, setOfflinePrefsState] = useState<OfflinePrefs>(() => loadOfflinePrefs());
  const [storageInfo, setStorageInfo] = useState<OfflineStorageInfo>({});

  const loadedRef = useRef(false);
  const refreshTimer = useRef<number | undefined>(undefined);
  const refreshingRef = useRef(false);
  const offlineRef = useRef(false);
  const savedRef = useRef<Record<string, SavedMeta>>({});
  const serverDeliverablesRef = useRef<Deliverable[]>([]);
  const offlinePrefsRef = useRef(offlinePrefs);
  const autoRunningRef = useRef(false);
  const failuresRef = useRef<Map<string, number>>(new Map());

  const toast = useCallback((message: string) => {
    setToastState({ id: Date.now() + Math.random(), message });
  }, []);

  useEffect(() => {
    if (!toastState) return;
    const handle = window.setTimeout(() => setToastState(null), 3200);
    return () => window.clearTimeout(handle);
  }, [toastState]);

  const refreshStorage = useCallback(async () => {
    setStorageInfo(await storageEstimate());
  }, []);

  const applySavedMeta = useCallback((meta: SavedMeta) => {
    const next = { ...savedRef.current, [meta.id]: meta };
    savedRef.current = next;
    setSaved(next);
  }, []);

  const loadSavedIntoState = useCallback(async (): Promise<Record<string, SavedMeta>> => {
    try {
      const list = await listSavedMeta(scope);
      const map: Record<string, SavedMeta> = {};
      for (const meta of list) {
        if (isSafeDeliverable(meta)) map[meta.id] = meta;
      }
      savedRef.current = map;
      setSaved(map);
      return map;
    } catch {
      return savedRef.current;
    }
  }, [scope]);

  // Load the on-phone library immediately so offline mode can render even if the PC is off.
  useEffect(() => {
    void loadSavedIntoState().then((map) => {
      if (offlineRef.current) {
        setDeliverables(Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt));
      }
    });
    void refreshStorage();
  }, [loadSavedIntoState, refreshStorage]);

  const refresh = useCallback(
    async (options?: { silent?: boolean }) => {
      if (refreshingRef.current && options?.silent) return;
      refreshingRef.current = true;
      if (!options?.silent) setRefreshing(true);
      try {
        const [del, proj, pInfo] = await Promise.all([fetchDeliverables(api), api.projects(), api.rpc<PocketInfo>("info", {})]);
        const safeDeliverables = del.filter(isSafeDeliverable);
        serverDeliverablesRef.current = safeDeliverables;
        setDeliverables(safeDeliverables);
        setProjects(proj);
        setPocket(pInfo);
        try {
          localStorage.setItem(infoKey, JSON.stringify(pInfo));
        } catch {
          // ignore
        }
        offlineRef.current = false;
        setOffline(false);
        setOnline(true);
        loadedRef.current = true;
        setLoaded(true);
        setFatal(null);
        void loadSavedIntoState();
      } catch (error: any) {
        if (error?.status === 401) {
          setFatal("That password no longer works for this server (it may have changed).");
        } else {
          // Server unreachable (PC off / no network) → offline mode from on-phone copies.
          offlineRef.current = true;
          setOffline(true);
          setOnline(false);
          const map = await loadSavedIntoState();
          setDeliverables(Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt));
          loadedRef.current = true;
          setLoaded(true);
          setFatal(null);
        }
      } finally {
        refreshingRef.current = false;
        if (!options?.silent) setRefreshing(false);
      }
    },
    [api, infoKey, loadSavedIntoState],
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
      .then((info) => {
        setServerInfo(info);
        const hostname = typeof info?.hostname === "string" ? info.hostname.trim() : "";
        if (hostname && hostname !== connection.hostname) {
          onUpdateConnection({ ...connection, hostname });
        }
      })
      .catch(() => undefined);
    const tick = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, refresh]);

  // Live updates (SSE) with auto-reconnect. Reconnecting after offline rescans the server.
  useEffect(() => {
    const controller = new AbortController();
    let stopped = false;
    let retry: number | undefined;

    const connect = async () => {
      let opened = false;
      try {
        await api.eventStream(["rpc.pocket.updated", "session.idle"], controller.signal, {
          onOpen: () => {
            opened = true;
            setOnline(true);
            scheduleRefresh(60);
          },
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
      if (!opened) scheduleRefresh(60);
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

  // ------------------------------------------------------------- offline copies
  const setOfflinePrefs = useCallback((prefs: OfflinePrefs) => {
    offlinePrefsRef.current = prefs;
    setOfflinePrefsState(prefs);
    saveOfflinePrefs(prefs);
  }, []);

  const saveFile = useCallback(
    async (item: Deliverable): Promise<{ ok: boolean; message?: string }> => {
      if (offlineRef.current) return { ok: false, message: "Offline — reconnect to your computer to save files." };
      if (!isSafeDeliverable(item)) return { ok: false, message: "That file is outside Pocket's allowed projects." };
      try {
        const blob = await api.readFileBlob(item.directory, item.path);
        const meta = await putSaved(item, blob, scope);
        applySavedMeta(meta);
        failuresRef.current.delete(item.id);
        await ensurePersisted();
        void refreshStorage();
        return { ok: true };
      } catch (error: any) {
        return { ok: false, message: error?.message ?? "Could not save this file." };
      }
    },
    [api, applySavedMeta, refreshStorage, scope],
  );

  const readSavedBlob = useCallback((id: string) => getSavedBlob(id, scope), [scope]);

  const removeSavedFile = useCallback(
    async (id: string) => {
      try {
        await removeSaved(id, scope);
      } catch {
        // ignore
      }
      const next = { ...savedRef.current };
      delete next[id];
      savedRef.current = next;
      setSaved(next);
      void refreshStorage();
    },
    [refreshStorage, scope],
  );

  const clearAllSaved = useCallback(async () => {
    try {
      await clearSaved(scope);
    } catch {
      // ignore
    }
    savedRef.current = {};
    failuresRef.current.clear();
    setSaved({});
    void refreshStorage();
  }, [refreshStorage, scope]);

  const saveAllNow = useCallback(async () => {
    if (offlineRef.current) {
      toast("Offline — reconnect to your computer to save files.");
      return;
    }
    const targets = serverDeliverablesRef.current.filter(
      (item) => isSafeDeliverable(item) && !isFreshSaved(savedRef.current[item.id], item),
    );
    if (targets.length === 0) {
      toast("All files are already saved on this phone.");
      return;
    }
    autoRunningRef.current = true;
    await ensurePersisted();
    setSaving({ active: true, done: 0, total: targets.length, current: targets[0]?.name });
    let done = 0;
    let okCount = 0;
    let skipped = 0;
    for (const item of targets) {
      if ((item.size ?? 0) > MAX_AUTO_BYTES) {
        skipped++;
      } else {
        try {
          const blob = await api.readFileBlob(item.directory, item.path);
          const meta = await putSaved(item, blob, scope);
          applySavedMeta(meta);
          okCount++;
        } catch {
          // skip failed item
        }
      }
      done++;
      setSaving({ active: true, done, total: targets.length, current: item.name });
    }
    autoRunningRef.current = false;
    setSaving({ active: false, done: 0, total: 0 });
    void refreshStorage();
    if (skipped > 0) toast(`Saved ${okCount} · skipped ${skipped} over 100 MB`);
    else if (okCount > 0) toast(`Saved ${okCount} file${okCount === 1 ? "" : "s"} to this phone`);
    else toast("Couldn't save files — check your connection");
  }, [api, applySavedMeta, refreshStorage, scope, toast]);

  // Auto-save new or changed deliverables onto the phone.
  useEffect(() => {
    if (!loaded || offline) return;
    if (!offlinePrefs.auto) return;
    if (autoRunningRef.current) return;
    const now = Date.now();
    const savedNow = savedRef.current;
    const failures = failuresRef.current;
    const candidates = deliverables.filter((item) => {
      if (!isSafeDeliverable(item)) return false;
      if (!eligibleForAutoSave(item, offlinePrefs.scope)) return false;
      if (isFreshSaved(savedNow[item.id], item)) return false;
      const failedAt = failures.get(item.id);
      if (failedAt && now - failedAt < 120_000) return false;
      return true;
    });
    if (candidates.length === 0) return;
    autoRunningRef.current = true;
    void (async () => {
      try {
        await ensurePersisted();
        setSaving({ active: true, done: 0, total: candidates.length, current: candidates[0]?.name });
        let done = 0;
        for (const item of candidates) {
          if (offlineRef.current) break;
          try {
            const blob = await api.readFileBlob(item.directory, item.path);
            const meta = await putSaved(item, blob, scope);
            applySavedMeta(meta);
            failures.delete(item.id);
          } catch {
            failures.set(item.id, Date.now());
          }
          done++;
          setSaving({ active: true, done, total: candidates.length, current: item.name });
        }
      } finally {
        autoRunningRef.current = false;
        setSaving({ active: false, done: 0, total: 0 });
        void refreshStorage();
      }
    })();
  }, [deliverables, offline, offlinePrefs, loaded, api, applySavedMeta, refreshStorage, scope]);

  const handleDisconnect = useCallback(() => {
    const count = Object.keys(savedRef.current).length;
    if (count > 0) {
      const confirmed = window.confirm(
        `Disconnect ${deviceLabel} and remove it from this phone?\n\n${count} offline file${count === 1 ? "" : "s"} saved from this computer will also be deleted. Tap Cancel to keep it connected.`,
      );
      if (!confirmed) return;
      void clearAllSaved();
    }
    onDisconnect();
  }, [clearAllSaved, deviceLabel, onDisconnect]);

  const ctx: AppState = {
    api,
    connection,
    devices,
    activeDeviceId: deviceId,
    activeDeviceName: deviceLabel,
    switchDevice: onSwitchDevice,
    removeDevice: onRemoveDevice,
    pocket,
    serverInfo,
    deliverables,
    projects,
    online,
    offline,
    loaded,
    refreshing,
    refresh,
    toast,
    disconnect: handleDisconnect,
    updateConnection: onUpdateConnection,
    theme,
    setTheme,
    clock,
    saved,
    saving,
    offlinePrefs,
    setOfflinePrefs,
    saveFile,
    readSavedBlob,
    removeSavedFile,
    clearAllSaved,
    saveAllNow,
    storageInfo,
    refreshStorage,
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
            <button type="button" className="btn btn-secondary" onClick={() => navigate({ name: "connect", add: true })}>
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
    case "chat":
      return <ChatListPage />;
    case "chatSession":
      return <ChatSessionPage key={route.id} id={route.id} />;
    default:
      return <HomePage />;
  }
}
