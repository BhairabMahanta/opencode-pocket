# opencode-pocket

The server plugin for [OpenCode Pocket](https://github.com/BhairabMahanta/opencode-pocket) — preview, download and share the files your agent creates, straight from your phone.

## What it does

- **Auto-detects files your agent creates or changes** in a session (no git required) — tracks tool writes (`write`/`edit`/`patch`) and scans the workspace at the end of each turn for files modified since the turn started, so shell/Python-generated PDFs and reports are caught too.
- **`pocket_share` tool** — the agent can mark deliverables (PDF, Word, Excel, images, archives, reports…) and returns tap-to-open links you can put in the chat.
- **Web Push notifications** to your Pocket PWA when a prompt finishes or files change (VAPID keys are generated and stored locally for you).
- **Native push notifications** through OpenCode's own phone notification relay, when available.
- **RPC methods** for the Pocket app: `info`, `deliverables`, `changes`, `share`, `remove`, `clearChanges`, `subscribe`, `unsubscribe`, `testNotification`.
- **Always-on agent instructions** so the model knows to call `pocket_share` for deliverables.

Your files never leave your computer except through your own OpenCode server. Pocket keeps its small state file at `~/.opencode-pocket/state.json` (override with `OPENCODE_POCKET_HOME`).

## Install

```sh
opencode plugin add opencode-pocket
```

Then point it at your deployed Pocket app in `~/.config/opencode/opencode.jsonc`:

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

OpenCode reloads plugins automatically when the config changes.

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
| `notify`          | `"changes"`    | `"changes"` (notify when files changed), `"always"` (also plain prompt-finished), `"off"`. |
| `maxDeliverables` | `300`          | Maximum files kept in the Pocket library.                                   |
| `maxChanges`      | `500`          | Maximum session change records kept.                                        |

## HTTP API (RPC)

The plugin registers the `pocket` RPC group (`POST /api/rpc/pocket/<method>` with `{ "input": … }`, authenticated like the rest of the server):

| Method                  | Input                                                   | Output                                                         |
| ----------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| `info`                  | `{}`                                                    | version, app URL, push capability, VAPID public key, subscriber count |
| `deliverables`          | `{}`                                                    | `{ items: Deliverable[] }`                                     |
| `changes`               | `{ sessionID? }`                                        | `{ items: ChangeRecord[] }`                                    |
| `share`                 | `{ paths[], title?, note?, sessionID? }`                | `{ items, urls }`                                              |
| `remove`                | `{ id }`                                                | `{ ok }`                                                       |
| `clearChanges`          | `{ sessionID? }`                                        | `{ ok }`                                                       |
| `subscribe`             | `{ endpoint, keys: { p256dh, auth }, expirationTime?, userAgent? }` | `{ ok, count }`                                    |
| `unsubscribe`           | `{ endpoint }`                                          | `{ ok, count }`                                                |
| `testNotification`      | `{ title?, body? }`                                     | `{ ok, webSent, webFailed, native, errors? }`                  |

The plugin also emits `rpc.pocket.updated` events on `/api/event` so the PWA refreshes live.

## Development

```sh
npm install
npm run build:plugin
npm run typecheck -w opencode-pocket
```

Run a throwaway server from the repository root (it picks up `opencode.json` in this repo):

```sh
opencode serve --port 4097 --cors http://localhost:5173
```

## License

MIT
