# OpenCode Pocket

**The files your coding agent creates — on your phone, ready to share.**

[OpenCode](https://opencode.ai) is great at running work on your laptop. But when you prompt it from your phone, you only see the conversation — not the PDF, document, spreadsheet, image or report it just made. OpenCode Pocket fixes that last mile.

<p>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-4f8ef7.svg" /></a>
  <a href="https://www.npmjs.com/package/opencode-pocket"><img alt="npm" src="https://img.shields.io/badge/npm-opencode--plugin-6d5efc.svg" /></a>
  <img alt="OpenCode v2" src="https://img.shields.io/badge/OpenCode-2.x-0b0f14.svg" />
</p>

- 📄 **Deliverables land in your pocket** — any file your agent creates or edits in a session is collected automatically. No git required.
- 🔗 **Tap-to-open links in chat** — a `pocket_share` tool lets the agent mark deliverables and drop links straight into the conversation, in the official OpenCode app or any other client.
- 📱 **A real phone app (PWA)** — installable from your browser, no store, no account. A gallery of everything your agent made, a full project browser, and previews for PDF, Word, Excel, images, video, audio, Markdown, HTML and code.
- ⚡ **One-tap Share** — send files to WhatsApp, Drive, Files, or any app using the Android/iOS share sheet. Download works everywhere.
- 🔔 **Notifications** — get pinged when a prompt finishes with files changed, over Web Push to the Pocket app and (optionally) through OpenCode's own phone push relay.
- 🖥️ **Local-first and self-hosted** — files never touch a third-party cloud. The PWA is static and hostable anywhere (GitHub Pages, Cloudflare Pages, your own VPS); the plugin runs inside your OpenCode server and serves files through it.

<p align="center">
  <img src="docs/screenshots/files-dark.png" width="250" alt="Files manifest in dark mode" />
  <img src="docs/screenshots/pdf-preview.png" width="250" alt="PDF preview with Share button" />
  <img src="docs/screenshots/connect.png" width="250" alt="Connect screen" />
</p>

---

## How it works

```
┌──────────────────── Your computer ────────────────────┐
│  OpenCode server  (the one your phone already pairs)  │
│   ├─ opencode-pocket plugin                           │
│   │    • watches sessions for created/changed files   │
│   │    • pocket_share tool → links in the chat        │
│   │    • Web Push + native push notifications         │
│   └─ /api/fs/*, /api/rpc/pocket/*, /api/event         │
└──────────────────────────┬────────────────────────────┘
                           │  your OpenCode URL (LAN or OpenTunnel)
              ┌────────────┴─────────────┐
     Official OpenCode app         Pocket PWA (this repo, apps/pwa)
     chat + tap-to-open links      Files · Browse · Preview · Share · Alerts
```

The plugin runs **on your computer**, inside OpenCode. The Pocket app is a static PWA you open on your phone — it talks to the same OpenCode server (and password) the official app uses. Nothing is installed on the phone except the PWA itself.

---

## Quick start

### 1. Install the plugin

**From a local checkout (works today):**

```sh
git clone https://github.com/BhairabMahanta/opencode-pocket
cd opencode-pocket
npm install
npm run build:plugin
```

Then point OpenCode at the built package in `~/.config/opencode/opencode.jsonc` (use the real absolute path on your machine — the one below is the author's):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "D:/GU/opencode-pocket/packages/plugin",
      "options": {
        "pwaUrl": "https://bhairabmahanta.github.io/opencode-pocket/"
      }
    }
  ]
}
```

**From npm (once `opencode-pocket` is published):**

```sh
opencode plugin add opencode-pocket
```

and then edit the `plugins` entry to the object form above to add `pwaUrl`. (The package is ready to publish from `packages/plugin` with `npm publish -w packages/plugin`.)

`pwaUrl` points at wherever you host the PWA. It defaults to the hosted copy so chat links work out of the box.

### 2. Host the Pocket app

**Use the hosted copy:** <https://bhairabmahanta.github.io/opencode-pocket/> — works on any phone.

**Or host your own** (fork this repo, then):

- **GitHub Pages** — push to `main`. The included workflow (`.github/workflows/pages.yml`) builds `apps/pwa` and deploys it. Pages must be enabled once in the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions** (the workflow also tries to enable it via `configure-pages`). Your app lives at `https://<username>.github.io/<repo>/`.
- **Anything static** — `npm run build:pwa` produces `apps/pwa/dist/`. Upload it to Cloudflare Pages, Netlify, Vercel or your own web server. Asset paths are relative, so it works from any sub-path.

**Allow the PWA's origin on your OpenCode server** (only needed for a hosted PWA — localhost dev is allowed automatically):

```sh
opencode service set cors https://bhairabmahanta.github.io
opencode service restart
```

