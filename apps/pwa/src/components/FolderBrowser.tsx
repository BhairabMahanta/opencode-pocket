import { useEffect, useMemo, useState } from "react";
import { useApp } from "../state";
import { Icon } from "./Icon";
import {
  browseCrumbs,
  browseParent,
  browseRootOf,
  isBrowsableSubfolder,
  isBrowseTraversal,
  isFolderBrowsePath,
  isSafeRoot,
  joinBrowsePath,
  normalizeBrowseDir,
} from "../lib/safety";

/**
 * Folder picker used by New chat and Browse. It lists folder names starting
 * at a drive root (D:/ on this computer) so projects OpenCode has not opened
 * yet can still be found. Only normal, safe project folders can be chosen —
 * whole drives, system folders and home folders are navigation-only.
 */
export function FolderBrowser({
  roots,
  startPath,
  onPick,
  onCancel,
  pickLabel = "Use this folder",
  pickHint = "New chats in this folder run inside it on your computer.",
  busy = false,
  defaultPickHint,
}: {
  roots: string[];
  startPath?: string | null;
  onPick: (directory: string) => void;
  onCancel?: () => void;
  pickLabel?: string;
  pickHint?: string;
  busy?: boolean;
  /** Shown when the folder can't be picked (drive root / home / traversal folder). */
  defaultPickHint?: string;
}) {
  const { api } = useApp();
  const [path, setPath] = useState<string>(() => {
    const start = normalizeBrowseDir(startPath ?? "");
    if (start && isFolderBrowsePath(start)) return start;
    return roots[0] ?? "";
  });
  const [folders, setFolders] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  // If roots arrive after the first render and nothing is open yet, start at the first root.
  useEffect(() => {
    if (!path && roots.length > 0) setPath(roots[0]!);
  }, [path, roots]);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setFolders([]);
    api
      .listFolders(path, { signal: controller.signal })
      .then((list) => {
        if (controller.signal.aborted) return;
        const clean = list
          .filter((name) => isBrowsableSubfolder(path, name))
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
        setFolders(clean);
        setLoading(false);
      })
      .catch((err: any) => {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        setFolders([]);
        setError(err?.message ?? "Could not list this folder.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [api, path, nonce]);

  const crumbs = useMemo(() => browseCrumbs(path), [path]);
  const parent = path ? browseParent(path) : null;
  const activeRoot = path ? browseRootOf(path)?.toLowerCase() : null;
  const canPick = !!path && isSafeRoot(path) && !isBrowseTraversal(path);
  const isRoot = !!path && (path === "/" || /^[a-z]:\/$/i.test(path));

  if (!path) {
    return (
      <div className="folder-browser">
        <div className="folder-state">
          <Icon name="folder" size={20} />
          <span>No folders to browse yet. Open a project in OpenCode first, then try again.</span>
        </div>
        {onCancel && (
          <div className="folder-foot-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="folder-browser">
      {roots.length > 1 && (
        <div className="folder-roots" role="group" aria-label="Drives">
          {roots.map((root) => (
            <button
              key={root}
              type="button"
              className={`folder-root${activeRoot === root.toLowerCase() ? " active" : ""}`}
              onClick={() => setPath(root)}
            >
              <Icon name="server" size={14} />
              {root === "/" ? "Computer" : `${root.replace(/\/$/, "")} drive`}
            </button>
          ))}
        </div>
      )}

      <div className="folder-nav">
        <button
          type="button"
          className="folder-up"
          onClick={() => parent && setPath(parent)}
          disabled={!parent}
          aria-label="Go up one folder"
          title="Up one folder"
        >
          <Icon name="arrowUp" size={15} />
          <span>Up</span>
        </button>
        <nav className="folder-crumbs" aria-label="Folder path">
          {crumbs.map((crumb, index) => {
            const current = index === crumbs.length - 1;
            return (
              <span className="folder-crumb-wrap" key={crumb.path}>
                {index > 0 && (
                  <span className="folder-crumb-sep" aria-hidden="true">
                    /
                  </span>
                )}
                <button
                  type="button"
                  className={`folder-crumb${current ? " current" : ""}`}
                  onClick={() => setPath(crumb.path)}
                  aria-current={current ? "location" : undefined}
                >
                  {crumb.label}
                </button>
              </span>
            );
          })}
        </nav>
      </div>

      <div className="folder-path-line" title={path}>
        <span className="folder-path-label">Folder</span>
        <code>{path}</code>
      </div>

      <div className="folder-list" aria-label={`Folders in ${path}`} aria-busy={loading}>
        {loading ? (
          <div className="folder-state" role="status">
            <span className="spinner" />
            <span>Reading folders…</span>
          </div>
        ) : error ? (
          <div className="folder-state folder-state-error" role="alert">
            <span>{error}</span>
            <button type="button" className="link-btn compact" onClick={() => setNonce((value) => value + 1)}>
              <Icon name="refresh" size={14} />
              Retry
            </button>
          </div>
        ) : folders.length === 0 ? (
          <div className="folder-state">
            <Icon name="folder" size={20} />
            <span>No folders inside this one.</span>
          </div>
        ) : (
          folders.map((name) => {
            const child = joinBrowsePath(path, name);
            return (
              <button
                key={name}
                type="button"
                className="folder-row"
                onClick={() => child && setPath(child)}
                title={child ?? name}
              >
                <span className="folder-row-icon">
                  <Icon name="folder" size={18} />
                </span>
                <span className="folder-row-name">{name}</span>
                <Icon name="chevronRight" size={16} className="row-chevron" />
              </button>
            );
          })
        )}
      </div>

      <div className="folder-foot">
        {canPick ? (
          <p className="folder-foot-note">
            <Icon name="folder" size={14} />
            <span>{pickHint}</span>
          </p>
        ) : (
          <p className="folder-foot-note muted">
            <Icon name="info" size={14} />
            <span>
              {defaultPickHint ??
                (isRoot
                  ? "Open a folder inside this drive to choose it — whole drives aren't project folders."
                  : "Open a normal project folder inside this one to choose it.")}
            </span>
          </p>
        )}
        <div className="folder-foot-actions">
          {onCancel && (
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canPick || busy}
            onClick={() => canPick && onPick(path)}
          >
            {busy ? <span className="spinner spinner-light" /> : <Icon name="folder" size={17} />}
            {busy ? "Opening…" : pickLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
