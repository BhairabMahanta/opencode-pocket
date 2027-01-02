# opencode-pocket

The server plugin for [OpenCode Pocket](https://github.com/BhairabMahanta/opencode-pocket) — chat with your agent and preview, download and share the files it creates, straight from your phone. Works on Windows and Linux computers; Android is the primary phone target (iPhone/iOS is best-effort).

## What it does

- **Auto-detects files your agent creates or changes** in a session (no git required) — tracks tool writes (`write`/`edit`/`patch`) and scans the workspace at the end of each turn for files modified since the turn started, so shell/Python-generated PDFs and reports are caught too.
- **`pocket_share` tool** — the agent can mark deliverables (PDF, Word, Excel, images, archives, reports…) and returns tap-to-open links you can put in the chat.
- **`pocket_preview` tool** — the agent registers the live URL of a website/dev server it's building (e.g. `http://localhost:5173`); Pocket shows a **Live** button in the chat. When this computer already has an OpenTunnel identity (`opencode pair --remote` / `opentunnel`), the plugin attaches a temporary HTTPS route to that tunnel via a local rewriting proxy (Host/Origin rewritten to localhost, WebSocket HMR forwarded), so the page opens inside Pocket from any network. Without a tunnel it falls back to the LAN address (`localhost` → this computer's LAN IP).
- **Web Push notifications** to your Pocket PWA when a prompt finishes or files change (VAPID keys are generated and stored locally for you).
- **Native push notifications** through OpenCode's own phone notification relay, when available.
- **Uploads into project folders** — RPC methods `upload` and `mkdir` let Pocket's Browse screen write files (up to 50 MB each) and create folders inside safe project directories, using the same safe-roots rules as the app (drive roots, system folders, your home folder, `.git`, `.opencode-pocket`, path traversal and symlink/junction escapes are refused).
- **RPC methods** for the Pocket app: `info`, `deliverables`, `changes`, `share`, `remove`, `clearChanges`, `subscribe`, `unsubscribe`, `testNotification`, `upload`, `mkdir`, `preview`, `setPreview`, `clearPreview`.
- **Always-on agent instructions** so the model knows to call `pocket_share` for deliverables.

Your files never leave your computer except through your own OpenCode server. Pocket keeps its small state file at `~/.opencode-pocket/state.json` (override with `OPENCODE_POCKET_HOME`).

## Install

```sh
opencode plugin add opencode-pocket
opencode service set cors https://bhairabmahanta.github.io
opencode service restart
```

