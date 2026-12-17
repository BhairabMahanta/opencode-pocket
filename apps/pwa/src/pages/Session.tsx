import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "../state";
import { FileCard, EmptyState } from "../components/FileCard";
import { EmptyEnvelope } from "../components/Illustration";
import { Icon } from "../components/Icon";
import { fetchChanges } from "../lib/api";
import { formatDateTime } from "../lib/kinds";
import { goBack } from "../lib/router";
import type { ChangeRecord, Deliverable, SessionInfo } from "../lib/types";

export function SessionPage({ id }: { id: string }) {
  const { api, deliverables, refresh, offline } = useApp();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [changes, setChanges] = useState<ChangeRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (offline) {
      const savedItems = deliverables.filter((item) => item.sessionID === id);
      setSession({
        id,
        title: savedItems[0]?.sessionTitle,
        location: { directory: savedItems[0]?.directory },
      });
      setChanges(
        savedItems.map((item) => ({
          id: item.id,
          path: item.path,
          directory: item.directory,
          name: item.name,
          kind: item.kind,
          sessionID: id,
          origin: item.origin,
          at: item.updatedAt,
        })),
      );
      setLoading(false);
      return;
    }
    try {
      const [info, records] = await Promise.all([api.session(id), fetchChanges(api, id)]);
      setSession(info);
      setChanges(records);
      setLoading(false);
    } catch (err: any) {
      setError(err?.message ?? "Could not load this session");
      setLoading(false);
    }
  }, [api, id, offline, deliverables]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const items = useMemo(() => {
    const map = new Map<string, Deliverable>();
    for (const change of changes ?? []) {
      const key = `${change.directory.toLowerCase()}::${change.path}`;
      const existing = map.get(key);
      if (existing && existing.updatedAt >= change.at) continue;
      map.set(key, {
        id: change.id,
        path: change.path,
        directory: change.directory,
        name: change.name,
        kind: change.kind,
        origin: change.origin,
        createdAt: change.at,
        updatedAt: change.at,
        sessionID: change.sessionID,
        sessionTitle: session?.title,
      });
    }
    for (const item of deliverables) {
      if (item.sessionID !== id) continue;
      const key = `${item.directory.toLowerCase()}::${item.path}`;
      const existing = map.get(key);
      if (!existing || item.updatedAt >= existing.updatedAt) map.set(key, item);
    }
    return [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [changes, deliverables, id, session?.title]);

  const title = session?.title || "Session";

  return (
    <div className="detail-page">
      <div className="airmail-rail" aria-hidden="true" />
      <header className="detail-bar">
        <button type="button" className="icon-btn bordered" onClick={() => goBack({ name: "home" })} aria-label="Back">
          <Icon name="back" size={20} />
        </button>
        <div className="detail-title">
          <div className="detail-name">Session</div>
          <div className="detail-sub">Files changed &amp; ready to share</div>
        </div>
        <button
          type="button"
          className={`icon-btn bordered${loading ? " spinning" : ""}`}
          onClick={() => {
            void load();
            void refresh({ silent: true });
          }}
          aria-label="Refresh"
        >
          <Icon name="refresh" size={19} />
        </button>
      </header>

      <div className="detail-scroll">
        <div className="session-card">
          <div className="session-title">{title}</div>
          <div className="session-meta">
            {session?.agent && <span className="badge">{session.agent}</span>}
            {session?.location?.directory && <span className="meta-chip mono">{session.location.directory}</span>}
            {session?.time?.created && <span className="meta-chip">{formatDateTime(session.time.created)}</span>}
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            <Icon name="info" size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="section-head">
          <h2 className="section-title">Files in this session</h2>
          <span className="section-rule" aria-hidden="true" />
          <span className="section-count">{items.length}</span>
        </div>
        {loading && items.length === 0 ? (
          <div className="manifest">
            {[0, 1].map((index) => (
              <div className="file-card skeleton" key={index}>
                <div className="file-tile skeleton-tile" />
                <div className="skeleton-lines">
                  <div className="skeleton-line w-60" />
                  <div className="skeleton-line w-40" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState art={<EmptyEnvelope />} title="No files changed yet">
            When the agent creates or edits files in this session they'll show up here.
          </EmptyState>
        ) : (
          <div className="manifest">
            {items.map((item) => (
              <FileCard item={item} key={`${item.directory}:${item.path}`} showSession={false} />
            ))}
          </div>
        )}
        <div className="hint-line center">Continue the conversation in the OpenCode app.</div>
      </div>
    </div>
  );
}
