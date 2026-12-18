import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "../state";
import { Icon } from "../components/Icon";
import { Preview } from "../components/Preview";
import { Sheet, SheetAction } from "../components/Sheet";
import { KIND_META, baseName, dirKey, formatBytes, formatDateTime, kindOfName, parentDir, timeAgo, toPosix } from "../lib/kinds";
import { goBack, navigate } from "../lib/router";
import { copyText, downloadBlob, shareBlob } from "../lib/share";
import { isFreshSaved } from "../lib/offline";
import type { Api } from "../lib/api";
import type { Deliverable } from "../lib/types";

function projectName(directory: string): string {
  return baseName(toPosix(directory).replace(/\/+$/, ""));
}

async function resolveDirectory(
  api: Api,
  params: { dir?: string; path: string; session?: string },
  candidates: Deliverable[],
  projectDirs: string[],
  offline: boolean,
): Promise<string | null> {
  if (params.dir) return params.dir;
  if (params.session && !offline) {
    try {
      const info = await api.session(params.session);
      const loc = info?.location?.directory;
      if (loc) return loc;
    } catch {
      // fall through
    }
  }
  let matches = candidates.filter((item) => item.directory && item.path === params.path);
  if (params.session) {
    const sameSession = matches.filter((item) => item.sessionID === params.session);
    if (sameSession.length > 0) matches = sameSession;
  }
  const unique = [...new Set(matches.map((item) => dirKey(item.directory)))];
  if (unique.length === 1 && matches[0]) return matches[0].directory;
  if (!offline) {
    const matchingProjects = projectDirs.filter((dir) => matches.some((m) => dirKey(m.directory) === dirKey(dir)));
    if (matchingProjects.length === 1) return matchingProjects[0];
    if (new Set(projectDirs.map((d) => dirKey(d))).size === 1 && projectDirs[0]) return projectDirs[0];
  }
  return null;
}

