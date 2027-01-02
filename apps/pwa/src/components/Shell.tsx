import { useState, type ReactNode } from "react";
import { useApp } from "../state";
import { navigate } from "../lib/router";
import { hostOf } from "../lib/kinds";
import { deviceDisplayName } from "../lib/connection";
import { Icon, LogoMark, type IconName } from "./Icon";
import { Sheet } from "./Sheet";

export type Tab = "chat" | "files" | "browse" | "settings";

export function Shell({ active, children }: { active: Tab; children: ReactNode }) {
  const {
    connection,
    online,
    offline,
    refreshing,
    refresh,
    devices,
    activeDeviceId,
    activeDeviceName,
    switchDevice,
  } = useApp();
  const [devicesOpen, setDevicesOpen] = useState(false);

  return (
    <div className="app">
      <div className="airmail-rail" aria-hidden="true" />
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => setDevicesOpen(true)}
          aria-label={`Switch computer — currently ${activeDeviceName}`}
          title={`${activeDeviceName} · ${hostOf(connection.url)} — tap to switch computer`}
        >
          <LogoMark size={34} />
          <span className="brand-text">
            <span className="brand-name">Pocket</span>
            <span className="brand-host">{activeDeviceName}</span>
          </span>
          <Icon name="chevronDown" size={14} className="brand-chevron" />
        </button>
        <div className="topbar-actions">
          <span
            className={`live-pill${offline ? " offline" : online ? " online" : ""}`}
            title={offline ? "Offline — showing files saved on this phone" : online ? "Live updates on" : "Reconnecting…"}
          >
            <span className="live-dot" />
            {offline ? "offline" : online ? "live" : "linking"}
          </span>
          <button
            type="button"
            className={`icon-btn${refreshing ? " spinning" : ""}`}
            onClick={() => void refresh()}
            aria-label="Refresh"
          >
            <Icon name="refresh" size={19} />
          </button>
        </div>
      </header>
      {offline && (
        <div className="offline-strip" role="status">
          <Icon name="wifiOff" size={15} />
          <span>Offline — files saved on this phone still open, preview and share</span>
          <span className="offline-actions">
            <button type="button" className="offline-retry" disabled={refreshing} onClick={() => void refresh()}>
              {refreshing ? "Retrying…" : "Retry"}
            </button>
            <button
              type="button"
              className="offline-retry"
              onClick={() => navigate({ name: "settings", reconnect: true })}
            >
              Reconnect
            </button>
          </span>
        </div>
      )}
      <main className="page">{children}</main>
      <nav className="bottom-nav" aria-label="Main">
        <NavButton tab="chat" icon="chat" label="Chat" active={active === "chat"} onClick={() => navigate({ name: "chat" })} />
        <NavButton tab="files" icon="inbox" label="Files" active={active === "files"} onClick={() => navigate({ name: "home" })} />
        <NavButton tab="browse" icon="folder" label="Browse" active={active === "browse"} onClick={() => navigate({ name: "browse" })} />
        <NavButton
          tab="settings"
          icon="sliders"
          label="Settings"
          active={active === "settings"}
          onClick={() => navigate({ name: "settings" })}
        />
      </nav>

      <Sheet open={devicesOpen} title="Computers" onClose={() => setDevicesOpen(false)}>
        <div className="device-list" role="listbox" aria-label="Saved computers">
          {devices.map((device) => {
            const activeDevice = device.id === activeDeviceId;
            return (
              <button
                type="button"
                key={device.id}
                role="option"
                aria-selected={activeDevice}
                className={`device-option${activeDevice ? " active" : ""}`}
                onClick={() => {
                  setDevicesOpen(false);
                  if (!activeDevice) switchDevice(device.id);
                }}
              >
                <span className="device-option-icon">
                  <Icon name="server" size={18} />
                </span>
                <span className="device-option-main">
                  <span className="device-option-name">{deviceDisplayName(device)}</span>
                  {deviceDisplayName(device) !== hostOf(device.url) && (
                    <span className="device-option-url">{hostOf(device.url)}</span>
                  )}
                </span>
                {activeDevice ? <Icon name="checkCircle" size={18} /> : <Icon name="chevronRight" size={16} />}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-block device-add-btn"
          onClick={() => {
            setDevicesOpen(false);
            navigate({ name: "connect", add: true });
          }}
        >
          <Icon name="plus" size={17} />
          Add another computer
        </button>
        <p className="sheet-hint">
          Each computer keeps its own chats, files, offline copies and notifications on this phone. Tap one to switch
          instantly.
        </p>
      </Sheet>
    </div>
  );
}

function NavButton({
  icon,
  label,
  active,
  onClick,
}: {
  tab: Tab;
  icon: IconName;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`nav-btn${active ? " active" : ""}`} onClick={onClick} aria-current={active ? "page" : undefined}>
      <Icon name={icon} size={20} strokeWidth={active ? 2.2 : 1.9} />
      <span>{label}</span>
    </button>
  );
}
