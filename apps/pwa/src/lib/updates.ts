export type UpdateState = "idle" | "checking" | "available" | "current" | "unsupported";

type Listener = (state: UpdateState) => void;

const listeners = new Set<Listener>();
const supported = typeof navigator !== "undefined" && "serviceWorker" in navigator;
let state: UpdateState = supported ? "idle" : "unsupported";
let registration: ServiceWorkerRegistration | null = null;
let initialized = false;
let pollTimer: number | undefined;
let hadController = false;

function setState(next: UpdateState) {
  if (state === next) return;
  state = next;
  for (const listener of listeners) listener(state);
}

export function getUpdateState(): UpdateState {
  return state;
}

export function subscribeUpdateState(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Registers the service worker with update checks that bypass the HTTP cache and
 * listens for a freshly installed worker taking control. When that happens while
 * the page is already controlled, the running page still has the old assets —
 * we flag "available" so the UI can offer a one-tap Refresh.
 */
export async function initAppUpdates(): Promise<void> {
  if (initialized || !supported) return;
  initialized = true;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    registration = await navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" });
    hadController = !!navigator.serviceWorker.controller;

    if (registration.waiting && hadController) setState("available");

    registration.addEventListener("updatefound", () => {
      const installing = registration?.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state === "installed" && navigator.serviceWorker.controller) {
          setState("available");
        } else if (installing.state === "redundant" && state === "checking") {
          setState("current");
        }
      });
    });

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController) {
        setState("available");
      } else {
        hadController = true;
      }
    });

    // First load: an existing controller means this SW just claimed the page (first install) — no banner needed.
    if (existing && existing.active && !existing.waiting && !existing.installing) {
      hadController = true;
    }

    // Kick an update check right away (catches deployments while the app was closed).
    window.setTimeout(() => void checkForUpdate({ silent: true }), 1200);

    const check = () => {
      if (document.visibilityState === "visible") void checkForUpdate({ silent: true });
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    pollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") void checkForUpdate({ silent: true });
    }, 5 * 60 * 1000);
  } catch {
    setState("unsupported");
  }
}

export async function checkForUpdate(options?: { silent?: boolean }): Promise<UpdateState> {
  if (!supported) return state;
  if (state === "available") return state;
  try {
    if (!registration) registration = (await navigator.serviceWorker.getRegistration()) ?? null;
    if (!registration) {
      if (!options?.silent) setState("idle");
      return state;
    }
  } catch {
    return state;
  }
  if (!navigator.onLine) {
    if (!options?.silent) setState("idle");
    return state;
  }
  if (!options?.silent) setState("checking");
  try {
    await registration.update();
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    if (getUpdateState() === "available") return getUpdateState();
    if (registration.waiting && navigator.serviceWorker.controller) {
      setState("available");
      return getUpdateState();
    }
    setState("current");
  } catch {
    if (getUpdateState() !== "available") setState("current");
  }
  return getUpdateState();
}

export function applyAppUpdate(): void {
  // The new worker has already skipWaiting/claimed; reload boots the new precached assets.
  window.location.reload();
}

export function stopUpdatePolling(): void {
  if (pollTimer) window.clearInterval(pollTimer);
  pollTimer = undefined;
}
