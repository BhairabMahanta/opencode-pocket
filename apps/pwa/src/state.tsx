import { createContext, useContext } from "react";
import type { Api, Connection } from "./lib/api";
import type { ThemeChoice } from "./lib/connection";
import type { Deliverable, PocketInfo, ProjectInfo, ServerInfo } from "./lib/types";

export interface AppState {
  api: Api;
  connection: Connection;
  pocket: PocketInfo | null;
  serverInfo: ServerInfo | null;
  deliverables: Deliverable[];
  projects: ProjectInfo[];
  online: boolean;
  loaded: boolean;
  refreshing: boolean;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  toast: (message: string) => void;
  disconnect: () => void;
  updateConnection: (connection: Connection) => void;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  clock: number;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("AppContext is missing");
  return ctx;
}
