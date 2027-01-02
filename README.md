# OpenCode Pocket

**Chat with your OpenCode agent and get the files it creates — on your phone, ready to preview and share.**

<p>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-4f8ef7.svg" /></a>
  <a href="https://www.npmjs.com/package/opencode-pocket"><img alt="npm version" src="https://img.shields.io/npm/v/opencode-pocket?color=6d5efc" /></a>
  <a href="https://github.com/BhairabMahanta/opencode-pocket/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/BhairabMahanta/opencode-pocket?color=ffb72b" /></a>
  <a href="https://bhairabmahanta.github.io/opencode-pocket/"><img alt="Live app" src="https://img.shields.io/badge/live%20app-GitHub%20Pages-2b4bff" /></a>
  <img alt="OpenCode v2" src="https://img.shields.io/badge/OpenCode-2.x-0b0f14.svg" />
  <img alt="Windows and Linux" src="https://img.shields.io/badge/computer-Windows%20%7C%20Linux-2b4bff.svg" />
  <img alt="Android and iOS (best-effort)" src="https://img.shields.io/badge/phone-Android%20%7C%20iOS%20(best--effort)-ffb72b.svg" />
</p>

<p align="center">
  <img src="docs/screenshots/files-dark.png" width="190" alt="Files manifest in dark mode" />
  <img src="docs/screenshots/chat.png" width="190" alt="Chat with the agent inside Pocket" />
  <img src="docs/screenshots/pdf-preview.png" width="190" alt="Saved PDF previewed offline with Share button" />
  <img src="docs/screenshots/connect.png" width="190" alt="Connect screen" />
</p>

## Install

One npm package. The phone app is hosted, so there is nothing to clone, build or deploy.

```sh
opencode plugin add opencode-pocket
opencode service set cors https://bhairabmahanta.github.io
opencode service restart
```

Then pair your phone — this prints a QR code:

```sh
npx opencode-pocket pair --remote
```

Scan it with your phone camera (or open the printed link). Pocket opens in your browser with your server URL and password already filled in — tap **Connect**.

> **Use the HTTPS tunnel URL, not `127.0.0.1`.** `--remote` uses OpenCode's secure OpenTunnel address (`https://….opentunnel.xyz`) and turns remote access on if it isn't already — that's the address your phone can reach from any network. Without a tunnel the only URL is loopback (`http://127.0.0.1:49374` on Linux/macOS, `http://127.0.0.1:28894` on Windows), which on your phone means the phone itself, so pairing refuses it. `--remote` runs `opencode pair --remote --yes` and waits for the tunnel URL; if that fails it shows the command's output and how to fix it. If remote access is already on, plain `npx opencode-pocket pair` also picks the tunnel URL.

**Works on:** Windows and Linux computers running OpenCode 2.x, with an **Android** phone (Chrome — the primary, well-tested target). iPhone/iOS Safari also works as an installable PWA on a **best-effort** basis: iOS-specific bugs aren't actively worked on — if something breaks on iPhone, you're welcome to open an issue or send a PR. The commands are identical in PowerShell, cmd and a Linux shell.

- **Make it an app:** Chrome menu **⋮ → Add to Home screen**.
- **Prefer typing it in?** Open <https://bhairabmahanta.github.io/opencode-pocket/>, enter the HTTPS tunnel URL from your OpenCode app (`opencode pair --remote` shows it) and the password from the OpenCode service file — Linux: `~/.config/opencode/service.json` (or `$XDG_CONFIG_HOME/opencode/service.json`), Windows: `%USERPROFILE%\.config\opencode\service.json`. (The hosted app is HTTPS, so browsers block plain `http://` LAN URLs as mixed content; use the tunnel, or self-host Pocket over HTTP for LAN-only use.)
- **Pair options:** `npx opencode-pocket pair --remote`, `--server <url>`, `--pwa <url>`, `--local <url>`, `--password <pw>`, `--help`. From a clone of this repo, `npm run pair` does the same. The CLI reads the password from the OpenCode config service file (`~/.config/opencode/service.json`, or `$XDG_CONFIG_HOME`/`%APPDATA%`) and the running URL from OpenCode's state service file (`~/.local/state/opencode/service.json`), falling back to the platform default port. If `opencode` is not on PATH, set `POCKET_OPENCODE_BIN`.
- **Notifications:** Pocket → **Settings → Notifications → Enable notifications** → **Send test**. Tapping a prompt-finished notification opens that chat directly; test notifications open the Chat tab.

