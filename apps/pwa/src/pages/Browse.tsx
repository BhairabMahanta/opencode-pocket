import { useEffect, useMemo, useState } from "react";
import { useApp } from "../state";
import { Shell } from "../components/Shell";
import { EmptyState, FileTile } from "../components/FileCard";
import { Icon } from "../components/Icon";
import { baseName, kindOfName, parentDir, toPosix } from "../lib/kinds";
import { navigate } from "../lib/router";
import type { FsEntry } from "../lib/types";

function projectName(directory: string): string {
  return baseName(directory.replace(/\\/g, "/").replace(/\/+$/, ""));
}

export function BrowsePage({ dir, path }: { dir?: string; path?: string }) {
  if (!dir) return <ProjectPicker />;
  return <FolderView dir={dir} path={path ?? ""} />;
}

function ProjectPicker() {
  const { projects, deliverables } = useApp();
  const directories = useMemo(() => {
    const seen = new Map<string, { directory: string; label: string; source: string }>();
    for (const project of projects) {
      const key = toPosix(project.canonical).toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, {
          directory: project.canonical,
          label: projectName(project.canonical),
          source: project.vcs ? "Git project" : "Project",
        });
      }
    }
    for (const item of deliverables) {
      const key = toPosix(item.directory).toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, { directory: item.directory, label: projectName(item.directory), source: "From files" });
      }
    }
    return [...seen.values()];
  }, [projects, deliverables]);

  return (
    <Shell active="browse">
      <div className="page-head">
        <div>
          <h1 className="page-title">Browse</h1>
          <p className="page-sub">Every file in your projects — not just the ones you shared</p>
        </div>
      </div>
      {directories.length === 0 ? (
        <EmptyState icon="folder" title="No projects found">
          Start a session on your computer and ask your agent to create something. Its project will show up here.
        </EmptyState>
      ) : (
        <div className="card-list">
          {directories.map((entry) => (
            <button
              key={entry.directory}
              type="button"
              className="row-btn"
              onClick={() => navigate({ name: "browse", dir: entry.directory, path: "" })}
            >
              <span className="row-tile folder-tile">
                <Icon name="folder" size={22} />
              </span>
              <span className="row-main">
                <span className="row-title">{entry.label}</span>
                <span className="row-sub">{entry.directory}</span>
              </span>
              <Icon name="chevronRight" size={18} className="row-chevron" />
            </button>
          ))}
        </div>
      )}
    </Shell>
  );
}

function FolderView({ dir, path }: { dir: string; path: string }) {
  const { api } = useApp();
  const [entries, setEntries] = useState<FsEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [searchResults, setSearchResults] = useState<FsEntry[] | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setFilter("");
    setSearchResults(null);
    setSearching(false);
  }, [dir, path]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setEntries(null);
    api
      .fsList(dir, path || undefined)
      .then((list) => {
        if (controller.signal.aborted) return;
        setEntries(list);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err?.message ?? "Could not load this folder");
        setLoading(false);
      });
    return () => controller.abort();
  }, [api, dir, path]);

  useEffect(() => {
    const q = filter.trim();
    if (q.length < 2) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    const handle = window.setTimeout(() => {
      api
        .fsFind(dir, q, 100)
        .then((list) => {
          const clean = list.filter(
            (entry) => !entry.path.split("/").some((segment) => segment === "node_modules" || segment === ".git"),
          );
          setSearchResults(clean.slice(0, 60));
          setSearching(false);
        })
        .catch(() => {
          setSearchResults([]);
          setSearching(false);
        });
    }, 280);
    return () => window.clearTimeout(handle);
  }, [api, dir, filter]);

  const visible = useMemo(() => {
    if (!entries) return [];
    const q = filter.trim().toLowerCase();
    const list = q.length === 1 ? entries.filter((entry) => baseName(entry.path).toLowerCase().includes(q)) : entries;
    return [...list].sort((a, b) => {
      if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
      return baseName(a.path).localeCompare(baseName(b.path), undefined, { numeric: true, sensitivity: "base" });
    });
  }, [entries, filter]);

  const segments = path ? path.split("/").filter(Boolean) : [];
  const rootName = projectName(dir);

  return (
    <Shell active="browse">
      <button type="button" className="project-bar" onClick={() => navigate({ name: "browse" })}>
        <span className="row-tile folder-tile small">
          <Icon name="folder" size={18} />
        </span>
        <span className="row-main">
          <span className="row-title">{rootName}</span>
          <span className="row-sub">{dir}</span>
        </span>
        <span className="project-change">
          Change
          <Icon name="chevronDown" size={14} />
        </span>
      </button>

      <div className="breadcrumbs" aria-label="Breadcrumb">
        <button type="button" className="crumb" onClick={() => navigate({ name: "browse", dir, path: "" })}>
          {rootName}
        </button>
        {segments.map((segment, index) => {
          const subPath = segments.slice(0, index + 1).join("/");
          const last = index === segments.length - 1;
          return (
            <span className="crumb-wrap" key={subPath}>
              <Icon name="chevronRight" size={13} className="crumb-sep" />
              <button
                type="button"
                className={`crumb${last ? " current" : ""}`}
                onClick={() => navigate({ name: "browse", dir, path: subPath })}
              >
                {segment}
              </button>
            </span>
          );
        })}
      </div>

      <div className="search-box">
        <Icon name="search" size={18} />
        <input
          type="search"
          placeholder="Filter or search this project…"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter files"
        />
        {(filter || searching) && (
          <button type="button" className="search-clear" onClick={() => setFilter("")} aria-label="Clear filter">
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-error">
          <Icon name="info" size={18} />
          <span>{error}</span>
        </div>
      )}

      {searchResults !== null ? (
        <div className="card-list">
          {searching && searchResults.length === 0 && <div className="hint-line">Searching…</div>}
          {!searching && searchResults.length === 0 && (
            <div className="hint-line">No files match “{filter.trim()}”.</div>
          )}
          {searchResults.map((entry) => (
            <EntryRow entry={entry} dir={dir} key={`${entry.type}:${entry.path}`} showParent />
          ))}
        </div>
      ) : loading ? (
        <div className="card-list">
          {[0, 1, 2, 3].map((index) => (
            <div className="row-btn skeleton" key={index}>
              <div className="row-tile skeleton-tile" />
              <div className="skeleton-lines">
                <div className="skeleton-line w-50" />
              </div>
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState icon="folder" title="This folder is empty">
          Files your agent saves here will appear in this list.
        </EmptyState>
      ) : (
        <div className="card-list">
          {visible.map((entry) => (
            <EntryRow entry={entry} dir={dir} key={`${entry.type}:${entry.path}`} />
          ))}
        </div>
      )}
    </Shell>
  );
}

function EntryRow({ entry, dir, showParent = false }: { entry: FsEntry; dir: string; showParent?: boolean }) {
  const name = baseName(entry.path);
  const isDir = entry.type === "directory";
  const kind = kindOfName(name);
  const parent = parentDir(entry.path);
  return (
    <button
      type="button"
      className="row-btn"
      onClick={() => {
        if (isDir) navigate({ name: "browse", dir, path: entry.path });
        else navigate({ name: "file", dir, path: entry.path });
      }}
    >
      {isDir ? (
        <span className="row-tile folder-tile">
          <Icon name="folder" size={22} />
        </span>
      ) : (
        <FileTile kind={kind} size={42} />
      )}
      <span className="row-main">
        <span className="row-title">{name}</span>
        {showParent && parent && <span className="row-sub">{parent}/</span>}
      </span>
      {isDir && <Icon name="chevronRight" size={18} className="row-chevron" />}
    </button>
  );
}
