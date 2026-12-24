import { cleanupOutdatedCaches, precacheAndRoute } from "workbox-precaching";

declare const self: {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  location: { href: string; origin: string };
  addEventListener(type: string, listener: (event: any) => void): void;
  skipWaiting(): Promise<void>;
  registration: { showNotification(title: string, options?: any): Promise<void> };
  clients: {
    claim(): Promise<void>;
    matchAll(options?: any): Promise<any[]>;
    openWindow(url: string): Promise<any>;
  };
};

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener("install", () => {
  void self.skipWaiting();
});

self.addEventListener("message", (event: any) => {
  if (event?.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

self.addEventListener("activate", (event: any) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event: any) => {
  let payload: any = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }
  const title = payload.title || "OpenCode Pocket";
  const options = {
    body: payload.body || "",
    icon: "./icons/icon-192.png",
    badge: "./icons/badge-96.png",
    tag: payload.tag || undefined,
    data: { url: payload.url || "./#/chat" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

/**
 * Notification taps should always land in Chat, not the Files page.
 * New plugin payloads already use #/chat/<id>; this also rewrites older payloads
 * (#/session/<id> → #/chat/<id>, bare app URL → #/chat) from the service worker.
 */
function notificationUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl || "./", self.location.href);
    if (!parsed.hash || parsed.hash === "#" || parsed.hash === "#/") {
      parsed.hash = "#/chat";
    } else if (parsed.hash.startsWith("#/session/")) {
      parsed.hash = parsed.hash.replace(/^#\/session\//, "#/chat/");
    }
    return parsed.toString();
  } catch {
    return rawUrl || "./#/chat";
  }
}

self.addEventListener("notificationclick", (event: any) => {
  event.notification.close();
  const url: string = notificationUrl(event.notification.data?.url || "./");
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clients) {
        try {
          if ("focus" in client) {
            await client.focus();
            if (typeof client.navigate === "function") await client.navigate(url);
            return;
          }
        } catch {
          // try next client
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
