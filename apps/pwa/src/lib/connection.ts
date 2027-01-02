import type { Connection } from "./api";
import { normalizeServerUrl } from "./api";

const CONNECTION_KEY = "opencode-pocket.connection.v1";
const DEVICES_KEY = "opencode-pocket.devices.v1";
const THEME_KEY = "opencode-pocket.theme.v1";

export type ThemeChoice = "system" | "dark" | "light";

/** One saved computer (OpenCode server) the user can switch between. */
export interface DeviceProfile {
  id: string;
  /** Friendly name ("Laptop", "Office PC"); falls back to the host when empty. */
  label?: string;
  url: string;
  password: string;
  /** Server machine hostname from /api/info, used to recognize the same computer across URL/password changes. */
  hostname?: string;
  addedAt: number;
  lastUsedAt: number;
}

export interface DeviceStore {
  version: 1;
  activeId: string | null;
  devices: DeviceProfile[];
}

export function hostOfUrl(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  }
}

export function deviceDisplayName(device: Pick<DeviceProfile, "label" | "url">): string {
  const label = (device.label ?? "").trim();
  return label || hostOfUrl(device.url);
}

export function deviceToConnection(device: DeviceProfile): Connection {
  return {
    url: device.url,
    password: device.password,
    label: device.label?.trim() || undefined,
    hostname: device.hostname?.trim() || undefined,
  };
}

/** Per-device cache key for the pocket plugin info shown offline. The original device keeps the legacy key. */
export function pocketInfoCacheKey(deviceId: string): string {
  return deviceId === "default"
    ? "opencode-pocket.pocket-info.v1"
    : `opencode-pocket.pocket-info.v1:${deviceId}`;
}

function normalizeStoredDevice(raw: unknown): DeviceProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<DeviceProfile>;
  if (typeof value.id !== "string" || !value.id || typeof value.url !== "string" || typeof value.password !== "string") {
    return null;
  }
  try {
    const url = normalizeServerUrl(value.url);
    if (!url) return null;
    const now = Date.now();
    return {
      id: value.id,
      label: typeof value.label === "string" && value.label.trim() ? value.label.trim() : undefined,
      url,
      password: value.password,
      hostname:
        typeof value.hostname === "string" && value.hostname.trim() ? value.hostname.trim() : undefined,
      addedAt: typeof value.addedAt === "number" ? value.addedAt : now,
      lastUsedAt: typeof value.lastUsedAt === "number" ? value.lastUsedAt : now,
    };
  } catch {
    return null;
  }
}

function readLegacyConnection(): DeviceProfile | null {
  try {
    const raw = localStorage.getItem(CONNECTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Connection;
    if (!parsed?.url || typeof parsed.password !== "string") return null;
    const now = Date.now();
    // The first device keeps id "default" so its existing offline-copy database and caches stay valid.
    return {
      id: "default",
      label: typeof parsed.label === "string" && parsed.label.trim() ? parsed.label.trim() : undefined,
      url: normalizeServerUrl(parsed.url),
      password: parsed.password,
      addedAt: now,
      lastUsedAt: now,
    };
  } catch {
    return null;
  }
}

export function loadDeviceStore(): DeviceStore {
  try {
    const raw = localStorage.getItem(DEVICES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DeviceStore>;
      const devices = (Array.isArray(parsed.devices) ? parsed.devices : [])
        .map(normalizeStoredDevice)
        .filter((item): item is DeviceProfile => !!item);
      if (devices.length > 0) {
        const activeId =
          typeof parsed.activeId === "string" && devices.some((item) => item.id === parsed.activeId)
            ? parsed.activeId
            : devices[0]!.id;
        return { version: 1, activeId, devices };
      }
    }
  } catch {
    // fall through to legacy migration
  }
  const legacy = readLegacyConnection();
  if (legacy) {
    const store: DeviceStore = { version: 1, activeId: legacy.id, devices: [legacy] };
    saveDeviceStore(store);
    return store;
  }
  return { version: 1, activeId: null, devices: [] };
}

export function saveDeviceStore(store: DeviceStore): void {
  try {
    localStorage.setItem(DEVICES_KEY, JSON.stringify(store));
  } catch {
    // storage unavailable — keep in memory only
  }
  const active = store.devices.find((item) => item.id === store.activeId);
  if (active) saveConnection(deviceToConnection(active));
  else clearConnection();
}

/** Find the existing saved computer for a server hostname (also matches legacy auto-labels). */
function findDeviceIndexByHostname(devices: DeviceProfile[], hostname: string, activeId: string | null): number {
  const wanted = hostname.trim().toLowerCase();
  if (!wanted) return -1;
  const matches = devices
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      const host = (item.hostname ?? "").trim().toLowerCase();
      if (host) return host === wanted;
      // Older profiles didn't store hostname; a fresh pairing used the server hostname as the default label.
      return (item.label ?? "").trim().toLowerCase() === wanted;
    });
  if (matches.length === 0) return -1;
  const active = matches.find(({ item }) => item.id === activeId);
  if (active) return active.index;
  matches.sort((a, b) => b.item.lastUsedAt - a.item.lastUsedAt);
  return matches[0]!.index;
}

