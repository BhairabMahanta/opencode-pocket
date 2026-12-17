import type { Connection } from "./api";
import { normalizeServerUrl } from "./api";

const CONNECTION_KEY = "opencode-pocket.connection.v1";
const THEME_KEY = "opencode-pocket.theme.v1";

export type ThemeChoice = "system" | "dark" | "light";

export function loadConnection(): Connection | null {
  try {
    const raw = localStorage.getItem(CONNECTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Connection;
    if (!parsed?.url || typeof parsed.password !== "string") return null;
    return { url: normalizeServerUrl(parsed.url), password: parsed.password, label: parsed.label };
  } catch {
    return null;
  }
}

export function saveConnection(connection: Connection): void {
  try {
    localStorage.setItem(CONNECTION_KEY, JSON.stringify(connection));
  } catch {
    // storage unavailable — keep in memory only
  }
}

export function clearConnection(): void {
  try {
    localStorage.removeItem(CONNECTION_KEY);
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeChoice {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === "dark" || value === "light" || value === "system") return value;
  } catch {
    // ignore
  }
  return "system";
}

export function saveTheme(theme: ThemeChoice): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function applyTheme(theme: ThemeChoice): void {
  const root = document.documentElement;
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const dark = theme === "dark" || (theme === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    meta.setAttribute("content", dark ? "#070A14" : "#EDF1FC");
  }
}
