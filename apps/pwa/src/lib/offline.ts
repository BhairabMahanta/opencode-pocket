import type { Deliverable } from "./types";

export interface SavedMeta extends Deliverable {
  savedAt: number;
  savedSize: number;
  savedMtime?: number;
  savedPath: string;
}

export interface OfflinePrefs {
  auto: boolean;
  scope: "docs" | "all";
}

const PREFS_KEY = "opencode-pocket.offline-prefs.v1";
export const MAX_AUTO_BYTES = 100 * 1024 * 1024;

export const DEFAULT_PREFS: OfflinePrefs = { auto: true, scope: "docs" };

export function loadOfflinePrefs(): OfflinePrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<OfflinePrefs>;
    return {
      auto: typeof parsed.auto === "boolean" ? parsed.auto : DEFAULT_PREFS.auto,
      scope: parsed.scope === "all" ? "all" : "docs",
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveOfflinePrefs(prefs: OfflinePrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

const DB_NAME = "opencode-pocket-offline";
const DB_VERSION = 1;
const META_STORE = "meta";
const BLOB_STORE = "blobs";

const dbPromises = new Map<string, Promise<IDBDatabase>>();

/**
 * Each saved computer gets its own database so two computers that share a project path
 * (same deliverable id) never overwrite each other's offline copies. The first/migrated
 * device ("default") keeps the original database name so existing copies stay available.
 */
function dbNameFor(scope?: string): string {
  if (!scope || scope === "default") return DB_NAME;
  return `${DB_NAME}-${scope.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

function openDb(scope?: string): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Offline storage is not available in this browser."));
  }
  const name = dbNameFor(scope);
  const cached = dbPromises.get(name);
  if (cached) return cached;
  const promise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(BLOB_STORE)) db.createObjectStore(BLOB_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open offline storage."));
  });
  promise.catch(() => {
    dbPromises.delete(name);
  });
  dbPromises.set(name, promise);
  return promise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Offline storage request failed."));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Offline storage transaction failed."));
    tx.onabort = () => reject(tx.error ?? new Error("Offline storage transaction aborted."));
  });
}

export async function listSavedMeta(scope?: string): Promise<SavedMeta[]> {
  const db = await openDb(scope);
  const tx = db.transaction(META_STORE, "readonly");
  const all = await requestToPromise(tx.objectStore(META_STORE).getAll() as IDBRequest<SavedMeta[]>);
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getSavedBlob(id: string, scope?: string): Promise<Blob | null> {
  const db = await openDb(scope);
  const tx = db.transaction(BLOB_STORE, "readonly");
  const record = await requestToPromise(tx.objectStore(BLOB_STORE).get(id) as IDBRequest<{ id: string; blob: Blob } | undefined>);
  return record?.blob ?? null;
}

export async function putSaved(item: Deliverable, blob: Blob, scope?: string): Promise<SavedMeta> {
  const meta: SavedMeta = {
    ...item,
    size: item.size ?? blob.size,
    savedAt: Date.now(),
    savedSize: blob.size,
    savedMtime: item.mtime,
    savedPath: item.path,
  };
  const db = await openDb(scope);
  const tx = db.transaction([META_STORE, BLOB_STORE], "readwrite");
  tx.objectStore(META_STORE).put(meta);
  tx.objectStore(BLOB_STORE).put({ id: item.id, blob });
  await txDone(tx);
  return meta;
}

export async function removeSaved(id: string, scope?: string): Promise<void> {
  const db = await openDb(scope);
  const tx = db.transaction([META_STORE, BLOB_STORE], "readwrite");
  tx.objectStore(META_STORE).delete(id);
  tx.objectStore(BLOB_STORE).delete(id);
  await txDone(tx);
}

export async function clearSaved(scope?: string): Promise<void> {
  const db = await openDb(scope);
  const tx = db.transaction([META_STORE, BLOB_STORE], "readwrite");
  tx.objectStore(META_STORE).clear();
  tx.objectStore(BLOB_STORE).clear();
  await txDone(tx);
}

export function isFreshSaved(saved: SavedMeta | undefined, remote: Deliverable): boolean {
  if (!saved) return false;
  if (remote.mtime !== undefined && saved.savedMtime !== undefined) {
    return saved.savedMtime === remote.mtime && saved.savedSize === (remote.size ?? saved.savedSize);
  }
  return remote.size !== undefined ? saved.savedSize === remote.size : true;
}

export function eligibleForAutoSave(item: Deliverable, scope: OfflinePrefs["scope"]): boolean {
  if ((item.size ?? 0) > MAX_AUTO_BYTES) return false;
  if (item.origin === "agent") return true;
  if (scope === "all") return true;
  return ["pdf", "doc", "sheet", "slides", "image", "video", "audio", "archive", "html", "text"].includes(item.kind);
}

export async function ensurePersisted(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted) {
      const already = await navigator.storage.persisted();
      if (already) return true;
    }
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    // ignore
  }
  return false;
}

export async function storageEstimate(): Promise<{ usage?: number; quota?: number; persisted?: boolean }> {
  const result: { usage?: number; quota?: number; persisted?: boolean } = {};
  try {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      result.usage = estimate.usage;
      result.quota = estimate.quota;
    }
    if (navigator.storage?.persisted) result.persisted = await navigator.storage.persisted();
  } catch {
    // ignore
  }
  return result;
}
