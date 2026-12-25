import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { useApp } from "../state";
import { Shell } from "../components/Shell";
import { EmptyState, FileTile } from "../components/FileCard";
import { EmptyEnvelope } from "../components/Illustration";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/Sheet";
import { FolderBrowser } from "../components/FolderBrowser";
import { browseRootsFrom } from "../lib/safety";
import { baseName, kindOfName, parentDir, toPosix } from "../lib/kinds";
import { navigate } from "../lib/router";
import type { FsEntry } from "../lib/types";

function projectName(directory: string): string {
  return baseName(directory.replace(/\\/g, "/").replace(/\/+$/, ""));
}

const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? "");
      const comma = value.indexOf(",");
      resolve(comma >= 0 ? value.slice(comma + 1) : value);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

function uploadErrorMessage(code: string | undefined, name: string): string {
  switch (code) {
    case "too-large":
      return `${name} is too large (the server limit is 50 MB).`;
    case "exists":
      return `${name} already exists.`;
    case "file-exists":
      return "A file with that name already exists.";
    case "unsafe-directory":
      return "That folder is outside Pocket's allowed projects.";
    case "invalid-path":
      return "That name is not allowed.";
    case "permission-denied":
      return "Permission denied writing to that folder.";
    case "directory-not-found":
      return "That folder no longer exists.";
    case "empty-file":
      return `${name} is empty.`;
    case "write-failed":
      return `Could not save ${name} on the computer.`;
    default:
      return `Could not upload ${name}. Update the opencode-pocket plugin on your computer and try again.`;
  }
}

export function BrowsePage({ dir, path }: { dir?: string; path?: string }) {
  const { offline } = useApp();
  if (offline) {
    return (
      <Shell active="browse">
        <div className="masthead">
          <div className="masthead-row">
            <h1 className="masthead-title">Browse</h1>
          </div>
          <p className="masthead-sub">
            Live project browsing <em>needs your computer.</em>
          </p>
        </div>
        <EmptyState
          icon="wifiOff"
          title="You're offline"
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate({ name: "home" })}>
              <Icon name="inbox" size={18} />
              Open saved files
            </button>
          }
        >
          Your computer isn't reachable right now. Files saved on this phone are still available under Files — reconnect to
          browse entire projects.
        </EmptyState>
      </Shell>
    );
  }
  if (!dir) return <ProjectPicker />;
  return <FolderView dir={dir} path={path ?? ""} />;
}

function ProjectPicker() {
  const { projects, deliverables } = useApp();
  const [browsing, setBrowsing] = useState(false);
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

  const roots = useMemo(() => browseRootsFrom(directories.map((entry) => entry.directory)), [directories]);

  return (
    <Shell active="browse">
      <div className="masthead">
        <div className="masthead-row">
          <h1 className="masthead-title">Browse</h1>
        </div>
        <p className="masthead-sub">
          Every file in your projects, <em>not just the shared ones.</em>
        </p>
      </div>
      {directories.length === 0 ? (
        <EmptyState
          art={<EmptyEnvelope />}
          title="No projects found"
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate({ name: "home" })}>
              <Icon name="inbox" size={18} />
              Back to Files
            </button>
          }
        >
          Start a session on your computer and ask your agent to create something. Its project will show up here.
        </EmptyState>
      ) : (
        <div className="manifest">
          {directories.map((entry) => (
            <button
              key={entry.directory}
              type="button"
              className="row-btn"
              onClick={() => navigate({ name: "browse", dir: entry.directory, path: "" })}
            >
              <span className="row-tile folder-tile">
                <Icon name="folder" size={21} />
              </span>
              <span className="row-main">
                <span className="row-title">{entry.label}</span>
                <span className="row-sub">{entry.source}</span>
              </span>
              <Icon name="chevronRight" size={18} className="row-chevron" />
            </button>
          ))}
        </div>
      )}

      <button type="button" className="btn btn-secondary btn-block browse-all-btn" onClick={() => setBrowsing(true)}>
        <Icon name="folder" size={18} />
        Browse folders on this computer
      </button>

      <Sheet open={browsing} title="Browse folders" onClose={() => setBrowsing(false)}>
        <FolderBrowser
          roots={roots}
          onPick={(dir) => {
            setBrowsing(false);
            navigate({ name: "browse", dir, path: "" });
          }}
          onCancel={() => setBrowsing(false)}
          pickLabel="Open this folder"
          pickHint="Browse the files inside this folder on your computer."
        />
      </Sheet>
    </Shell>
  );
}

