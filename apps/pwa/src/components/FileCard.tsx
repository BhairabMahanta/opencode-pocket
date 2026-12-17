import type { ReactNode } from "react";
import { useApp } from "../state";
import { navigate } from "../lib/router";
import { KIND_META, formatBytes, timeAgo } from "../lib/kinds";
import type { Deliverable } from "../lib/types";
import { Icon } from "./Icon";

export function FileTile({ kind, size = 46 }: { kind: Deliverable["kind"]; size?: number }) {
  const meta = KIND_META[kind] ?? KIND_META.other;
  return (
    <div
      className="file-tile"
      style={{
        width: size,
        height: size,
        background: meta.color,
        fontSize: Math.max(9, Math.round(size * 0.205)),
      }}
    >
      {meta.glyph}
    </div>
  );
}

export function FileCard({ item, showSession = true }: { item: Deliverable; showSession?: boolean }) {
  const { clock, saved, saving } = useApp();
  void clock;
  const title = item.title || item.name;
  const meta = KIND_META[item.kind] ?? KIND_META.other;
  const subtitleIsSession = item.path === item.name && !!item.sessionTitle;
  const subtitle = item.path !== item.name ? item.path : item.sessionTitle || meta.label;
  const isSaved = !!saved[item.id];
  const isSavingThis = saving.active && saving.current === item.name;
  return (
    <button
      type="button"
      className="file-card"
      onClick={() =>
        navigate({ name: "file", dir: item.directory, path: item.path, session: item.sessionID })
      }
    >
      <FileTile kind={item.kind} />
      <div className="file-card-main">
        <div className="file-card-title">{title}</div>
        <div className="file-card-sub">
          {subtitle ? <span className="truncate">{subtitle}</span> : <span>{meta.label}</span>}
        </div>
        <div className="file-card-meta">
          {item.origin === "agent" && <span className="badge badge-accent">Shared</span>}
          {isSaved && (
            <span className="badge badge-saved">
              <Icon name="check" size={10} strokeWidth={2.6} />
              Saved
            </span>
          )}
          {!isSaved && isSavingThis && <span className="badge badge-saving">Saving…</span>}
          {showSession && item.sessionTitle && !subtitleIsSession && (
            <span className="truncate meta-chip">{item.sessionTitle}</span>
          )}
          {item.size !== undefined && <span>{formatBytes(item.size)}</span>}
          <span>{timeAgo(item.updatedAt)}</span>
        </div>
        {item.note && <div className="file-card-note">{item.note}</div>}
      </div>
      <Icon name="chevronRight" size={18} className="file-card-chevron" />
    </button>
  );
}

export function EmptyState({
  icon = "inbox",
  art,
  title,
  children,
  action,
}: {
  icon?: React.ComponentProps<typeof Icon>["name"];
  art?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      {art ? (
        <div className="empty-art-wrap">{art}</div>
      ) : (
        <div className="empty-icon">
          <Icon name={icon} size={28} />
        </div>
      )}
      <div className="empty-title">{title}</div>
      {children && <div className="empty-text">{children}</div>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
