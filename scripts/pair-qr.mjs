#!/usr/bin/env node
/**
 * Print a QR code that connects the OpenCode Pocket app on your phone to the
 * OpenCode server running on this computer.
 *
 * Usage (installed plugin, no repo clone needed):
 *   npx opencode-pocket pair
 *   npx opencode-pocket pair --remote
 *
 * Or from a repo checkout:
 *   npm run pair -- --pwa https://<you>.github.io/opencode-pocket/
 *
 * Options:
 *   --pwa <url>       Public URL of the Pocket PWA (or POCKET_PWA_URL). Defaults to the hosted app.
 *   --server <url>    Server URL to put in the QR (defaults to the public URL reported by /api/info).
 *   --remote          Prefer the public tunnel URL, enabling OpenCode remote access (OpenTunnel) if needed.
 *   --local <url>     Local OpenCode service URL (defaults to http://127.0.0.1:28894).
 *   --password <pw>   Overrides the password read from ~/.config/opencode/service.json.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import qrcode from "qrcode-terminal";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`
  opencode-pocket pair — connect the Pocket app on your phone

  Usage:
    npx opencode-pocket pair [options]

  Options:
    --pwa <url>       Public URL of the Pocket PWA (default: hosted app)
    --server <url>    Server URL to put in the QR (default: public URL from /api/info)
    --remote          Prefer the public tunnel URL, enabling remote access if needed
                      (runs "opencode pair --remote --yes" when no tunnel is active)
    --local <url>     Local OpenCode service URL (default: http://127.0.0.1:28894)
    --password <pw>   Overrides the password read from ~/.config/opencode/service.json
    -h, --help        Show this help

  Your phone must use an HTTPS tunnel URL (https://<route>.<tunnel>.opentunnel.xyz).
  Loopback (127.0.0.1/localhost) points at the phone itself and will not connect.
`);
  process.exit(0);
}

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index >= 0 && process.argv[index + 1] && !process.argv[index + 1].startsWith("--")) return process.argv[index + 1];
  const prefixed = process.argv.find((value) => value.startsWith(`--${name}=`));
  if (prefixed) return prefixed.slice(name.length + 3);
  return fallback;
}

const DEFAULT_PWA = "https://bhairabmahanta.github.io/opencode-pocket/";
const pwaRaw = arg("pwa", process.env.POCKET_PWA_URL || DEFAULT_PWA);
const pwaUrl = pwaRaw.endsWith("/") ? pwaRaw : `${pwaRaw}/`;
const local = arg("local", process.env.POCKET_LOCAL_URL || "http://127.0.0.1:28894");

const preferRemote = process.argv.includes("--remote");
let serverUrl = arg("server", process.env.POCKET_SERVER_URL || "");
const explicitServer = !!serverUrl;
let password = arg("password", process.env.POCKET_PASSWORD || "");

function isLoopback(value) {
  try {
    const host = new URL(value).hostname.replace(/^\[|\]$/g, "").toLowerCase();
    return host === "localhost" || host === "::1" || host === "0.0.0.0" || host.startsWith("127.");
  } catch {
    return false;
  }
}

function isPublicHttps(value) {
  return /^https:\/\//i.test(value) && !isLoopback(value);
}

function pickServerUrl(info, preferRemoteUrl) {
  const urls = Array.isArray(info?.urls) ? info.urls : [];
  const publicUrl = urls.find((url) => isPublicHttps(url));
  if (preferRemoteUrl) {
    // Same preference as `opencode pair --remote`: tunnel URL first, LAN second, local last.
    const lanUrl = urls.find((url) => /^http:\/\//i.test(url) && !isLoopback(url));
    return publicUrl || lanUrl || urls[0] || "";
  }
  return publicUrl || urls[0] || "";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enableRemote() {
  try {
    const result = spawnSync("opencode", ["pair", "--remote", "--yes"], {
      encoding: "utf8",
      shell: process.platform === "win32",
      timeout: 60_000,
    });
    return result.status === 0;
  } catch {
    return false;
  }
}

if (!password) {
  // Linux/macOS: ~/.config/opencode/service.json (or $XDG_CONFIG_HOME/opencode/service.json).
  // Windows: %USERPROFILE%\.config\opencode\service.json (or %APPDATA%\opencode\service.json).
  const candidates = [
    process.env.XDG_CONFIG_HOME ? path.join(process.env.XDG_CONFIG_HOME, "opencode", "service.json") : "",
    path.join(os.homedir(), ".config", "opencode", "service.json"),
    process.env.APPDATA ? path.join(process.env.APPDATA, "opencode", "service.json") : "",
  ].filter(Boolean);
  for (const file of candidates) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      if (parsed?.password) {
        password = parsed.password;
        break;
      }
    } catch {
      // try next
    }
  }
}

if (!password) {
  console.error(
    "Could not find the OpenCode server password. Pass --password or make sure the service file exists:\n" +
      "  Linux:   ~/.config/opencode/service.json (or $XDG_CONFIG_HOME/opencode/service.json)\n" +
      "  Windows: %USERPROFILE%\\.config\\opencode\\service.json",
  );
  console.error("Tip: run this on the computer where OpenCode is installed — `npx opencode-pocket pair`.");
  process.exit(1);
}

const auth = "Basic " + Buffer.from(`opencode:${password}`).toString("base64");
async function fetchInfo() {
  const response = await fetch(`${local}/api/info`, { headers: { Authorization: auth } });
  if (!response.ok) throw new Error(`HTTP ${response.status}${response.status === 401 ? " (password rejected)" : ""}`);
  return await response.json();
}

if (!serverUrl) {
  let infoError = "";
  try {
    serverUrl = pickServerUrl(await fetchInfo(), preferRemote);
  } catch (error) {
    infoError = error?.message || String(error);
  }

  // `--remote` is an explicit opt-in to expose the server through OpenCode's
  // OpenTunnel. Plain `pair` never turns remote access on by itself.
  if (preferRemote && !infoError && !isPublicHttps(serverUrl)) {
    if (enableRemote()) {
      for (let attempt = 0; attempt < 12 && !isPublicHttps(serverUrl); attempt++) {
        await sleep(1000);
        try {
          serverUrl = pickServerUrl(await fetchInfo(), true);
        } catch {
          // tunnel may still be starting
        }
      }
    }
  }

  if (!serverUrl && infoError) {
    console.error(`Could not reach the OpenCode service at ${local}: ${infoError}`);
    console.error("Make sure OpenCode is running on this computer (`opencode service status`), then try again.");
    process.exit(1);
  }
  if (!serverUrl) serverUrl = local;
}

if (!explicitServer && isLoopback(serverUrl)) {
  console.error("");
  console.error(`  Only a local server URL is available: ${serverUrl}`);
  console.error("  A phone cannot reach 127.0.0.1/localhost — on the phone that is the phone itself.");
  console.error("  Enable OpenCode remote access (secure OpenTunnel HTTPS URL) and pair again:");
  console.error("");
  console.error("    npx opencode-pocket pair --remote");
  console.error("");
  console.error("  (or run `opencode pair --remote --yes` first, then `npx opencode-pocket pair`).");
  console.error("");
  process.exit(1);
}

if (!explicitServer && !/^http:\/\//i.test(pwaUrl) && /^http:\/\//i.test(serverUrl) && !isLoopback(serverUrl)) {
  console.warn("");
  console.warn("  Warning: the server URL is plain http:// while the Pocket app is served over HTTPS.");
  console.warn("  Mobile browsers block that as mixed content. Use `npx opencode-pocket pair --remote` for an HTTPS tunnel URL.");
  console.warn("");
}

const pairUrl = `${pwaUrl}#/connect?url=${encodeURIComponent(serverUrl)}&password=${encodeURIComponent(password)}`;

console.log("");
console.log("  OpenCode Pocket — pair your phone");
console.log("  ─────────────────────────────────");
console.log(`  Pocket app : ${pwaUrl}`);
console.log(`  Server     : ${serverUrl}`);
console.log("");
qrcode.generate(pairUrl, { small: true });
console.log("  Scan with your phone camera, or paste this link:");
console.log(`  ${pairUrl}`);
console.log("");
console.log("  The link contains your server password — treat it like one. It only fills the");
console.log("  connection form in the Pocket app; nothing is sent anywhere else.");
console.log("");