function FolderView({ dir, path }: { dir: string; path: string }) {
  const { api, toast, offline } = useApp();
  const [entries, setEntries] = useState<FsEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [searchResults, setSearchResults] = useState<FsEntry[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [uploading, setUploading] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  async function uploadFiles(files: File[]) {
    if (files.length === 0) return;
    if (offline) {
      toast("Offline — reconnect to upload files.");
      return;
    }
    const existing = new Set((entries ?? []).map((entry) => baseName(entry.path).toLowerCase()));
    let okCount = 0;
    let skipped = 0;
    let firstError = "";
    setUploading(files.length > 1 ? `Uploading 1 of ${files.length}…` : "Uploading…");
    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index]!;
        const safeName = file.name.replace(/[\\/]/g, "_").trim() || "file";
        if (index > 0) setUploading(`Uploading ${index + 1} of ${files.length}…`);
        if (file.size > MAX_UPLOAD_BYTES) {
          firstError ||= `${safeName} is over 40 MB — skipped.`;
          continue;
        }
        if (existing.has(safeName.toLowerCase())) {
          if (!window.confirm(`"${safeName}" already exists in this folder. Replace it?`)) {
            skipped++;
            continue;
          }
        }
        try {
          const data = await fileToBase64(file);
          const target = path ? `${path}/${safeName}` : safeName;
          const result = await api.uploadFile(dir, target, data, true);
          if (result.ok) {
            okCount++;
            existing.add(safeName.toLowerCase());
          } else {
            firstError ||= uploadErrorMessage(result.error, safeName);
          }
        } catch (err: any) {
          firstError ||= err?.message ?? `Could not upload ${safeName}`;
        }
      }
    } finally {
      setUploading(null);
      if (okCount > 0) {
        setReloadNonce((value) => value + 1);
        toast(`Uploaded ${okCount} file${okCount === 1 ? "" : "s"} to ${path ? baseName(path) : projectName(dir)}`);
      }
      if (firstError) toast(firstError + (skipped > 0 ? ` (${skipped} skipped)` : ""));
    }
  }

  const uploadFilesRef = useRef(uploadFiles);
  uploadFilesRef.current = uploadFiles;

  // Paste a clipboard screenshot or file while a folder is open to upload it here.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const pasted = Array.from(event.clipboardData?.files ?? []);
      if (pasted.length === 0) return;
      event.preventDefault();
      const stamp = new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\..*$/, "")
        .replace("T", "-");
      const named = pasted.map((file, index) => {
        const raw = (file.name || "").trim().toLowerCase();
        if (raw && raw !== "image.png" && raw !== "image.jpg" && raw !== "image.jpeg" && raw !== "blob") return file;
        const type = file.type || "image/png";
        const ext = type.startsWith("image/")
          ? type.slice("image/".length).replace("jpeg", "jpg").split("+")[0] || "png"
          : "bin";
        return new File([file], `screenshot-${stamp}${index > 0 ? `-${index + 1}` : ""}.${ext}`, { type });
      });
      void uploadFilesRef.current(named);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  function onFolderDragOver(event: DragEvent<HTMLDivElement>) {
    if (!event.dataTransfer?.types?.includes("Files")) return;
    event.preventDefault();
    setDragActive(true);
  }

  function onFolderDragLeave(event: DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragActive(false);
  }

  function onFolderDrop(event: DragEvent<HTMLDivElement>) {
    if (!event.dataTransfer?.files?.length) return;
    event.preventDefault();
    setDragActive(false);
    void uploadFiles(Array.from(event.dataTransfer.files));
  }

  async function createFolder() {
    if (offline) {
      toast("Offline — reconnect to create folders.");
      return;
    }
    const raw = window.prompt("New folder name");
    if (raw === null) return;
    const name = raw.trim();
    if (!name) return;
    if (name === "." || name === ".." || /[\\/]/.test(name)) {
      toast("Enter a folder name without slashes.");
      return;
    }
    try {
      const target = path ? `${path}/${name}` : name;
      const result = await api.createFolder(dir, target);
      if (result.ok) {
        setReloadNonce((value) => value + 1);
        toast(`Created folder “${name}”`);
      } else if (result.error === "exists") {
        toast(`A folder named “${name}” already exists.`);
      } else {
        toast(uploadErrorMessage(result.error, name));
      }
    } catch (err: any) {
      toast(err?.message ?? "Could not create folder");
    }
  }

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
  }, [api, dir, path, reloadNonce]);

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
      <div
        className={`browse-drop${dragActive ? " is-over" : ""}`}
        onDragOver={onFolderDragOver}
        onDragLeave={onFolderDragLeave}
        onDrop={onFolderDrop}
      >
        {dragActive && (
          <div className="browse-drop-hint">
            <Icon name="paperclip" size={16} />
            Drop files or screenshots to upload them here
          </div>
        )}
      <div className="browse-top">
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
                <span className="crumb-sep">/</span>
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

        <div className="browse-actions">
          <input
            ref={uploadInputRef}
            type="file"
            multiple
            className="composer-file"
            tabIndex={-1}
            aria-label="Upload files to this folder"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (files.length > 0) void uploadFiles(files);
            }}
          />
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="composer-file"
            tabIndex={-1}
            aria-label="Upload photos or screenshots to this folder"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (files.length > 0) void uploadFiles(files);
            }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-small"
            disabled={!!uploading || offline || loading}
            onClick={() => uploadInputRef.current?.click()}
          >
            {uploading ? <span className="spinner" /> : <Icon name="plus" size={15} />}
            {uploading || "Upload files"}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            disabled={!!uploading || offline || loading}
            onClick={() => photoInputRef.current?.click()}
          >
            <Icon name="image" size={15} />
            Photos
          </button>
          <button type="button" className="btn btn-ghost btn-small" disabled={!!uploading || offline || loading} onClick={() => void createFolder()}>
            <Icon name="folder" size={15} />
            New folder
          </button>
          <span className="browse-upload-note">
            {offline
              ? "Offline — reconnect to upload"
              : `Uploads go to this folder on your computer · files, photos or screenshots up to 40 MB each · paste or drop too`}
          </span>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <Icon name="info" size={18} />
          <span>{error}</span>
        </div>
      )}

      {searchResults !== null ? (
        <div className="manifest">
          {searching && searchResults.length === 0 && <div className="hint-line">Searching…</div>}
          {!searching && searchResults.length === 0 && <div className="hint-line">No files match “{filter.trim()}”.</div>}
          {searchResults.map((entry) => (
            <EntryRow entry={entry} dir={dir} key={`${entry.type}:${entry.path}`} showParent />
          ))}
        </div>
      ) : loading ? (
        <div className="manifest">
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
        <EmptyState
          art={<EmptyEnvelope />}
          title="This folder is empty"
          action={
            <button type="button" className="btn btn-secondary" onClick={() => navigate({ name: "browse", dir, path: segments.slice(0, -1).join("/") })}>
              <Icon name="back" size={17} />
              Go up
            </button>
          }
        >
          Files your agent saves here will appear in this list.
        </EmptyState>
      ) : (
        <div className="manifest">
          {visible.map((entry) => (
            <EntryRow entry={entry} dir={dir} key={`${entry.type}:${entry.path}`} />
          ))}
        </div>
      )}
      </div>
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
          <Icon name="folder" size={21} />
        </span>
      ) : (
        <FileTile kind={kind} size={42} />
      )}
      <span className="row-main">
        <span className="row-title">{name}</span>
        {showParent && parent && <span className="row-sub">{parent}/</span>}
      </span>
      {isDir ? (
        <Icon name="chevronRight" size={18} className="row-chevron" />
      ) : (
        <Icon name="arrowRight" size={16} className="row-chevron" />
      )}
    </button>
  );
}