export function FileViewPage({ dir, path, session }: { dir?: string; path: string; session?: string }) {
  const app = useApp();
  const { api, deliverables, projects, refresh, toast, offline, saved, saveFile, readSavedBlob, removeSavedFile } = app;

  const [resolvedDir, setResolvedDir] = useState<string | null>(dir ?? null);
  const [resolving, setResolving] = useState(!dir);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState<"share" | "download" | "save" | null>(null);
  const [removedId, setRemovedId] = useState<string | null>(null);

  const name = baseName(path);
  const kind = kindOfName(name);
  const projectDirs = useMemo(() => projects.map((project) => project.canonical), [projects]);

  useEffect(() => {
    if (dir) {
      setResolvedDir(dir);
      setResolving(false);
      setResolveError(null);
      return;
    }
    let cancelled = false;
    setResolving(true);
    setResolveError(null);
    resolveDirectory(api, { dir, path, session }, deliverables, projectDirs, offline)
      .then((result) => {
        if (cancelled) return;
        if (result) {
          setResolvedDir(result);
        } else {
          setResolveError(
            offline
              ? "Couldn't find this file in the copies saved on this phone. Open it from Files instead."
              : "Couldn't tell which project this file belongs to. Open it from Files or Browse instead.",
          );
        }
        setResolving(false);
      })
      .catch(() => {
        if (cancelled) return;
        setResolveError("Couldn't resolve this file's project.");
        setResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, dir, path, session, deliverables, projectDirs, offline]);

  const deliverable = useMemo(() => {
    if (!resolvedDir) return undefined;
    const targetDir = toPosix(resolvedDir).toLowerCase();
    return deliverables.find((item) => toPosix(item.directory).toLowerCase() === targetDir && item.path === path);
  }, [deliverables, resolvedDir, path]);

  const localSaved = deliverable ? saved[deliverable.id] : undefined;
  const isSaved = !!localSaved;
  const removed = !!deliverable && removedId === deliverable.id;
  const sessionID = deliverable?.sessionID ?? session;
  const sessionTitle = deliverable?.sessionTitle;
  const freshLocal = !!(deliverable && localSaved && isFreshSaved(localSaved, deliverable));

  const loadBlob = useCallback(() => {
    if (!resolvedDir) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    setBlob(null);
    void (async () => {
      try {
        if (offline || freshLocal) {
          const local = deliverable ? await readSavedBlob(deliverable.id) : null;
          if (controller.signal.aborted) return;
          if (local) {
            setBlob(local);
            setLoading(false);
            return;
          }
          if (offline) {
            setLoadError("Not saved on this phone yet — reconnect to your computer to view or save it.");
            setLoading(false);
            return;
          }
        }
        const remote = await api.readFileBlob(resolvedDir, path, controller.signal);
        if (controller.signal.aborted) return;
        setBlob(remote);
        setLoading(false);
      } catch (error: any) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (deliverable) {
          try {
            const local = await readSavedBlob(deliverable.id);
            if (local && !controller.signal.aborted) {
              setBlob(local);
              setLoading(false);
              return;
            }
          } catch {
            // fall through to error
          }
        }
        setLoadError(
          error?.status === 404
            ? "This file no longer exists on the computer (it may have been moved or deleted)."
            : error?.message || "Could not load this file.",
        );
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [api, resolvedDir, path, offline, freshLocal, deliverable, reloadKey]);

  useEffect(() => {
    if (!resolvedDir) return;
    return loadBlob();
  }, [resolvedDir, loadBlob, reloadKey]);

  async function onShare() {
    if (!blob || busy) return;
    setBusy("share");
    try {
      const outcome = await shareBlob(blob, name, {
        title: deliverable?.title || name,
        text: deliverable?.note,
      });
      if (outcome === "shared") toast("Shared");
      else if (outcome === "downloaded") toast("Sharing isn't available here — downloaded instead");
    } catch {
      toast("Couldn't share this file");
    } finally {
      setBusy(null);
    }
  }

  function onDownload() {
    if (!blob) return;
    downloadBlob(blob, name);
    toast("Download started");
  }

  async function onSaveToPhone() {
    if (!deliverable || busy) return;
    setBusy("save");
    const result = await saveFile(deliverable);
    toast(result.ok ? "Saved on this phone" : result.message ?? "Couldn't save this file");
    setBusy(null);
    setSheetOpen(false);
  }

  async function onRemoveFromPhone() {
    if (!deliverable) return;
    await removeSavedFile(deliverable.id);
    toast("Copy removed from this phone");
    setSheetOpen(false);
  }

  async function onCopyPath() {
    if (!resolvedDir) return;
    const ok = await copyText(`${resolvedDir.replace(/[\\/]+$/, "")}/${path}`);
    toast(ok ? "Path copied" : "Couldn't copy path");
    setSheetOpen(false);
  }

  async function onRemove() {
    if (!deliverable) return;
    try {
      await api.rpc("remove", { id: deliverable.id });
      setRemovedId(deliverable.id);
      toast("Removed from Pocket (the file itself is untouched)");
      void refresh({ silent: true });
    } catch {
      toast("Couldn't remove this item");
    }
    setSheetOpen(false);
  }

  const size = blob?.size ?? deliverable?.size;
  const meta = KIND_META[kind] ?? KIND_META.other;
  const parent = parentDir(path);

  return (
    <div className="detail-page">
      <div className="airmail-rail" aria-hidden="true" />
      <header className="detail-bar">
        <button type="button" className="icon-btn bordered" onClick={() => goBack({ name: "home" })} aria-label="Back">
          <Icon name="back" size={20} />
        </button>
        <div className="detail-title">
          <div className="detail-name">{name}</div>
          <div className="detail-sub">{resolvedDir ? `${projectName(resolvedDir)}${parent ? ` / ${parent}` : ""}` : "…"}</div>
        </div>
        <button type="button" className="icon-btn bordered" onClick={() => setSheetOpen(true)} aria-label="More actions">
          <Icon name="more" size={20} />
        </button>
      </header>

      <div className="detail-scroll">
        {(deliverable?.title || deliverable?.note) && !removed && (
          <div className="detail-info">
            {deliverable?.title && <div className="detail-info-title">{deliverable.title}</div>}
            {deliverable?.note && <div className="detail-info-note">{deliverable.note}</div>}
          </div>
        )}

        <div className="detail-meta-row">
          {deliverable && !removed && <span className="badge badge-accent">Shared</span>}
          {isSaved && (
            <span className="badge badge-saved">
              <Icon name="check" size={10} strokeWidth={2.6} />
              Saved on phone
            </span>
          )}
          <span className="badge">{meta.label}</span>
          {size !== undefined && <span className="meta-chip">{formatBytes(size)}</span>}
          {deliverable?.updatedAt && <span className="meta-chip">{timeAgo(deliverable.updatedAt)}</span>}
          {sessionID && (
            <button type="button" className="meta-link" onClick={() => navigate({ name: "session", id: sessionID })}>
              {sessionTitle ? truncate(sessionTitle, 28) : "View session"}
              <Icon name="chevronRight" size={12} />
            </button>
          )}
        </div>

        <div className="preview-card">
          {resolving ? (
            <div className="preview-loading">
              <div className="spinner" />
              <span>Finding file…</span>
            </div>
          ) : resolveError ? (
            <div className="preview-fallback">
              <Icon name="info" size={22} />
              <div>{resolveError}</div>
            </div>
          ) : loading ? (
            <div className="preview-loading">
              <div className="spinner" />
              <span>{offline ? "Opening saved copy…" : "Loading file…"}</span>
            </div>
          ) : loadError ? (
            <div className="preview-fallback">
              <Icon name="info" size={22} />
              <div>{loadError}</div>
              {!offline && (
                <button type="button" className="btn btn-secondary btn-small" onClick={() => setReloadKey((value) => value + 1)}>
                  <Icon name="refresh" size={16} />
                  Retry
                </button>
              )}
            </div>
          ) : blob ? (
            <Preview kind={kind} name={name} blob={blob} />
          ) : null}
        </div>

        {resolvedDir && (
          <div className="path-line">
            <Icon name="folder" size={14} />
            <span>{resolvedDir.replace(/[\\/]+$/, "")}/</span>
            <span className="path-strong">{path}</span>
          </div>
        )}
        {deliverable?.mtime && <div className="path-line subtle">Modified {formatDateTime(deliverable.mtime)}</div>}
      </div>

      <footer className="detail-actions">
        <button type="button" className="btn btn-primary grow" disabled={!blob || !!busy} onClick={() => void onShare()}>
          {busy === "share" ? <span className="spinner spinner-light" /> : <Icon name="share" size={19} />}
          Share
        </button>
        <button type="button" className="btn btn-secondary btn-icon" disabled={!blob} onClick={onDownload} aria-label="Download">
          <Icon name="download" size={20} />
        </button>
      </footer>

      <Sheet open={sheetOpen} title={name} onClose={() => setSheetOpen(false)}>
        <SheetAction
          icon="share"
          label="Share file"
          hint="Send to WhatsApp, Drive, or any app"
          onClick={() => {
            setSheetOpen(false);
            void onShare();
          }}
        />
        <SheetAction icon="download" label="Download" hint="Save this file on your phone" onClick={() => { setSheetOpen(false); onDownload(); }} />
        {deliverable && !offline && !isSaved && (
          <SheetAction
            icon="inbox"
            label="Save to this phone"
            hint="Opens even when your computer is off"
            onClick={() => void onSaveToPhone()}
          />
        )}
        {deliverable && isSaved && (
          <SheetAction
            icon="trash"
            label="Remove copy from this phone"
            hint="The original stays on your computer"
            danger
            onClick={() => void onRemoveFromPhone()}
          />
        )}
        <SheetAction icon="copy" label="Copy full path" hint={resolvedDir ? `${resolvedDir}/${path}` : path} onClick={() => void onCopyPath()} />
        {!offline && (
          <SheetAction icon="refresh" label="Reload file" onClick={() => { setSheetOpen(false); setReloadKey((value) => value + 1); }} />
        )}
        {sessionID && (
          <SheetAction
            icon="inbox"
            label="View session"
            hint="See every file changed in this session"
            onClick={() => {
              setSheetOpen(false);
              navigate({ name: "session", id: sessionID });
            }}
          />
        )}
        {deliverable && !removed && !offline && (
          <SheetAction icon="trash" label="Remove from Pocket" hint="Hides it from your list; the file stays on your computer" danger onClick={() => void onRemove()} />
        )}
      </Sheet>
    </div>
  );
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
