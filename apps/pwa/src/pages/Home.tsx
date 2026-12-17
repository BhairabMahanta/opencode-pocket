import { useMemo, useState } from "react";
import { useApp } from "../state";
import { Shell } from "../components/Shell";
import { EmptyState, FileCard } from "../components/FileCard";
import { EmptyEnvelope } from "../components/Illustration";
import { Icon } from "../components/Icon";
import { dayGroup } from "../lib/kinds";
import { navigate } from "../lib/router";

type Filter = "all" | "shared" | "docs" | "media" | "other";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "shared", label: "Shared" },
  { id: "docs", label: "Docs" },
  { id: "media", label: "Media" },
  { id: "other", label: "Code & more" },
];

export function HomePage() {
  const { deliverables, loaded, refresh, offline, saving, saved } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deliverables.filter((item) => {
      if (filter === "shared" && item.origin !== "agent") return false;
      if (filter === "docs" && !["pdf", "doc", "sheet", "slides", "text", "html"].includes(item.kind)) return false;
      if (filter === "media" && !["image", "video", "audio"].includes(item.kind)) return false;
      if (filter === "other" && !["code", "archive", "other"].includes(item.kind)) return false;
      if (!q) return true;
      return [item.name, item.path, item.title, item.note, item.sessionTitle]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [deliverables, query, filter]);

  const groups = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const label = dayGroup(item.updatedAt);
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(item);
    }
    return [...map.entries()];
  }, [filtered]);

  const hasAny = deliverables.length > 0;
  const sharedCount = deliverables.filter((item) => item.origin === "agent").length;
  const total = deliverables.length;

  return (
    <Shell active="files">
      <div className="masthead">
        <div className="masthead-row">
          <h1 className="masthead-title">Files</h1>
          {hasAny && (
            <div className="tally" aria-label={`${sharedCount} shared, ${total - sharedCount} auto-detected`}>
              <span className="tally-num">{String(total).padStart(2, "0")}</span>
              <span className="tally-label">
                {sharedCount} shared
                <br />
                {total - sharedCount} auto
              </span>
            </div>
          )}
        </div>
        <p className="masthead-sub">
          {offline ? (
            <>
              Saved on this phone, <em>ready offline.</em>
            </>
          ) : (
            <>
              What your agent made, <em>ready to share.</em>
            </>
          )}
        </p>
      </div>

      {saving.active && (
        <div className="saving-line" role="status">
          <span className="spinner" />
          <span>
            Saving {Math.min(saving.done + 1, saving.total)} of {saving.total} to this phone
            {saving.current ? ` · ${saving.current}` : ""}
          </span>
        </div>
      )}

      {hasAny && (
        <>
          <div className="search-box">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Search files, sessions, notes…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search files"
            />
            {query && (
              <button type="button" className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
          <div className="chip-row" role="tablist" aria-label="Filter files">
            {FILTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={filter === entry.id}
                className={`chip${filter === entry.id ? " chip-active" : ""}`}
                onClick={() => setFilter(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </>
      )}

      {!loaded && (
        <div className="manifest">
          {[0, 1, 2].map((index) => (
            <div className="file-card skeleton" key={index}>
              <div className="file-tile skeleton-tile" />
              <div className="skeleton-lines">
                <div className="skeleton-line w-60" />
                <div className="skeleton-line w-40" />
              </div>
            </div>
          ))}
        </div>
      )}

      {loaded && !hasAny && (
        <EmptyState
          art={<EmptyEnvelope />}
          title={offline ? "Nothing saved here yet" : "No deliveries yet"}
          action={
            offline ? (
              <button type="button" className="btn btn-secondary" onClick={() => void refresh()}>
                <Icon name="refresh" size={18} />
                Try reconnecting
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => navigate({ name: "browse" })}>
                <Icon name="folder" size={18} />
                Browse project files
              </button>
            )
          }
        >
          {offline
            ? "You're offline and this phone doesn't have any saved copies yet. Reconnect to your computer while auto-save is on and your files will download here."
            : "Ask your agent for something — a PDF, a report, an image — and it lands here when the turn finishes. Files the agent shares with pocket_share get a tappable link in the chat too."}
          {!offline && (
            <button type="button" className="link-btn compact" onClick={() => void refresh()}>
              <Icon name="refresh" size={15} />
              Refresh
            </button>
          )}
        </EmptyState>
      )}

      {loaded && hasAny && filtered.length === 0 && (
        <EmptyState icon="search" title="No matches">
          {query ? `Nothing matches “${query}”` : "Nothing in this category yet"} — try another filter or clear the search.
        </EmptyState>
      )}

      {groups.map(([label, items]) => (
        <section className="section" key={label}>
          <div className="section-head">
            <h2 className="section-title">{label}</h2>
            <span className="section-rule" aria-hidden="true" />
            <span className="section-count">
              {items.length} {items.length === 1 ? "file" : "files"}
            </span>
          </div>
          <div className="manifest">
            {items.map((item) => (
              <FileCard item={item} key={item.id} />
            ))}
          </div>
        </section>
      ))}
    </Shell>
  );
}
