import type { ReactNode } from "react";
import { useApp } from "../state";
import { navigate } from "../lib/router";
import { hostOf } from "../lib/kinds";
import { Icon, LogoMark, type IconName } from "./Icon";

export type Tab = "files" | "browse" | "settings";

export function Shell({ active, children }: { active: Tab; children: ReactNode }) {
  const { connection, online, refreshing, refresh } = useApp();
  return (
    <div className="app">
      <div className="airmail-rail" aria-hidden="true" />
      <header className="topbar">
        <button type="button" className="brand" onClick={() => navigate({ name: "home" })}>
          <LogoMark size={34} />
          <span className="brand-text">
            <span className="brand-name">Pocket</span>
            <span className="brand-host">{hostOf(connection.url)}</span>
          </span>
        </button>
        <div className="topbar-actions">
          <span className={`live-pill${online ? " online" : ""}`} title={online ? "Live updates on" : "Reconnecting…"}>
            <span className="live-dot" />
            {online ? "live" : "linking"}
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
      <main className="page">{children}</main>
      <nav className="bottom-nav" aria-label="Main">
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
      <Icon name={icon} size={21} strokeWidth={active ? 2.2 : 1.9} />
      <span>{label}</span>
    </button>
  );
}