/** Add a computer, or update it in place when the URL or server hostname already exists. */
export function upsertDevice(
  store: DeviceStore,
  input: { url: string; password: string; label?: string; hostname?: string },
  options: { makeActive?: boolean; preferExisting?: boolean } = {},
): { store: DeviceStore; device: DeviceProfile } {
  const normalized = normalizeServerUrl(input.url);
  const now = Date.now();
  const devices = [...store.devices];
  const cleanLabel = typeof input.label === "string" && input.label.trim() ? input.label.trim() : undefined;
  const cleanHostname =
    typeof input.hostname === "string" && input.hostname.trim() ? input.hostname.trim() : undefined;
  let index = devices.findIndex((item) => item.url === normalized);
  let matchedByHostname = false;
  if (index < 0 && cleanHostname) {
    index = findDeviceIndexByHostname(devices, cleanHostname, store.activeId);
    matchedByHostname = index >= 0;
  }
  if (index < 0 && options.preferExisting) {
    // A pairing link/QR should refresh the active saved computer even if its
    // tunnel URL and hostname changed and the profile had no hostname stored.
    const activeIndex = devices.findIndex((item) => item.id === store.activeId);
    if (activeIndex >= 0) {
      index = activeIndex;
      matchedByHostname = true;
    }
  }
  let device: DeviceProfile;
  if (index >= 0) {
    const existing = devices[index]!;
    // Pair links send the machine hostname as a default label; don't overwrite a
    // friendly name the user already chose for this computer.
    const labelIsAutoHostname =
      !!cleanHostname && !!cleanLabel && cleanLabel.toLowerCase() === cleanHostname.toLowerCase();
    const label = matchedByHostname || labelIsAutoHostname ? existing.label ?? cleanLabel : cleanLabel ?? existing.label;
    device = {
      ...existing,
      url: normalized,
      password: input.password,
      hostname: cleanHostname ?? existing.hostname,
      label,
      lastUsedAt: now,
    };
    devices[index] = device;
  } else {
    const random = Math.random().toString(36).slice(2, 10);
    device = {
      id: `dev_${random}${now.toString(36).slice(-4)}`,
      label: cleanLabel,
      url: normalized,
      password: input.password,
      hostname: cleanHostname,
      addedAt: now,
      lastUsedAt: now,
    };
    devices.push(device);
  }
  const activeId = options.makeActive === false ? store.activeId : device.id;
  return { store: { version: 1, activeId, devices }, device };
}

export function switchActiveDevice(store: DeviceStore, id: string): DeviceStore {
  if (!store.devices.some((item) => item.id === id)) return store;
  if (store.activeId === id) return store;
  const now = Date.now();
  return {
    version: 1,
    activeId: id,
    devices: store.devices.map((item) => (item.id === id ? { ...item, lastUsedAt: now } : item)),
  };
}

export function updateDeviceInStore(
  store: DeviceStore,
  id: string,
  patch: { url?: string; password?: string; label?: string; hostname?: string },
): DeviceStore {
  return {
    version: 1,
    activeId: store.activeId,
    devices: store.devices.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        url: patch.url !== undefined ? normalizeServerUrl(patch.url) : item.url,
        password: patch.password !== undefined ? patch.password : item.password,
        label: patch.label !== undefined ? (patch.label.trim() ? patch.label.trim() : undefined) : item.label,
        hostname:
          patch.hostname !== undefined
            ? patch.hostname.trim()
              ? patch.hostname.trim()
              : undefined
            : item.hostname,
        lastUsedAt: Date.now(),
      };
    }),
  };
}

export function removeDeviceFromStore(store: DeviceStore, id: string): DeviceStore {
  const devices = store.devices.filter((item) => item.id !== id);
  if (devices.length === store.devices.length) return store;
  let activeId = store.activeId;
  if (activeId === id) {
    const next = [...devices].sort((a, b) => b.lastUsedAt - a.lastUsedAt)[0];
    activeId = next?.id ?? null;
  }
  return { version: 1, activeId, devices };
}

// ---------------------------------------------------------------- legacy single connection (back-compat)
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
