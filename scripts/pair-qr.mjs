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
 *   --remote          Shorthand for `opencode pair --remote`: prefer the public tunnel URL.
 *   --local <url>     Local OpenCode service URL (defaults to http://127.0.0.1:28894).
 *   --password <pw>   Overrides the password read from ~/.config/opencode/service.json.
 */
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
    --server <url>    Server URL to put in the QR (default: public URL from /api/info, else local)
    --remote          Prefer the public tunnel URL (same as "opencode pair --remote")
    --local <url>     Local OpenCode service URL (default: http://127.0.0.1:28894)
    --password <pw>   Overrides the password read from ~/.config/opencode/service.json
    -h, --help        Show this help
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
let password = arg("password", process.env.POCKET_PASSWORD || "");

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

if (!serverUrl) {
  try {
    const auth = "Basic " + Buffer.from(`opencode:${password}`).toString("base64");
    const response = await fetch(`${local}/api/info`, { headers: { Authorization: auth } });
    if (response.ok) {
      const info = await response.json();
      const urls = Array.isArray(info.urls) ? info.urls : [];
      const publicUrl = urls.find((url) => /^https:\/\//i.test(url) && !/localhost|127\.0\.0\.1/i.test(url));
      if (preferRemote) {
        // Same preference as `opencode pair --remote`: tunnel URL first, LAN second, local last.
        const lanUrl = urls.find((url) => /^http:\/\/(?!127\.0\.0\.1|localhost)/i.test(url));
        serverUrl = publicUrl || lanUrl || urls[0] || "";
      } else {
        serverUrl = publicUrl || urls[0] || "";
      }
    }
  } catch {
    // fall through to the local default
  }
}
if (!serverUrl) serverUrl = local;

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
