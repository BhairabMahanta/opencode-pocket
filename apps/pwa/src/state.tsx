import { createContext, useContext } from "react";
import type { Api, Connection } from "./lib/api";
import type { DeviceProfile, ThemeChoice } from "./lib/connection";
import type { OfflinePrefs, SavedMeta } from "./lib/offline";
import type { Deliverable, PocketInfo, ProjectInfo, ServerInfo } from "./lib/types";

export interface SavingState {
  active: boolean;
  done: number;
  total: number;
  current?: string;
}

export interface OfflineStorageInfo {
  usage?: number;
  quota?: number;
  persisted?: boolean;
}

export interface AppState {
  api: Api;
  connection: Connection;
  /** Saved computers; the active one is the one every page talks to. */
  devices: DeviceProfile[];
  activeDeviceId: string;
  activeDeviceName: string;
  switchDevice: (id: string) => void;
  removeDevice: (id: string) => void;
  pocket: PocketInfo | null;
  serverInfo: ServerInfo | null;
  deliverables: Deliverable[];
  projects: ProjectInfo[];
  online: boolean;
  offline: boolean;
  loaded: boolean;
  refreshing: boolean;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  toast: (message: string) => void;
  disconnect: () => void;
  updateConnection: (connection: Connection) => void;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  clock: number;
  /** Files copied onto this phone, keyed by deliverable id. */
  saved: Record<string, SavedMeta>;
  saving: SavingState;
  offlinePrefs: OfflinePrefs;
  setOfflinePrefs: (prefs: OfflinePrefs) => void;
  saveFile: (item: Deliverable) => Promise<{ ok: boolean; message?: string }>;
  /** Read a file saved for offline use by the active computer. */
  readSavedBlob: (id: string) => Promise<Blob | null>;
  removeSavedFile: (id: string) => Promise<void>;
  clearAllSaved: () => Promise<void>;
  saveAllNow: () => Promise<void>;
  storageInfo: OfflineStorageInfo;
  refreshStorage: () => Promise<void>;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("AppContext is missing");
  return ctx;
}
