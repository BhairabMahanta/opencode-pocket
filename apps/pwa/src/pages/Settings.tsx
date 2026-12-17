import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useApp } from "../state";
import { Shell } from "../components/Shell";
import { Sheet } from "../components/Sheet";
import { Icon } from "../components/Icon";
import { Api, normalizeServerUrl, type Connection } from "../lib/api";
import { disablePush, enablePush, getPushStatus, type PushStatus } from "../lib/push";
import type { ThemeChoice } from "../lib/connection";

export const REPO_URL = "https://github.com/BhairabMahanta/opencode-pocket";

export function SettingsPage() {
  const app = useApp();
  const { api, connection, pocket, serverInfo, theme, setTheme, updateConnection, disconnect, toast, refresh } = app;
  const [push, setPush] = useState<PushStatus | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editUrl, setEditUrl] = useState(connection.url);
  const [editPassword, setEditPassword] = useState(connection.password);
  const [editError, setEditError] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [standalone] = useState(() => window.matchMedia?.("(display-mode: standalone)").matches ?? false);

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
    const candidate: Connection = { url: normalized, password: editPassword };
    try {
      const probe = new Api(candidate);
      await probe.info();
      await probe.rpc("info", {});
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
        <h2 className="section-title">Connection</h2>
        <div className="panel">
          <div className="panel-row">
            <span className="panel-icon">
              <Icon name="server" size={20} />
            </span>
            <div className="panel-main">
              <div className="panel-title">{connection.url.replace(/^https?:\/\//, "")}</div>
              <div className="panel-sub">
                {serverInfo?.version ? `OpenCode v${serverInfo.version}` : "OpenCode server"} · password saved on this device
              </div>
            </div>
            <span className="badge badge-ok">Connected</span>
          </div>
          <div className="panel-actions">
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => {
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
              <button type="button" className="btn btn-primary btn-small" disabled={pushBusy || !pushReady} onClick={() => void onEnablePush()}>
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
        <h2 className="section-title">About</h2>
        <div className="panel about-list">
          <div className="about-row">
            <span>Pocket app</span>
            <span className="mono">v0.1.0</span>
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

      <Sheet open={editOpen} title="Edit connection" onClose={() => setEditOpen(false)}>
        <form className="sheet-form" onSubmit={onSaveConnection}>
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