> Multiple origins can be comma-separated: `opencode service set cors https://a.example,https://b.example`.

### 3. Connect your phone

Easiest — print a pairing QR on your computer and scan it with your phone camera:

```sh
npm run pair -- --pwa https://bhairabmahanta.github.io/opencode-pocket/
```

The QR link fills in the server URL and password in the Pocket app (`#/connect`). It finds the server's public URL (e.g. your `opentunnel.xyz` address from `opencode pair --remote`) and the password from `~/.config/opencode/service.json` automatically.

Or connect manually in the app:

- **Server URL** — the same address your OpenCode mobile app connects to (`https://….opentunnel.xyz`), or `http://<computer-ip>:<port>` on the same Wi-Fi.
- **Password** — from `~/.config/opencode/service.json` (`%USERPROFILE%\.config\opencode\service.json` on Windows).

Then, on Android Chrome: **menu ⋮ → Add to Home screen** to install it as an app. Open **Settings → Notifications → Enable notifications**, and tap **Send test** to confirm.

> The tunnel URL and password grant access to your OpenCode server. Treat the pairing QR and link like a password.

### 4. Use it

Ask your agent for something:

> "Make me an attendance sheet as a PDF."

When the turn finishes:

- The file appears under **Files** in Pocket, with a *Shared* or auto-detected badge.
- If the agent called `pocket_share`, the chat reply contains a tap-to-open link straight to the file.
- You get a notification with the changed file names (Web Push to Pocket, plus OpenCode's own notification).

From there: preview, **Share** (native share sheet), **Download**, copy the full path, jump to the session's file list, or open **Browse** to explore the whole project.

### Where do the files come from?

Pocket's **Files** tab is a dispatch manifest, not a folder copy. It fills up as your agent works:

- **Auto-detected (no stamp)** — at the end of every turn the plugin collects files written by `write`/`edit`/`patch` **and** scans the workspace for any file modified during that turn, so a PDF built by a Python script or a report generated by a shell command is caught too. Each is recorded per session.
- **Shared (orange stamp)** — files the agent explicitly publishes with `pocket_share`. The tool also returns tap-to-open links that land in the chat reply.
- **Existing files** — anything that was already on disk before Pocket was installed is *not* imported into the manifest; it lives in **Browse**, where you can page through, preview, share and download any file in any project.
- **Empty manifest right after install?** Expected — until your agent finishes a turn that creates or changes a file. Open **Browse → project** to see everything immediately, or tap Refresh.

---

## What's inside

| Path | What |
| --- | --- |
| [`packages/plugin`](packages/plugin) | `opencode-pocket` npm package — the OpenCode V2 server plugin (tool, hooks, RPC, push). |
| [`apps/pwa`](apps/pwa) | The Pocket mobile app — Vite + React PWA, installable and hostable anywhere. |
| [`scripts/pair-qr.mjs`](scripts/pair-qr.mjs) | Prints a pairing QR / link for the phone. |
| [`.github/workflows/pages.yml`](.github/workflows/pages.yml) | Builds and deploys the PWA to GitHub Pages. |

### Plugin features

- **Auto-detection** — tracks `session.tool.*` events plus the `tool.execute.after` hook for `write`/`edit`/`patch`, and at the end of each turn (`session.execution.succeeded/failed/interrupted`) scans the workspace for files modified since the turn started (catches shell/Python-generated files).
- **`pocket_share` tool** — agent-facing tool under the `pocket` namespace. Publishes files with an optional title/note, records them in your library, and returns deep links (`<pwaUrl>#/file?dir=…&path=…&session=…`).
- **Instructions hook** — injects a short system instruction so the agent knows when to share deliverables.
- **Notifications** — Web Push (VAPID keys generated on first run, stored at `~/.opencode-pocket/state.json`) and, when OpenCode's push relay has devices, a native notification via `ctx.experimental.push.send`.
- **RPC** — `POST /api/rpc/pocket/<method>` (`info`, `deliverables`, `changes`, `share`, `remove`, `clearChanges`, `subscribe`, `unsubscribe`, `testNotification`) plus `rpc.pocket.updated` events on `/api/event`.

### Plugin options

```jsonc
{
  "package": "opencode-pocket",
  "options": {
    "pwaUrl": "https://bhairabmahanta.github.io/opencode-pocket/", // default: the hosted app; "" disables links
    "webPush": true,
    "nativePush": true,
    "notify": "changes",        // "changes" | "always" | "off"
    "maxDeliverables": 300,
    "maxChanges": 500
  }
}
```

### Previews

| Type | In Pocket |
| --- | --- |
| PDF | Rendered inline page by page (PDF.js) |
| Images (PNG, JPEG, WebP, GIF, SVG…) | Inline, tap for full-screen zoom |
| Word (`.docx`) | Rendered inline (Mammoth) |
| Excel (`.xlsx`, `.xls`) | Table preview with sheet tabs (SheetJS) |
| CSV / TSV | Table preview |
| Markdown | Rendered (sanitised) |
| HTML | Sandboxed preview |
| Code / text | Monospace viewer (first 400 KB) |
| Video / audio | Native players |
| Everything else (`.pptx`, archives, …) | Share / download card |

Any readable file can be previewed, shared or downloaded through **Browse** — not just the ones in your library.

---

## Security & privacy

### What is — and isn't — in this public repo

- **Not in the repo:** your server URL, tunnel address, server password, API keys, service config, personal files, screenshots of your projects. Demo screenshots use `127.0.0.1` and sample files only.
- **In the repo:** source code, built plugin bundle, docs, generated icons, and demo screenshots. Nothing in the repo grants access to any OpenCode server.
- Pocket's server-side state lives only on your computer at `~/.opencode-pocket/state.json` (library entries, change log, VAPID key pair, push subscriptions). Delete the file/folder to reset; override the directory with `OPENCODE_POCKET_HOME`.

### Does the hosted PWA expose my files?

No. The copy at `https://bhairabmahanta.github.io/opencode-pocket/` is a **static shell** — HTML/CSS/JS with no backend, no database and no embedded server address, password or file. It sits on GitHub Pages, which never receives your files or credentials:

- When you connect, your server URL and password are stored only in **your phone browser's `localStorage`** and sent only to **your** OpenCode server (HTTP Basic auth, straight over your LAN or your own OpenTunnel address).
- Preview/share requests go phone → your computer via OpenCode's own `/api/fs/read`, scoped to the project directory.
- Anyone else opening the same URL sees the Connect screen and can only connect to **their own** server.
- CORS only tells browsers which web origins may call your API from a page; it is not authentication. Your OpenCode password is.

### Others using the plugin with your hosted PWA

The hosted app is server-agnostic — other people can use it with their own computers:

1. They install the plugin and set `pwaUrl` to the hosted app (this is the plugin's default, so links just work).
2. On their machine they allow the hosted origin once:
   ```sh
   opencode service set cors https://bhairabmahanta.github.io
   opencode service restart
   ```
3. On their phone they open the hosted PWA, enter **their** server URL + password (or run `npm run pair`), and connect. Each person's password, library and push subscriptions stay on their own phone/server; nobody can see anyone else's files.

Prefer full independence? Fork this repo, let the included workflow deploy your own Pages copy, and set `pwaUrl` + CORS to your own origin.

### Keeping your server safe

- **Treat pairing links and QRs like passwords.** The link `#/connect?url=…&password=…` printed by `npm run pair` contains your server password; don't post it in chats or screenshots.
- **Leaked URL or password?** Rotate the password — this signs every paired app out and revokes tickets:
  ```sh
  opencode service set password "a-long-new-password"
  opencode service restart
  ```
  Then reconnect your phone (and update any saved connection in Pocket → Settings → Edit connection).
- **Don't need remote access all the time?** Use your computer's LAN URL on the same Wi-Fi, or turn remote access off when you're done travelling (`opencode service set remote false`), then start it again with `opencode pair --remote` when needed.
- **Only allow origins you actually use** in `cors` (e.g. `https://bhairabmahanta.github.io` for the hosted app; `http://localhost:5173` only while developing locally).
- **Device hygiene:** the connection password lives in the phone browser's `localStorage`; lock your phone, and tap **Disconnect** in Settings on a device you no longer use (also unsubscribes its push endpoint).
- **Push subscriptions** are per-device endpoints stored in `state.json`; each can be removed with one tap in Pocket → Settings (or `unsubscribe` RPC).

---

## Development

```sh
npm install
npm run build          # plugin + PWA
npm run typecheck      # both workspaces
npm run dev:pwa        # http://localhost:5173 (proxies nothing — talks straight to the server)
```

Run a throwaway OpenCode server from the repo root (it loads `./packages/plugin` from the repo's `opencode.json`):

```sh
OPENCODE_PASSWORD=pocket-test opencode serve --port 4097 --cors http://localhost:5173
```

Then open <http://localhost:5173>, connect to `http://127.0.0.1:4097` with password `pocket-test`.

Useful bits:

```sh
npm run build:plugin              # esbuild bundle → packages/plugin/dist
npm run build:pwa                 # Vite build → apps/pwa/dist (with sw.js)
npm run typecheck -w opencode-pocket
npm run pair -- --pwa http://localhost:5173/
```

Requirements: Node 20+, OpenCode 2.x (developed against v2.5.1). Android Chrome is the primary target for install + share sheet; iOS Safari works as a PWA with browser share support.

---

## License

MIT
