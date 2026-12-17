import { cleanupOutdatedCaches, precacheAndRoute } from "workbox-precaching";

declare const self: {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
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
    data: { url: payload.url || "./" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event: any) => {
  event.notification.close();
  const url: string = event.notification.data?.url || "./";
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