That's it. Ask your agent for something ("Make me an attendance sheet as a PDF") — when the turn finishes the file appears under **Files**, and a tap-to-open link lands in the chat if the agent called `pocket_share`.

> Treat the pairing QR and link like a password — they contain your server password. The `cors` line lets the hosted app call your server; your password is still what protects it.

## What you get

- 🖥️ **Multiple computers** — save your desktop, laptop and more. Tap the **Pocket ▾** header to switch instantly: each computer gets its own chats, files, notifications and offline copies (kept separate on this phone).
- 💬 **Chat built in** — prompt your agent from Pocket: streamed Markdown replies, **photo & file attachments**, collapsible thinking, tool cards, **Allow once / Always / Reject** permission cards, follow-ups while it works, **Stop**, OpenCode slash commands (`/btw`, `/compact`, `/model`, `/new`, `/review`, custom…), Build/Plan mode switching, model picker, a live context-window meter and a **Live** button that opens the web page your agent is building.
- 🗂️ **Chats grouped by project folder** — the Chat tab sorts conversations into collapsible folder groups with filter chips, and **New chat → Browse folders on this computer** lets you pick any normal folder on `D:` (or another drive) even if OpenCode has never opened it — plus the same folder browser in **Browse**.
- 📤 **Upload files to your computer** — Browse any project folder and upload files straight into it from your phone (plus create new folders).
- 📄 **Deliverables land in your pocket** — every file your agent creates or edits in a session is collected automatically (no git needed), with a `pocket_share` tool that drops tap-to-open links into the chat in any OpenCode client.
- 👀 **Preview almost anything** — PDF, Word, Excel, images, video, audio, Markdown, HTML, code and text, inline in the app.
- 📥 **Offline copies on your phone** — saved files preview, share and download even when your computer is off.
- ⚡ **One-tap Share** — send files to WhatsApp, Drive, Files or any app via the Android/iOS share sheet; Download works everywhere.
- 🔔 **Notifications** — Web Push when a prompt finishes with changed files, plus OpenCode's own push relay when available.
- 🛡️ **Safe folders only** — never reads files from whole drives or system folders (`C:\`, `C:\Windows\System32`, `Program Files`, `AppData`, `/`, `/etc`, `/usr`, `/home/<you>`, `~/.ssh`, `.config/opencode` are all rejected), on Windows and Linux alike. The folder picker can show folder *names* along the way so you can step into a project.
- 🔒 **Local-first** — files go phone ↔ your computer only. The hosted app is a static shell with no backend, no database and no credentials.

## Good to know

### Terminal sessions on Windows (VS Code)

- OpenCode's folder-scoped session list matches directories case-sensitively on Windows. VS Code's integrated terminal can start on a lowercase drive (`d:\portfolio\Project`) while sessions (including ones created from Pocket) are stored as `D:\portfolio\Project`, so the terminal's "current directory" list may hide them. This is an OpenCode/VS Code path-casing issue, not missing sessions — `opencode session list` still shows them.
- Workaround: in the terminal run `cd D:\portfolio\Project` (explicit uppercase drive) before `opencode`, or run `opencode "D:\portfolio\Project"`. In OpenCode's session picker, `Ctrl+A` toggles showing all sessions. Updating OpenCode (`opencode upgrade`) and the VS Code extension to the latest versions is also recommended.

### Multiple computers

<p><img src="docs/screenshots/computers.png" width="260" alt="Computers switcher listing saved computers" /></p>

- **Add a computer** — tap the **Pocket ▾** header (top-left) → **Add another computer**, or **Settings → Computers → Add a computer**. Give it a name (optional — defaults to the computer's hostname), enter its server URL and password, or scan its pairing QR while already connected. Filling in the URL of a computer you already saved just updates its password/name instead of duplicating it.
- **Update an existing connection automatically** — opening a new pairing QR/link for a computer Pocket already saved (matched by server URL or the machine's hostname from `/api/info`, or updating the active saved computer when no hostname was stored yet) updates that computer's URL and password in place, keeping its friendly name, offline copies, caches and chat/file data attached. After a tunnel URL or password change, just open the fresh pair link/QR once — no manual edits and no duplicate computer.
- **Reconnect with QR scanning** — **Settings → Connection → Reconnect** opens the camera to scan the pairing QR from `npx opencode-pocket pair` (or paste the pairing link), verifies the server and updates the current computer in place. The Connect screen also has a **Scan pairing QR** button, and the offline strip has **Retry** (re-check immediately) and **Reconnect** shortcuts. Adding another computer manually still uses **Settings → Computers → Add a computer**.
- **Switch instantly** — tap **Pocket ▾** and pick a computer (or **Settings → Computers → Switch**). Everything swaps to that computer: chats, sessions, files, projects, notifications and offline copies. Switching from a chat/file lands you on the new computer's Files page; from Settings you stay in Settings.
- **Each computer is isolated on this phone** — separate offline-copy databases (so the same project path on desktop and laptop never overwrites the other's saved files), separate cached plugin info, separate push registrations (enable notifications per computer), and `Connect`/`pocket.preview` links stay scoped to that server. Offline, Pocket shows only the active computer's saved copies.
- **Manage** — **Disconnect** removes the active computer from this phone (it asks before deleting that computer's offline copies; if other computers remain, Pocket switches to the most recent one automatically). Non-active computers can be switched or removed from **Settings → Computers**. Rename any computer via **Settings → Edit connection → Computer name**.
- **Your existing connection migrates automatically** to the first saved computer (keeping its offline copies and caches). Each computer needs the same one-command plugin install and the hosted app's origin allowed in its CORS (`opencode service set cors https://bhairabmahanta.github.io`).

### Chat

- **Slash commands** — type `/` in the message box to autocomplete, or tap the `/` button to browse them all. Built-in OpenCode commands work on the phone: `/btw <question>` (one-shot side answer from the chat's context, not added to the conversation), `/compact`, `/model` (model picker), `/new` (new chat in this project), `/rename <title>`, `/copy`, `/context`, `/help` — plus the server commands (`/init`, `/review`, `/goal`, `/automation` and any custom project commands). Add arguments after the command and tap send (e.g. `/review main`).
- **Modes** — tap the mode chip (top-left, e.g. **Build**) to switch the agent for this chat between **Build**, **Plan** and any other primary agents in your config. The switch applies to the session itself, so the desktop and OpenCode app see it too.
- **Context window** — the pill on the right shows how full the context is (e.g. `Context 23% · 232k / 1M`; on narrow phones just `Context 23%`); tap it for measured tokens, auto-compact threshold, reserve, last output/reasoning and cache stats.
- **Live preview** — when your agent starts a dev server or builds a web page (it calls the `pocket_preview` tool, or Pocket spots a `http://localhost:…` URL in the chat), a **Live** chip appears next to the mode and context chips. Tap it for a full-screen viewer with an editable URL bar, reload, **Open in browser** and copy-link:
  - **HTTPS tunnel preview (recommended, automatic):** if your computer already has an OpenTunnel identity (you've used `opencode pair --remote` or the `opentunnel` CLI), the plugin attaches a temporary route to that same tunnel through a local rewriting proxy — `https://<route>.<your-tunnel>.opentunnel.xyz`. That URL is HTTPS, works from any network (Wi-Fi or mobile data), embeds right inside the Pocket viewer, and keeps Vite/Next HMR live reload working through the WebSocket. The route is released when the preview changes, is cleared, or OpenCode stops. Disable with plugin option `tunnelPreview: false`.
  - **LAN fallback:** without an OpenTunnel identity, `localhost` / `127.0.0.1` / `0.0.0.0` is rewritten to your computer's LAN address. On the HTTPS-hosted Pocket app browsers block embedding a plain-`http` page, so the viewer shows the resolved URL with **Open in browser** / **Copy link** (and the page stays live there, HMR included). Phone and computer must share the Wi-Fi and the dev server must listen on `0.0.0.0` (`npm run dev -- --host`).
  - The preview refreshes when a turn ends; tap the URL bar to point the viewer at any other URL (saved per chat), including your own HTTPS tunnel.
- **Stays in sync** — if the live event stream drops (phone sleep, network switch, tunnel hiccup), the open chat reconnects on resume and polls as a safety net (every ~2.5s during a turn, slowly while idle), and handles the server's `session.idle` event — so it never sits on "working" until you reopen it.
- **Working timer & Force stop** — while a turn runs, Pocket shows how long it's been working (using the server's turn start time, so it stays accurate when you close/reopen the app or switch chats) and offers **Force stop** (in the chat tools bar and next to Working…). Regular **Stop** interrupts the turn; **Force stop** also cancels that chat's running background jobs and drops queued inbox messages — all from your phone, no laptop needed.
- **New chat shows its model** — the New chat sheet displays the model that will be used (the server's default, e.g. **DeepSeek V4.1 Flash**, with a **Change** picker for any available model). Pocket sends that model (and an immediate chat title) when creating the session, and uses the project's canonical folder path so the new chat is visible in the laptop `opencode` terminal too.
- **Fast loading & compaction collapse** — Pocket loads the newest 40 messages first and fetches older pages on demand with **Load earlier messages** (scroll position is preserved and live polling only refreshes the newest page). When OpenCode compacts a chat, the latest compaction summary appears as a collapsible card and the chat opens at that summary + the messages after it; pre-compaction history and older compactions stay behind **Show earlier history**. Multiple compactions collapse to just the newest one. OpenCode's fork API copies the session log (including past compaction markers), but only the latest summary + active messages count toward the model context tokens — `Compaction history` is just a historical count.
- **Fork, move & delete chats** — open the **⋮** menu in a chat to **Fork from latest compaction** (new chat with the latest summary + current messages, older history hidden), **Fork entire chat**, **Move chat**, or **Delete chat**. Fork actions let you pick the **project folder** for the new chat — keep the current folder or select another known folder / browse any safe folder on your computer; the forked chat is moved there automatically. **Move chat** relocates the current chat itself into another project folder while keeping its full history — nothing is left behind in the old folder and nothing is duplicated. In the **Chat** tab tap **Select** (or **⋮ → Select** on a chat) for multi-select bulk delete. Deleting removes the session on your computer (and any chats forked from it) but never touches files on disk; moving a chat changes its working folder but does not move files on disk.
- **Typing** — **Enter adds a new line** and the box grows as you type; tap the send button (or **Ctrl/Cmd+Enter** on a hardware keyboard) to send.
- **Photos & files in prompts** — tap the paperclip next to `/` to attach up to 4 items per message (or paste a screenshot/file on desktop): photos from the gallery or camera, or any file such as a PDF, document, spreadsheet, archive or source file. Large photos are resized on-device (max 1600px JPEG); other files are sent inline up to about 13 MB (share larger files via **Browse → Upload files** instead). Attachments preview above the message box with a remove button. Sent photos appear inside your chat bubble — tap to view full-screen; other files appear as a downloadable chip. Image/file-only prompts work, and attachments sent from the official app/desktop render the same way.

### Chats by folder

- **Grouped chat list** — the **Chat** tab groups conversations by their project folder on your computer, most recently active folder first. Folders start folded (only the top folder is open) with a chat count on each header; tap a folder header to expand or fold it.
- **Filter chips** — the row under the search box has **All folders** plus one chip per folder (with counts). Tap a folder chip to see only that project's chats; tap it again (or **All folders**) to clear the filter.
- **Search across folders** — search matches chat titles and folder paths. While searching (or filtered to one folder), matching groups open automatically.
- **Only safe project chats** — sessions whose folder fails Pocket's safe-roots check (whole drives, system folders, home folder) never appear in the list or its counts.
- **Select & delete** — tap **Select** in the Chat header (or a chat's **⋮ → Select**) to pick several chats and delete them together, with confirmation before anything is removed.
- The list loads the 200 most recent sessions on each 8-second refresh, so all your active project folders stay visible.

### Browse folders for a new chat (or in Browse)

- **New chat → Project folder → Browse folders on this computer** opens a folder picker at the drive root (e.g. `D:/`). You get **Up**, clickable breadcrumbs, and the current path; tap folders to step into them, and tap **Use this folder** when you reach a normal project folder.
- **Any normal folder works** — even one OpenCode has never opened before (like a new `D:\random-prompts` folder). The chosen folder shows up with a **just picked** tag in the New chat list, and **Start chat** creates the OpenCode session in that folder. After the first chat it appears in the folder groups and filter chips automatically.
- **Browse tab** has the same **Browse folders on this computer** button on its project picker, so you can also open any folder's files without starting a chat first.
- **What you can browse vs choose** — drives (`D:/`, `C:/`), `/`, `C:/Users`, `/home` and a home folder itself are navigation-only: you can list their folders to find your way, but **Use this folder** stays disabled there. Hidden/system folders (`Windows`, `Program Files`, `AppData`, `$RECYCLE.BIN`, `System Volume Information`, `.git`, `.ssh`, `node_modules`, …) and dot-folders are hidden. Folder names come from OpenCode's `/api/fs/list`; no plugin update is needed for the folder picker.
- **Dedicated scratch folder** — make an empty folder such as `D:\random-prompts` (no files needed) and pick it from the browser for random one-off prompts. It stays clean while its conversations are grouped separately in Chat.

### Upload files to your computer

- Open **Browse → project → folder**, then tap **Upload files** for any file or **Photos** to pick screenshots/gallery images (multi-select supported). You can also **paste** a screenshot/file (Ctrl/Cmd+V) or **drag and drop** files or screenshots onto the folder. Files are written straight into that folder on your computer — handy for putting reference PDFs, images, screenshots, datasets or source files where the agent can read them. Existing names ask before replacing; files up to **40 MB** each; **New folder** creates a sub-folder first.
- Uploads use the plugin's `upload` / `mkdir` RPC (requires **plugin 0.5.0+**) and follow the same safe-roots rules as the rest of Pocket: drive roots, system folders, your home folder and `.git` are refused, and paths cannot escape the project directory.
- After upload the folder listing refreshes immediately; the files are ordinary files on disk, so the agent and the desktop tools see them too.

### Where files come from

Pocket's **Files** tab is a dispatch manifest, not a folder copy:

- **Auto-detected** — after each turn the plugin collects files written by `write`/`edit`/`patch` and scans the workspace for files modified during that turn, so shell/Python-generated PDFs are caught too.
- **Shared** (amber stamp) — files the agent explicitly publishes with `pocket_share`; the tool returns deep links for the chat reply.
- **Existing files** — anything created before Pocket was installed stays in **Browse**, where you can preview, share and download any file in any project.
- **Empty right after install?** Expected until a turn creates or changes a file. Check **Browse**, or tap Refresh.

### Offline copies

Auto-save is **on** by default for Shared files plus documents & media (PDF, DOCX, XLSX, PPTX, images, audio/video, Markdown, HTML, text, archives); files over 100 MB are skipped. Switch **Settings → Offline copies → Auto-save scope** to **Everything** to include code too, or use **Save to this phone** per file.

Saved files live only in the PWA's private storage on that phone (IndexedDB, persistent-storage permission) — never on GitHub Pages or any cloud. When your computer is unreachable Pocket flips to **OFFLINE**: saved files (marked **✓ SAVED**) still preview, share and download via the local copy. **Settings → Offline copies** shows usage, **Save all now**, **Clear saved copies**, and Disconnect asks before deleting copies.

### Safe folders

OpenCode's `/api/project` can list roots like `C:\`, `C:\Windows\System32`, `/`, `/etc` or your home folder. Pocket refuses them as projects and file roots. The folder picker may step through drive and home folder *names* to help you find a project, but those navigation-only folders can never be chosen as a project and no file contents are read from them. The safe-roots guard rejects:

- **Windows:** drive roots (`C:\`, `D:\`), `C:\Users`, UNC/device paths, `Windows`, `Program Files*`, `ProgramData`, `AppData`, `System32`, `$RecycleBin`, `System Volume Information`, `C:\Users\<you>` itself, `.config\opencode` and OpenCode data.
- **Linux:** `/`, `/etc`, `/usr`, `/bin`, `/sbin`, `/lib*`, `/boot`, `/dev`, `/proc`, `/sys`, `/root`, `/snap`, `/var` (except `/var/www/<site>`), `/run` (except `/run/media/<user>/<volume>/<folder>`), bare `/opt`/`/srv`/`/tmp`, whole mounted volumes (`/mnt/<drive>`, `/media/<user>/<volume>`), WSL system folders under `/mnt/<drive>`, `/home` and `/home/<you>` themselves, `~/.config/opencode` and OpenCode data under `~/.local/share`/`~/.local/state`/`~/.cache`.
- **Both:** credential folders (`.ssh`, `.gnupg`, `.aws`, `.kube`, `.password-store`) and Pocket's own scratch dirs. Normal projects like `D:\projects\app`, `/home/you/code/app`, `/var/www/site`, `/opt/app` or `/srv/app` pass.

All file calls (projects, listing, search, read, offline save) go through it, plus `..`/absolute-path checks — and the chat list, session view and New chat picker apply the same rule. The folder picker's directory-name listing (`/api/fs/list` starting at a drive/home root) is only for discovering folders and hides system/dot folders; choosing a folder still requires the safe-roots check (and never a navigation-only root/home folder). This locks down what *Pocket* can reach; other clients with your OpenCode password remain governed by OpenCode's own permissions.

### Updates

Pocket checks for a new version on open, on return and every few minutes. When a new build is live, an amber **"New version of Pocket is ready — Refresh"** banner appears — one tap reloads onto it. **Settings → App updates** shows the version, **Check for updates**, and **Refresh now**.

## Configuration

Defaults work as-is. To customize, edit `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "plugins": [
    {
      "package": "opencode-pocket",
      "options": {
        "pwaUrl": "https://bhairabmahanta.github.io/opencode-pocket/", // "" disables chat links
        "webPush": true,
        "nativePush": true,
        "notify": "changes",   // "changes" | "always" | "off"
        "maxDeliverables": 300,
        "maxChanges": 500
      }
    }
  ]
}
```

**Self-host the app?** Fork this repo and let `.github/workflows/pages.yml` deploy `apps/pwa` on push to `main` (Settings → Pages → Source: **GitHub Actions**), or run `npm run build:pwa` and upload `apps/pwa/dist` to any static host. Then set `pwaUrl` and allow your origin: `opencode service set cors https://your-origin` (comma-separate multiple origins).

## How it works

```
┌──────────────────── Your computer ────────────────────┐
│  OpenCode server                                       │
│   ├─ opencode-pocket plugin                            │
│   │    • collects files your agent creates/changes     │
│   │    • pocket_share tool → links in chat             │
│   │    • Web Push + native push notifications          │
│   └─ /api/fs/*, /api/rpc/pocket/*, /api/event          │
└──────────────────────────┬─────────────────────────────┘
                           │  your OpenCode URL (LAN or OpenTunnel)
              ┌────────────┴─────────────┐
     Official OpenCode app         Pocket PWA (apps/pwa)
     chat + tap-to-open links      Chat · Files · Browse · Offline copies · Preview · Share · Alerts
```

The plugin runs inside your OpenCode server; Pocket is a static PWA that talks to the same server and password. Use Pocket as your full mobile front end, or keep the OpenCode app for voice calls and native features.

| Preview | In Pocket |
| --- | --- |
| PDF | Inline, page by page (PDF.js) |
| Images (PNG, JPEG, WebP, GIF, SVG…) | Inline, tap for full-screen zoom |
| Word (`.docx`) | Inline (Mammoth) |
| Excel (`.xlsx`, `.xls`) | Table with sheet tabs (SheetJS) |
| CSV / TSV | Table |
| Markdown / HTML | Rendered (sanitised / sandboxed) |
| Code / text | Monospace viewer (first 400 KB) |
| Video / audio | Native players |
| Everything else (`.pptx`, archives, …) | Share / download card |

## Security & privacy

- **The hosted app holds nothing.** <https://bhairabmahanta.github.io/opencode-pocket/> is static HTML/CSS/JS with no backend, database, server address or password. Your URL and password live only in your phone browser's `localStorage` and are sent only to your server (HTTP Basic auth, over LAN or your own tunnel). Anyone else opening the URL sees the Connect screen and can only connect to their own server.
- **The repo holds nothing private.** No server URLs, passwords, API keys or personal files — demo screenshots use `127.0.0.1` and sample files. Pocket's state lives on your computer at `~/.opencode-pocket/state.json` (override with `OPENCODE_POCKET_HOME`).
- **Rotate a leaked password:** `opencode service set password "a-long-new-password"` then `opencode service restart`; reconnect the phone via Settings → Edit connection.
- **Keep remote access tight:** use the LAN URL on home Wi-Fi, or turn remote off when not travelling (`opencode service set remote false`; `opencode pair --remote` brings it back). Only allow origins you actually use in `cors`.
- **Disconnect** in Settings removes the saved connection on that device and unsubscribes its push endpoint.

## Development

```sh
npm install
npm run build          # plugin + PWA
npm run typecheck      # both workspaces
npm run dev:pwa        # http://localhost:5173
```

Run a throwaway server (loads `./packages/plugin` from the repo's `opencode.json`):

```sh
OPENCODE_PASSWORD=pocket-test opencode serve --port 4097 --cors http://localhost:5173
```

Then open <http://localhost:5173>, connect to `http://127.0.0.1:4097` with password `pocket-test`.

| Path | What |
| --- | --- |
| [`packages/plugin`](packages/plugin) | `opencode-pocket` npm package — OpenCode server plugin (hooks, `pocket_share` tool, RPC, Web Push, pairing CLI). |
| [`apps/pwa`](apps/pwa) | Pocket mobile app — Vite + React PWA. |
| [`scripts/pair-qr.mjs`](scripts/pair-qr.mjs) | Pairing QR CLI (bundled into the plugin as `opencode-pocket pair`). |
| [`.github/workflows/pages.yml`](.github/workflows/pages.yml) | Builds and deploys the PWA to GitHub Pages. |

Release: bump versions, `npm run build`, `npm publish -w packages/plugin --access public`, push to `main` (Pages redeploys automatically). Requirements: Node 20+, OpenCode 2.x, a Windows or Linux computer, and a phone — Android (Chrome) is the primary target; iPhone/iOS is supported on a best-effort basis (no iOS-specific fixes promised, contributions welcome).

## License

MIT
