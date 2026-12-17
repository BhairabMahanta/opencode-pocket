# OpenCode Pocket

**The files your coding agent creates — on your phone, ready to share.**

[OpenCode](https://opencode.ai) is great at running work on your laptop. But when you prompt it from your phone, you only see the conversation — not the PDF, document, spreadsheet, image or report it just made. OpenCode Pocket fixes that last mile.

**Install in one command** — `opencode plugin add opencode-pocket`, then open **[bhairabmahanta.github.io/opencode-pocket](https://bhairabmahanta.github.io/opencode-pocket/)** on your phone and connect it to your OpenCode server. No clone, no build, no server to host.

<p>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-4f8ef7.svg" /></a>
  <a href="https://www.npmjs.com/package/opencode-pocket"><img alt="npm version" src="https://img.shields.io/npm/v/opencode-pocket?color=6d5efc" /></a>
  <a href="https://github.com/BhairabMahanta/opencode-pocket/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/BhairabMahanta/opencode-pocket?color=ffb72b" /></a>
  <a href="https://bhairabmahanta.github.io/opencode-pocket/"><img alt="Live app" src="https://img.shields.io/badge/live%20app-GitHub%20Pages-2b4bff" /></a>
  <img alt="OpenCode v2" src="https://img.shields.io/badge/OpenCode-2.x-0b0f14.svg" />
</p>

- 📄 **Deliverables land in your pocket** — any file your agent creates or edits in a session is collected automatically. No git required.
- 💬 **Chat built in** — prompt your agent, watch replies stream in, see tool activity and approve permissions, right inside Pocket. No app switching.
- 📥 **Offline copies on your phone** — keep saved copies of your files so they open, preview and share even after you close your PC.
- 🔗 **Tap-to-open links in chat** — a `pocket_share` tool lets the agent mark deliverables and drop links straight into the conversation, in the official OpenCode app, Pocket's own chat, or any other client.
- 📱 **A real phone app (PWA)** — installable from your browser, no store, no account. Files manifest, full project browser, and previews for PDF, Word, Excel, images, video, audio, Markdown, HTML and code.
- ⚡ **One-tap Share** — send files to WhatsApp, Drive, Files, or any app using the Android/iOS share sheet. Download works everywhere.
- 🔔 **Notifications** — get pinged when a prompt finishes with files changed, over Web Push to the Pocket app and (optionally) through OpenCode's own phone push relay.
- 🛡️ **Locked to normal project folders** — drive roots, `C:\Windows\System32`, Program Files, AppData, your home folder and OpenCode's own config are rejected; Pocket never browses entire drives.
- 🖥️ **Local-first and self-hosted** — files never touch a third-party cloud. The PWA is static and hostable anywhere (GitHub Pages, Cloudflare Pages, your own VPS); the plugin runs inside your OpenCode server and serves files through it.

<p align="center">
  <img src="docs/screenshots/files-dark.png" width="190" alt="Files manifest in dark mode" />
  <img src="docs/screenshots/chat.png" width="190" alt="Chat with the agent inside Pocket" />
  <img src="docs/screenshots/pdf-preview.png" width="190" alt="Saved PDF previewed offline with Share button" />
  <img src="docs/screenshots/connect.png" width="190" alt="Connect screen" />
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
     chat + tap-to-open links      Chat · Files · Browse · Offline copies · Preview · Share · Alerts
```

The plugin runs **on your computer**, inside OpenCode. The Pocket app is a static PWA you open on your phone — it talks to the same OpenCode server (and password) the official app uses. You can use Pocket as your full mobile front end (chat + files + offline copies) and keep the OpenCode app for voice calls and native notifications if you like. Nothing is installed on the phone except the PWA itself.

---

## Quick start

### 1. Install the plugin

**From npm (recommended):**

```sh
opencode plugin add opencode-pocket
```

That installs [`opencode-pocket`](https://www.npmjs.com/package/opencode-pocket) from npm and adds it to `~/.config/opencode/opencode.jsonc`. You don't need to clone this repo or host the PWA yourself — `pwaUrl` defaults to the hosted app, so chat links work out of the box. Then restart the service so it loads the plugin:

```sh
opencode service restart
```

To customize options, use the object form:

```jsonc
{
  "plugins": [
    {
      "package": "opencode-pocket",
      "options": {
        "pwaUrl": "https://bhairabmahanta.github.io/opencode-pocket/"
      }
    }
  ]
}
```

**From a local checkout (for development / unreleased changes):**

```sh
git clone https://github.com/BhairabMahanta/opencode-pocket
cd opencode-pocket
npm install
npm run build:plugin
```

Then point OpenCode at the built package in `~/.config/opencode/opencode.jsonc` (use the real absolute path on your machine):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "D:/path/to/opencode-pocket/packages/plugin",
      "options": {
        "pwaUrl": "https://bhairabmahanta.github.io/opencode-pocket/"
      }
    }
  ]
}
```

`pwaUrl` points at wherever you host the PWA. It defaults to the hosted copy so chat links work out of the box. To release a new version: bump the version, build, then `npm publish -w packages/plugin --access public` from the repo root.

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
npx opencode-pocket pair
```

No repo clone needed: `opencode-pocket` ships the `pair` command, so `npx` runs it straight from the npm package. (From a checkout, `npm run pair` does the same.) The QR opens the Pocket app (`#/connect`) with the server URL and password already filled in — it finds the public URL (e.g. your `opentunnel.xyz` address from `opencode pair --remote`) and the password from `~/.config/opencode/service.json` automatically. Pass `--pwa <url>` for a self-hosted app, `--server <url>` to force a specific URL, or run `npx opencode-pocket pair --help`.

Or connect manually in the app:

- **Server URL** — the same address your OpenCode mobile app connects to (`https://….opentunnel.xyz`), or `http://<computer-ip>:<port>` on the same Wi-Fi.
- **Password** — from `~/.config/opencode/service.json` (`%USERPROFILE%\.config\opencode\service.json` on Windows).

Then, on Android Chrome: **menu ⋮ → Add to Home screen** to install it as an app. Open **Settings → Notifications → Enable notifications**, and tap **Send test** to confirm.

### Updates

Pocket keeps itself current: it checks for a new version when opened, when you return to the app and every few minutes while open. When a new build is deployed, an amber **“New version of Pocket is ready — Refresh”** banner appears at the top — tap it once and the new version loads. **Settings → App updates** shows the installed version, has a **Check for updates** button and a **Refresh now** button when one is pending. (If you're coming from a build before this banner existed, close and reopen the app once after the update deploys.)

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

### Chat from Pocket

The **Chat** tab turns Pocket into a complete mobile front end — you don't need to switch apps to prompt your agent:

- **Recent chats** with project, model, time and a live `working` indicator; **New chat** lets you pick a safe project folder and send the first message.
- **Live conversation**: replies stream in over Server-Sent Events, rendered as Markdown; reasoning is tucked into a collapsible *Thinking* block; tool calls appear as compact expandable rows (input + output + status).
- **Approvals inline**: when the agent needs permission, a card appears with **Allow once / Always / Reject** — reply without touching the laptop.
- **While it works**: follow-ups can be steered mid-turn and **Stop** interrupts the run. Sessions, titles and history are the same ones the OpenCode app and desktop see.
- Offline, Chat explains it needs your computer — saved files stay available under Files. (Voice calls, notifications and other native app features still live in the OpenCode mobile app.)

### Offline copies — files that open when your PC is off

By default Pocket **auto-saves** your library onto the phone so files survive closing the laptop or losing the network:

- **What gets saved:** Shared deliverables plus documents & media (PDF, DOCX, XLSX, PPTX, images, audio/video, Markdown, HTML, text, archives). Switch **Settings → Offline copies → Auto-save scope** to **Everything** if you also want code files (`.tsx`, `.css`, …) cached. Files over 100 MB are skipped automatically; per-file **Save to this phone** in the ⋮ menu still saves them manually.
- **Where they live:** in the PWA's private on-phone storage (IndexedDB + persistent-storage permission). Nothing is copied to GitHub Pages, Pocket's repo or any cloud, and other users never see your copies. Saved rows carry a blue **✓ SAVED** stamp.
- **PC off / unreachable:** Pocket drops into **OFFLINE** mode automatically — top pill switches from `LIVE` to `OFFLINE`, Files shows the copies stored on the phone, previews (PDF, images, DOCX, XLSX, Markdown, HTML, media, text), **Share** and **Download** all keep working. Files you haven't saved yet show a clear "not saved on this phone yet" message, and Browse/Chat explain they need the computer.
- **Managing them:** Settings → Offline copies shows `N files · size · space available`, **Save all now**, **Clear saved copies**, and a persistent-storage badge. Disconnect asks before deleting copies; uninstalling the PWA or clearing site data removes them too.

### Safe folders — no drive-wide browsing

OpenCode's `/api/project` can list locations like `C:\`, `D:\`, `C:\Windows\System32` or your home directory if they were ever opened as projects. Pocket refuses them:

- A **safe-roots policy** rejects drive/filesystem roots (`C:\`, `D:\`, `/`), Windows/Program Files/ProgramData, `AppData`, `System32`/system directories, `$RecycleBin`, `System Volume Information`, the user's home folder itself, `.config/opencode` and OpenCode data, and UNC/device paths. Only normal project folders (e.g. `D:\projects\my-app`) pass.
- **Every** file operation — project list, folder listing, search, read, save-for-offline — goes through one guarded layer that also rejects `..` traversal, absolute paths and drive letters in relative slots. Deliverables from the plugin are filtered the same way, so a stray `D:\` entry can't reach Files or offline storage.
- Chat obeys the same rule: the chat list, session view and New chat picker only accept safe project folders; a link to an unsafe session shows a blocked notice.
- **Caveat:** this locks down what *Pocket* can reach. Anyone who already knows your OpenCode server password can still use other OpenCode clients/APIs within what OpenCode itself allows — that's governed by OpenCode's own auth and permissions.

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
- Preview/share/chat requests go phone → your computer via OpenCode's own APIs, scoped to the project directory. Pocket's safe-roots guard keeps browsing to normal project folders only — it refuses drive roots, `C:\Windows\System32`, Program Files, AppData, the home folder itself and OpenCode's config.
- **Offline copies stay on your phone.** Saved copies live only in the PWA's private storage on that device; they are never uploaded to GitHub Pages or anywhere else. Other users' phones, copies and chats are completely separate from yours.
- Anyone else opening the same URL sees the Connect screen and can only connect to **their own** server.
- CORS only tells browsers which web origins may call your API from a page; it is not authentication. Your OpenCode password is.

### Others using the plugin with your hosted PWA

The hosted app is server-agnostic — other people can use it with their own computers:

1. They run `opencode plugin add opencode-pocket` — no repo clone needed (from npm). The plugin's default `pwaUrl` is the hosted app, so links just work.
2. On their machine they allow the hosted origin once:
   ```sh
   opencode service set cors https://bhairabmahanta.github.io
   opencode service restart
   ```
3. On their computer they run `npx opencode-pocket pair` and scan the QR with their phone camera — or on their phone they open the hosted PWA and type **their** server URL + password. Each person's password, library and push subscriptions stay on their own phone/server; nobody can see anyone else's files.

Prefer full independence? Fork this repo, let the included workflow deploy your own Pages copy, and set `pwaUrl` + CORS to your own origin.

### Keeping your server safe

- **Treat pairing links and QRs like passwords.** The link `#/connect?url=…&password=…` printed by `npx opencode-pocket pair` (or `npm run pair`) contains your server password; don't post it in chats or screenshots.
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
