import type { Api } from "./api";

export interface PushStatus {
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
  endpoint?: string;
  serverCount?: number;
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

function supported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing;
    return await navigator.serviceWorker.register("./sw.js", { scope: "./" });
  } catch {
    return null;
  }
}

export async function getPushStatus(api?: Api): Promise<PushStatus> {
  if (!supported()) return { supported: false, permission: "unsupported", subscribed: false };
  const registration = await navigator.serviceWorker.ready.catch(() => null);
  let subscribed = false;
  let endpoint: string | undefined;
  try {
    const sub = registration ? await registration.pushManager.getSubscription() : null;
    subscribed = !!sub;
    endpoint = sub?.endpoint;
  } catch {
    // ignore
  }
  let serverCount: number | undefined;
  if (api) {
    try {
      const info = await api.rpc<{ subscriptions: number }>("info", {});
      serverCount = info.subscriptions;
    } catch {
      // ignore
    }
  }
  return { supported: true, permission: Notification.permission, subscribed, endpoint, serverCount };
}

export async function enablePush(api: Api): Promise<{ ok: boolean; message: string }> {
  if (!supported()) return { ok: false, message: "This browser does not support push notifications." };
  const registration = await getRegistration();
  if (!registration) return { ok: false, message: "Service worker is not available. Open the installed app (HTTPS) and try again." };

  const info = await api.rpc<{ vapidPublicKey?: string; webPush: boolean }>("info", {});
  if (!info.vapidPublicKey) {
    return { ok: false, message: "The Pocket plugin reports web push is disabled." };
  }

  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") {
    return { ok: false, message: "Notification permission was not granted." };
  }

  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(info.vapidPublicKey),
    });
  }
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    return { ok: false, message: "The browser returned an incomplete push subscription." };
  }
  await api.rpc("subscribe", {
    endpoint: json.endpoint,
    keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
    expirationTime: typeof json.expirationTime === "number" ? json.expirationTime : undefined,
    userAgent: navigator.userAgent,
  });
  return { ok: true, message: "Notifications enabled on this device." };
}

export async function disablePush(api: Api): Promise<{ ok: boolean; message: string }> {
  if (!supported()) return { ok: false, message: "Push is not supported in this browser." };
  const registration = await navigator.serviceWorker.ready.catch(() => null);
  const subscription = registration ? await registration.pushManager.getSubscription() : null;
  if (!subscription) {
    return { ok: true, message: "This device was not subscribed." };
  }
  const endpoint = subscription.endpoint;
  try {
    await subscription.unsubscribe();
  } catch {
    // continue removing server-side
  }
  try {
    await api.rpc("unsubscribe", { endpoint });
  } catch {
    // ignore if server unreachable
  }
  return { ok: true, message: "Notifications disabled on this device." };
}
