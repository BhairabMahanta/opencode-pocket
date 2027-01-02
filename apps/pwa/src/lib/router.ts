import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "chat" }
  | { name: "chatSession"; id: string }
  | { name: "connect"; url?: string; password?: string; add?: boolean }
  | { name: "browse"; dir?: string; path?: string }
  | { name: "file"; dir?: string; path: string; session?: string }
  | { name: "session"; id: string }
  | { name: "settings"; reconnect?: boolean };

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart] = raw.split("?");
  const params = new URLSearchParams(queryPart ?? "");
  const clean = pathPart.replace(/\/+$/, "") || "/";

  if (clean === "/" || clean === "") return { name: "home" };
  if (clean === "/settings") return { name: "settings", reconnect: params.get("reconnect") === "1" ? true : undefined };
  if (clean === "/chat") return { name: "chat" };
  if (clean.startsWith("/chat/")) {
    const id = decodeURIComponent(clean.slice("/chat/".length));
    if (id) return { name: "chatSession", id };
  }
  if (clean === "/connect") {
    return {
      name: "connect",
      url: params.get("url") ?? undefined,
      password: params.get("password") ?? undefined,
      add: params.get("add") === "1" ? true : undefined,
    };
  }
  if (clean === "/browse") {
    return { name: "browse", dir: params.get("dir") ?? undefined, path: params.get("path") ?? undefined };
  }
  if (clean === "/file") {
    const path = params.get("path");
    if (!path) return { name: "home" };
    return {
      name: "file",
      dir: params.get("dir") ?? undefined,
      path,
      session: params.get("session") ?? undefined,
    };
  }
  if (clean.startsWith("/session/")) {
    const id = decodeURIComponent(clean.slice("/session/".length));
    if (id) return { name: "session", id };
  }
  return { name: "home" };
}

export function routeHash(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "settings":
      return route.reconnect ? "#/settings?reconnect=1" : "#/settings";
    case "chat":
      return "#/chat";
    case "chatSession":
      return `#/chat/${encodeURIComponent(route.id)}`;
    case "connect": {
      const q = new URLSearchParams();
      if (route.url) q.set("url", route.url);
      if (route.password) q.set("password", route.password);
      if (route.add) q.set("add", "1");
      const qs = q.toString();
      return `#/connect${qs ? `?${qs}` : ""}`;
    }
    case "browse": {
      const q = new URLSearchParams();
      if (route.dir) q.set("dir", route.dir);
      if (route.path) q.set("path", route.path);
      const qs = q.toString();
      return `#/browse${qs ? `?${qs}` : ""}`;
    }
    case "file": {
      const q = new URLSearchParams();
      if (route.dir) q.set("dir", route.dir);
      q.set("path", route.path);
      if (route.session) q.set("session", route.session);
      return `#/file?${q.toString()}`;
    }
    case "session":
      return `#/session/${encodeURIComponent(route.id)}`;
  }
}

export function navigate(route: Route | string, options: { replace?: boolean } = {}): void {
  const hash = typeof route === "string" ? route : routeHash(route);
  if (options.replace) {
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else if (window.location.hash !== hash) {
    window.location.hash = hash;
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function goBack(fallback: Route = { name: "home" }): void {
  if (window.history.length > 1) window.history.back();
  else navigate(fallback, { replace: true });
}