The plugin defaults `pwaUrl` to the hosted Pocket app (`https://bhairabmahanta.github.io/opencode-pocket/`), so tap-to-open links work out of the box — no repo clone, no self-hosting. The `cors` line lets that hosted PWA talk to your OpenCode server (it's an origin allow-list, not auth — your server password still protects everything).

Then pair your phone: run `npx opencode-pocket pair --remote` on your computer and scan the QR code with your phone camera. `--remote` uses the public HTTPS OpenTunnel URL (`https://….opentunnel.xyz`) and enables remote access if it isn't already on — a phone cannot reach `127.0.0.1`/`localhost` (that is the phone itself), and the hosted HTTPS app blocks plain `http://` LAN URLs as mixed content. It reads the password from the OpenCode config service file - Linux: `~/.config/opencode/service.json` (or `$XDG_CONFIG_HOME/opencode/service.json`), Windows: `%USERPROFILE%\.config\opencode\service.json` (or `%APPDATA%\opencode\service.json`) - and the running URL from OpenCode's state service file (`~/.local/state/opencode/service.json`), falling back to the platform default port - and opens the hosted Pocket app with the connection form pre-filled. Point `--pwa` at your own deployment or pass `--server` to override the URL. The same commands work in PowerShell, cmd and Linux shells.

**Platforms:** Windows and Linux computers running OpenCode 2.x. Phone: Android (Chrome) is the primary, well-tested target; iPhone/iOS Safari works as a best-effort PWA — iOS-specific bugs aren't actively worked on, but issues and PRs are welcome.

To customize options in `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "plugins": [
    {
      "package": "opencode-pocket",
      "options": {
        "pwaUrl": "https://<you>.github.io/opencode-pocket/"
      }
    }
  ]
}
```

OpenCode reloads plugins automatically when the config changes; `opencode service restart` guarantees it.

From source (development):

```sh
npm install
npm run build:plugin
```

```jsonc
{
  "plugins": [
    {
      "package": "/absolute/path/to/opencode-pocket/packages/plugin",
      "options": { "pwaUrl": "http://localhost:5173/" }
    }
  ]
}
```

## Options

| Option            | Default                                             | Description                                                                 |
| ----------------- | --------------------------------------------------- | --------------------------------------------------------------------------- |
| `pwaUrl`          | `https://bhairabmahanta.github.io/opencode-pocket/` | Public URL of the Pocket PWA used for tap-to-open links (`""` disables links). |
| `webPush`         | `true`         | Send Web Push notifications to subscribed Pocket apps.                      |
| `nativePush`      | `true`         | Send extra notifications through OpenCode's native phone push relay.        |
| `tunnelPreview`   | `true`         | Route Live previews through the existing OpenTunnel identity as a temporary HTTPS URL when one is available (falls back to LAN otherwise). |
| `notify`          | `"changes"`    | `"changes"` (notify when files changed), `"always"` (also plain prompt-finished), `"off"`. |
| `maxDeliverables` | `300`          | Maximum files kept in the Pocket library.                                   |
| `maxChanges`      | `500`          | Maximum session change records kept.                                        |

## HTTP API (RPC)

The plugin registers the `pocket` RPC group (`POST /api/rpc/pocket/<method>` with `{ "input": … }`, authenticated like the rest of the server):

| Method                  | Input                                                   | Output                                                         |
| ----------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| `info`                  | `{}`                                                    | version, app URL, push capability, VAPID public key, subscriber count, LAN addresses |
| `upload`                | `{ directory, path, data (base64), overwrite? }`       | `{ ok, path?, size?, error? }` — write a file into a safe project folder (max 50 MB) |
| `mkdir`                 | `{ directory, path }`                                   | `{ ok, path?, error? }` — create a folder inside a safe project folder |
| `preview`               | `{ sessionID }`                                         | `{ url?, path?, title? }` — live preview for this session (HTTPS tunnel URL when active, LAN URL otherwise) |
| `setPreview`            | `{ sessionID, url, title? }`                            | `{ ok, url?, title? }`                                        |
| `clearPreview`          | `{ sessionID }`                                         | `{ ok }`                                                       |
| `deliverables`          | `{}`                                                    | `{ items: Deliverable[] }`                                     |
| `changes`               | `{ sessionID? }`                                        | `{ items: ChangeRecord[] }`                                    |
| `share`                 | `{ paths[], title?, note?, sessionID? }`                | `{ items, urls }`                                              |
| `remove`                | `{ id }`                                                | `{ ok }`                                                       |
| `clearChanges`          | `{ sessionID? }`                                        | `{ ok }`                                                       |
| `subscribe`             | `{ endpoint, keys: { p256dh, auth }, expirationTime?, userAgent? }` | `{ ok, count }`                                    |
| `unsubscribe`           | `{ endpoint }`                                          | `{ ok, count }`                                                |
| `testNotification`      | `{ title?, body? }`                                     | `{ ok, webSent, webFailed, native, errors? }`                  |

The plugin also emits `rpc.pocket.updated` events on `/api/event` so the PWA refreshes live.

## Pair your phone (QR)

```sh
npx opencode-pocket pair --remote
```

Prints a QR code (and link) that opens the Pocket app with your server URL and password pre-filled. Uses the public HTTPS URL reported by `/api/info`; with `--remote` it runs `opencode pair --remote --yes` when no tunnel is active, waits up to 30s for the OpenTunnel URL to appear, and falls back to the URL printed by that command. If setup fails or only a loopback URL (`127.0.0.1`/`localhost`) remains, it exits with the command's output and instructions instead of printing an unreachable QR. Reads the password from `~/.config/opencode/service.json` (Linux, plus `$XDG_CONFIG_HOME`) or `%USERPROFILE%\.config\opencode\service.json` / `%APPDATA%\opencode\service.json` (Windows), and auto-detects the local service URL from `~/.local/state/opencode/service.json` (platform default fallback: port `49374` Linux/macOS, `28894` Windows). Options: `--pwa <url>`, `--server <url>`, `--remote`, `--local <url>`, `--password <pw>`, `--help`. Set `POCKET_OPENCODE_BIN` if `opencode` is not on PATH.

## Development

```sh
npm install
npm run build:plugin
npm run typecheck -w opencode-pocket
npm run pair
```

`npm run build:plugin` also bundles the `pair` CLI into `dist/pair.js` (the package's `bin`).

Run a throwaway server from the repository root (it picks up `opencode.json` in this repo):

```sh
opencode serve --port 4097 --cors http://localhost:5173
```

## License

MIT
