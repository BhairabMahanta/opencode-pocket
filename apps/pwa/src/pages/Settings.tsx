import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useApp } from "../state";
import { Shell } from "../components/Shell";
import { Sheet } from "../components/Sheet";
import { Icon } from "../components/Icon";
import { QrScanner } from "../components/QrScanner";
import { useUpdateState } from "../components/UpdateBanner";
import { applyAppUpdate, checkForUpdate } from "../lib/updates";
import { Api, normalizeServerUrl, type Connection } from "../lib/api";
import { disablePush, enablePush, getPushStatus, type PushStatus } from "../lib/push";
import { formatBytes, hostOf } from "../lib/kinds";
import { deviceDisplayName, type DeviceProfile, type ThemeChoice } from "../lib/connection";
import { parsePairLink } from "../lib/pairing";
import { clearSaved } from "../lib/offline";
import { navigate, useRoute } from "../lib/router";

export const REPO_URL = "https://github.com/BhairabMahanta/opencode-pocket";

export function SettingsPage() {
  const app = useApp();
  const {
    api,
    connection,
    pocket,
    serverInfo,
    theme,
    setTheme,
    updateConnection,
    disconnect,
    toast,
    refresh,
    offline,
    saved,
    saving,
    offlinePrefs,
    setOfflinePrefs,
    saveAllNow,
    clearAllSaved,
    storageInfo,
    devices,
    activeDeviceId,
    activeDeviceName,
    switchDevice,
    removeDevice,
  } = app;
  const savedList = Object.values(saved);
  const savedBytes = savedList.reduce((sum, item) => sum + (item.savedSize || 0), 0);
  const [push, setPush] = useState<PushStatus | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editUrl, setEditUrl] = useState(connection.url);
  const [editPassword, setEditPassword] = useState(connection.password);
  const [editError, setEditError] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [reconnectOpen, setReconnectOpen] = useState(false);
  const [reconnectLink, setReconnectLink] = useState("");
  const [reconnectError, setReconnectError] = useState<string | null>(null);
  const [reconnectBusy, setReconnectBusy] = useState(false);
  const [scannerOn, setScannerOn] = useState(false);
  const [scannerKey, setScannerKey] = useState(0);
  const [standalone] = useState(() => window.matchMedia?.("(display-mode: standalone)").matches ?? false);
  const updateState = useUpdateState();
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const appVersion = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.2.1";
  const route = useRoute();

  function openReconnectSheet() {
    setReconnectOpen(true);
    setReconnectLink("");
    setReconnectError(null);
    setReconnectBusy(false);
    setScannerKey((value) => value + 1);
    setScannerOn(true);
  }

  function closeReconnectSheet() {
    setReconnectOpen(false);
    setScannerOn(false);
    setReconnectError(null);
    setReconnectBusy(false);
  }

  useEffect(() => {
    if (route.name === "settings" && route.reconnect) {
      openReconnectSheet();
      navigate({ name: "settings" }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  async function applyPairLink(raw: string) {
    if (reconnectBusy) return;
    setScannerOn(false);
    setReconnectError(null);
    const parsed = parsePairLink(raw);
    if (!parsed) {
      setReconnectError("That isn't a Pocket pairing link/QR. Run `npx opencode-pocket pair` on your computer and scan the QR it prints.");
      return;
    }
    setReconnectBusy(true);
    try {
      const probe = new Api({ url: parsed.url, password: parsed.password });
      const info = await probe.info();
      await probe.rpc("info", {});
      const hostname =
        typeof info?.hostname === "string" && info.hostname.trim() ? info.hostname.trim() : parsed.hostname;
      updateConnection({ url: parsed.url, password: parsed.password, hostname });
      setReconnectOpen(false);
      setReconnectLink("");
      toast("Connection updated");
    } catch (error: any) {
      setReconnectError(
        error?.status === 401
          ? "The server rejected this password, or it changed again — scan the latest pairing QR."
          : error?.message ?? "Could not reach that server.",
      );
    } finally {
      setReconnectBusy(false);
    }
  }

  async function onCheckUpdates() {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    const result = await checkForUpdate();
    setCheckingUpdate(false);
    if (result === "available") toast("Update available — tap Refresh now");
    else if (result === "unsupported") toast("In-app updates aren't supported in this browser");
    else if (!navigator.onLine) toast("Offline — can't check for updates right now");
    else toast("You're on the latest version");
  }

  const refreshPush = useCallback(async () => {
    try {
      const status = await getPushStatus(api);
      setPush(status);
    } catch {
      setPush(null);
    }
  }, [api]);

  useEffect(() => {
    void refreshPush();
  }, [refreshPush]);

  async function onEnablePush() {
    setPushBusy(true);
    try {
      const result = await enablePush(api);
      toast(result.message);
    } catch (error: any) {
      toast(error?.message ?? "Could not enable notifications");
    } finally {
      setPushBusy(false);
      await refreshPush();
      void refresh({ silent: true });
    }
  }

  async function onDisablePush() {
    setPushBusy(true);
    try {
      const result = await disablePush(api);
      toast(result.message);
    } catch (error: any) {
      toast(error?.message ?? "Could not disable notifications");
    } finally {
      setPushBusy(false);
      await refreshPush();
      void refresh({ silent: true });
    }
  }

  async function onTestPush() {
    if (offline) {
      toast("Offline — reconnect to your computer to send a test.");
      return;
    }
    setTestBusy(true);
    try {
      const result = await api.rpc<{ ok: boolean; webSent: number; webFailed: number; native: boolean; errors?: string[] }>(
        "testNotification",
        {},
      );
      if (result.webSent > 0) toast(result.webSent > 1 ? `Test sent to ${result.webSent} devices` : "Test notification sent");
      else if (result.native) toast("Test notification sent through the OpenCode app");
      else if (result.webFailed > 0) toast(result.errors?.[0] ?? "Push failed — try disabling and re-enabling notifications");
      else toast("No devices are subscribed yet — enable notifications first");
    } catch (error: any) {
      toast(error?.message ?? "Could not send test notification");
    } finally {
      setTestBusy(false);
    }
  }

  async function onSaveConnection(event: FormEvent) {
    event.preventDefault();
    if (editBusy) return;
    setEditError(null);
    let normalized = "";
    try {
      normalized = normalizeServerUrl(editUrl);
      if (!normalized) throw new Error("empty");
    } catch {
      setEditError("Enter a valid server URL.");
      return;
    }
    setEditBusy(true);
    try {
      const probe = new Api({ url: normalized, password: editPassword });
      const info = await probe.info();
      await probe.rpc("info", {});
      const hostname = typeof info?.hostname === "string" && info.hostname.trim() ? info.hostname.trim() : undefined;
      const candidate: Connection = {
        url: normalized,
        password: editPassword,
        label: editName.trim(),
        hostname,
      };
      updateConnection(candidate);
      setEditOpen(false);
      toast("Connection updated");
    } catch (error: any) {
      setEditError(error?.status === 401 ? "The server rejected this password." : error?.message ?? "Could not connect.");
    } finally {
      setEditBusy(false);
    }
  }

  function onDisconnect() {
    disconnect();
  }

  async function onRemoveDevice(device: DeviceProfile) {
    if (device.id === activeDeviceId) return;
    const name = deviceDisplayName(device);
    if (!window.confirm(`Remove ${name} from this phone?\n\nIts offline saved copies on this phone will also be deleted.`)) return;
    try {
      await clearSaved(device.id);
    } catch {
      // ignore
    }
    removeDevice(device.id);
    toast(`Removed ${name}`);
  }

  async function onClearSaved() {
    if (savedList.length === 0) return;
    if (!window.confirm(`Delete all ${savedList.length} saved cop${savedList.length === 1 ? "y" : "ies"} from this phone?`)) return;
    await clearAllSaved();
    toast("Deleted saved copies from this phone");
  }

  const pushGranted = push?.permission === "granted";
  const pushReady = !!push?.supported && !!pocket?.webPush;

  return (
    <Shell active="settings">
      <div className="masthead">
        <div className="masthead-row">
          <h1 className="masthead-title">Settings</h1>
        </div>
        <p className="masthead-sub">
          Connection, alerts <em>&amp; appearance.</em>
        </p>
      </div>

      <section className="settings-section">
        <h2 className="section-title">Computers</h2>
        <div className="panel">
          <div className="device-rows">
            {devices.map((device) => {
              const activeDevice = device.id === activeDeviceId;
              return (
                <div className={`device-row${activeDevice ? " active" : ""}`} key={device.id}>
                  <span className="panel-icon device-row-icon">
                    <Icon name="server" size={19} />
                  </span>
                  <div className="panel-main">
                    <div className="panel-title">
                      <span className="device-row-name">{deviceDisplayName(device)}</span>
                      {activeDevice && (
                        <span className={`badge device-badge ${offline ? "" : "badge-ok"}`}>{offline ? "Offline" : "Active"}</span>
                      )}
                    </div>
                    {deviceDisplayName(device) !== hostOf(device.url) && <div className="panel-sub">{hostOf(device.url)}</div>}
                  </div>
                  {!activeDevice && (
                    <div className="device-row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        onClick={() => {
                          switchDevice(device.id);
                          toast(`Switched to ${deviceDisplayName(device)}`);
                        }}
                      >
                        Switch
                      </button>
                      <button
                        type="button"
                        className="icon-btn device-remove"
                        onClick={() => void onRemoveDevice(device)}
                        aria-label={`Remove ${deviceDisplayName(device)}`}
                        title="Remove from this phone"
                      >
                        <Icon name="trash" size={17} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="panel-actions">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => navigate({ name: "connect", add: true })}>
              <Icon name="plus" size={15} />
              Add a computer
            </button>
          </div>
          {devices.length > 1 && (
            <div className="panel-note">
              Only the active computer is shown in Chat, Files and offline copies. Each computer keeps its own saved copies on
              this phone; switching swaps everything over.
            </div>
          )}
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">Connection</h2>
        <div className="panel">
          <div className="panel-row">
            <span className="panel-icon">
              <Icon name="server" size={20} />
            </span>
            <div className="panel-main">
              <div className="panel-title">{activeDeviceName}</div>
              <div className="panel-sub">
                {connection.url.replace(/^https?:\/\//, "")} ·{" "}
                {offline
                  ? "Offline — showing files saved on this phone"
                  : `${serverInfo?.version ? `OpenCode v${serverInfo.version}` : "OpenCode server"} · password saved on this device`}
              </div>
            </div>
            <span className={`badge ${offline ? "" : "badge-ok"}`}>{offline ? "Offline" : "Connected"}</span>
          </div>
          <div className="panel-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={openReconnectSheet}>
              <Icon name="qr" size={16} />
              Reconnect
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => {
                setEditName(devices.find((device) => device.id === activeDeviceId)?.label ?? "");
                setEditUrl(connection.url);
                setEditPassword(connection.password);
                setEditError(null);
                setEditOpen(true);
              }}
            >
              Edit connection
            </button>
            <button type="button" className="btn btn-ghost btn-small danger-text" onClick={onDisconnect}>
              <Icon name="logOut" size={16} />
              Disconnect
            </button>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">Offline copies</h2>
        <div className="panel">
          <div className="panel-row">
            <span className="panel-icon">
              <Icon name="download" size={20} />
            </span>
            <div className="panel-main">
              <div className="panel-title">Keep files on this phone</div>
              <div className="panel-sub">Saved copies preview and share even when your computer is off.</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={offlinePrefs.auto}
              aria-label="Auto-save files to this phone"
              className={`switch${offlinePrefs.auto ? " on" : ""}`}
              onClick={() => setOfflinePrefs({ ...offlinePrefs, auto: !offlinePrefs.auto })}
            >
              <span className="switch-knob" />
            </button>
          </div>
          <div className="scope-row">
            <span className="scope-label">Auto-save scope</span>
            <div className="segmented small" role="tablist" aria-label="Auto-save scope">
              <button
                type="button"
                role="tab"
                aria-selected={offlinePrefs.scope === "docs"}
                className={`segmented-btn${offlinePrefs.scope === "docs" ? " active" : ""}`}
                onClick={() => setOfflinePrefs({ ...offlinePrefs, scope: "docs" })}
              >
                Docs &amp; media
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={offlinePrefs.scope === "all"}
                className={`segmented-btn${offlinePrefs.scope === "all" ? " active" : ""}`}
                onClick={() => setOfflinePrefs({ ...offlinePrefs, scope: "all" })}
              >
                Everything
              </button>
            </div>
          </div>
          {saving.active && (
            <div className="saving-line" role="status">
              <span className="spinner" />
              <span>
                Saving {Math.min(saving.done + 1, saving.total)} of {saving.total}
                {saving.current ? ` · ${saving.current}` : ""}
              </span>
            </div>
          )}
          <div className="storage-line">
            <span>
              <strong>{savedList.length}</strong> file{savedList.length === 1 ? "" : "s"} · {formatBytes(savedBytes)} stored
              {storageInfo.quota ? ` · ${formatBytes(storageInfo.quota)} available` : ""}
            </span>
            {storageInfo.persisted && <span className="badge badge-ok">Persistent</span>}
          </div>
          <div className="panel-actions">
            <button type="button" className="btn btn-secondary btn-small" disabled={offline || saving.active} onClick={() => void saveAllNow()}>
              <Icon name="checkCircle" size={16} />
              Save all now
            </button>
            {savedList.length > 0 && (
              <button type="button" className="btn btn-ghost btn-small danger-text" disabled={saving.active} onClick={() => void onClearSaved()}>
                Clear saved copies
              </button>
            )}
          </div>
          <div className="panel-note">
            Copies live only in this app's storage on this phone — never on GitHub Pages or in any cloud. Auto-save brings over
            Shared files plus docs &amp; media; pick <strong>Everything</strong> to include code files too (100 MB per-file cap).
            {offline && " You're offline right now — reconnect to your computer to fetch more."}
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">Notifications</h2>
        <div className="panel">
          <div className="panel-row">
            <span className="panel-icon">
              <Icon name={pushGranted && push?.subscribed ? "bell" : "bellOff"} size={20} />
            </span>
            <div className="panel-main">
              <div className="panel-title">Push notifications on this phone</div>
              <div className="panel-sub">
                {!push
                  ? "Checking…"
                  : !push.supported
                    ? "This browser doesn't support push notifications."
                    : !pocket?.webPush
                      ? "Web push is turned off in the plugin options."
                      : push.subscribed
                        ? pushGranted
                          ? `Enabled${push.serverCount ? ` · ${push.serverCount} device${push.serverCount === 1 ? "" : "s"} registered` : ""}`
                          : `Subscribed, but notifications are blocked in browser settings`
                        : push.permission === "denied"
                          ? "Blocked in browser settings — allow notifications for this site, then try again."
                          : "Get notified when a prompt finishes or files change."}
              </div>
            </div>
          </div>
          <div className="panel-actions">
            {push?.supported && !push.subscribed && (
              <button type="button" className="btn btn-primary btn-small" disabled={pushBusy || !pushReady || offline} onClick={() => void onEnablePush()}>
                {pushBusy ? <span className="spinner spinner-light" /> : <Icon name="bell" size={16} />}
                Enable notifications
              </button>
            )}
            {push?.subscribed && (
              <>
                <button type="button" className="btn btn-secondary btn-small" disabled={testBusy} onClick={() => void onTestPush()}>
                  {testBusy ? <span className="spinner" /> : <Icon name="bell" size={16} />}
                  Send test
                </button>
                <button type="button" className="btn btn-ghost btn-small danger-text" disabled={pushBusy} onClick={() => void onDisablePush()}>
                  Disable
                </button>
              </>
            )}
          </div>
          <div className="panel-note">
            You'll get a notification when your agent finishes a prompt with files changed, with file names in the message. The
            OpenCode app's own notifications keep working alongside Pocket.
            {pocket && !pocket.nativePush && " Native app push from the plugin is turned off."}
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">Appearance</h2>
        <div className="segmented" role="tablist" aria-label="Theme">
          {(
            [
              { id: "system", label: "System", icon: "monitor" },
              { id: "light", label: "Light", icon: "sun" },
              { id: "dark", label: "Dark", icon: "moon" },
            ] as { id: ThemeChoice; label: string; icon: "monitor" | "sun" | "moon" }[]
          ).map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={theme === entry.id}
              className={`segmented-btn${theme === entry.id ? " active" : ""}`}
              onClick={() => setTheme(entry.id)}
            >
              <Icon name={entry.icon} size={17} />
              {entry.label}
            </button>
          ))}
        </div>
      </section>

      {!standalone && (
        <section className="settings-section">
          <h2 className="section-title">Install</h2>
          <div className="panel">
            <div className="panel-row">
              <span className="panel-icon">
                <Icon name="download" size={20} />
              </span>
              <div className="panel-main">
                <div className="panel-title">Add Pocket to your home screen</div>
                <div className="panel-sub">
                  In Chrome, open the menu (⋮) and choose <strong>Add to Home screen</strong>. It opens like an app and can receive
                  notifications.
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="settings-section">
        <h2 className="section-title">App updates</h2>
        <div className="panel">
          <div className="panel-row">
            <span className="panel-icon">
              <Icon name="refresh" size={20} />
            </span>
            <div className="panel-main">
              <div className="panel-title">Pocket app v{appVersion}</div>
              <div className="panel-sub">
                {updateState === "available"
                  ? "A new version is ready — refresh to load it."
                  : "Pocket checks for updates automatically. When a new version is deployed, a Refresh banner appears at the top."}
              </div>
            </div>
            {updateState === "available" && <span className="badge badge-accent">New</span>}
          </div>
          <div className="panel-actions">
            {updateState === "available" ? (
              <button type="button" className="btn btn-primary btn-small" onClick={() => applyAppUpdate()}>
                <Icon name="refresh" size={16} />
                Refresh now
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-small"
                disabled={checkingUpdate || updateState === "checking" || updateState === "unsupported"}
                onClick={() => void onCheckUpdates()}
              >
                {checkingUpdate || updateState === "checking" ? <span className="spinner" /> : <Icon name="refresh" size={16} />}
                Check for updates
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h2 className="section-title">About</h2>
        <div className="panel about-list">
          <div className="about-row">
            <span>Pocket app</span>
            <span className="mono">v{appVersion}</span>
          </div>
          <div className="about-row">
            <span>Plugin</span>
            <span className="mono">{pocket?.version ? `v${pocket.version}` : "not connected"}</span>
          </div>
          <div className="about-row">
            <span>Pocket URL</span>
            <span className="mono truncate">{pocket?.appUrl ?? "not set"}</span>
          </div>
          <div className="about-row">
            <span>Web push</span>
            <span>{pocket ? (pocket.webPush ? "enabled" : "disabled") : "—"}</span>
          </div>
          <div className="about-row">
            <span>Native push relay</span>
            <span>{pocket ? (pocket.nativePush ? "enabled" : "disabled") : "—"}</span>
          </div>
          <a className="about-link" href={REPO_URL} target="_blank" rel="noreferrer noopener">
            <Icon name="external" size={16} />
            GitHub — BhairabMahanta/opencode-pocket
          </a>
        </div>
      </section>

      <div className="settings-foot">Files stay on your computer. Pocket only relays them over your own server.</div>

      <Sheet open={reconnectOpen} title="Reconnect" onClose={closeReconnectSheet}>
        <div className="reconnect-form">
          <p className="panel-note">
            Scan the QR code from <code>npx opencode-pocket pair</code> (or <code>node scripts/pair-qr.mjs</code>) on your
            computer, or paste its pairing link. This updates this computer's URL and password in place — your name, offline
            copies and chat/file data stay attached.
          </p>
          {scannerOn ? (
            <QrScanner key={scannerKey} onResult={(text) => void applyPairLink(text)} />
          ) : (
            <div className="qr-scanner-placeholder">
              <Icon name="qr" size={32} />
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => {
                  setReconnectError(null);
                  setScannerKey((value) => value + 1);
                  setScannerOn(true);
                }}
                disabled={reconnectBusy}
              >
                <Icon name="qr" size={16} />
                {reconnectError ? "Scan again" : "Start camera"}
              </button>
            </div>
          )}
          {reconnectBusy && (
            <div className="saving-line" role="status">
              <span className="spinner" />
              <span>Checking the new connection…</span>
            </div>
          )}
          {reconnectError && (
            <div className="alert alert-error">
              <Icon name="info" size={18} />
              <span>{reconnectError}</span>
            </div>
          )}
          <label className="field">
            <span className="field-label">Or paste the pairing link</span>
            <div className="field-input">
              <Icon name="globe" size={18} />
              <input
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="https://…/#/connect?url=…&password=…"
                value={reconnectLink}
                onChange={(event) => setReconnectLink(event.target.value)}
              />
            </div>
          </label>
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={reconnectBusy || !reconnectLink.trim()}
            onClick={() => void applyPairLink(reconnectLink)}
          >
            {reconnectBusy ? <span className="spinner spinner-light" /> : <Icon name="check" size={18} />}
            Update connection
          </button>
        </div>
      </Sheet>

      <Sheet open={editOpen} title="Edit connection" onClose={() => setEditOpen(false)}>
        <form className="sheet-form" onSubmit={onSaveConnection}>
          <label className="field">
            <span className="field-label">Computer name (optional)</span>
            <div className="field-input">
              <Icon name="server" size={18} />
              <input
                type="text"
                autoCapitalize="words"
                autoCorrect="off"
                spellCheck={false}
                placeholder={hostOf(connection.url)}
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
              />
            </div>
          </label>
          <label className="field">
            <span className="field-label">Server URL</span>
            <div className="field-input">
              <Icon name="globe" size={18} />
              <input
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={editUrl}
                onChange={(event) => setEditUrl(event.target.value)}
                required
              />
            </div>
          </label>
          <label className="field">
            <span className="field-label">Password</span>
            <div className="field-input">
              <Icon name="lock" size={18} />
              <input
                type="password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={editPassword}
                onChange={(event) => setEditPassword(event.target.value)}
                required
              />
            </div>
          </label>
          {editError && (
            <div className="alert alert-error">
              <Icon name="info" size={18} />
              <span>{editError}</span>
            </div>
          )}
          <button type="submit" className="btn btn-primary btn-block" disabled={editBusy}>
            {editBusy ? <span className="spinner spinner-light" /> : <Icon name="check" size={18} />}
            Save connection
          </button>
        </form>
      </Sheet>
    </Shell>
  );
}
