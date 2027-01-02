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
 *   --local <url>     Local OpenCode service URL (defaults to the URL in OpenCode's service state file, else port 49374 on Linux/macOS and 28894 on Windows).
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
    --local <url>     Local OpenCode service URL (default: current service URL from
                      OpenCode's state file, else 127.0.0.1:49374 Linux / :28894 Windows)
    --password <pw>   Overrides the password read from OpenCode's service files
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
const DEFAULT_LOCAL = `http://127.0.0.1:${process.platform === "win32" ? 28894 : 49374}`;
const localOverride = arg("local", process.env.POCKET_LOCAL_URL || "");

const preferRemote = process.argv.includes("--remote");
const opencodeCommand = process.env.POCKET_OPENCODE_BIN || "opencode";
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

function stripAnsi(value) {
  return String(value ?? "").replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, "");
}

function tunnelUrlFromText(text) {
  for (const match of String(text ?? "").matchAll(/https:\/\/[^\s"'<>]+/gi)) {
    try {
      const url = new URL(match[0]);
      if (url.hostname.toLowerCase().endsWith(".opentunnel.xyz")) return url.origin;
    } catch {
      // ignore malformed URLs
    }
  }
  return "";
}

function readServiceRecords() {
  const configDirs = [
    process.env.XDG_CONFIG_HOME ? path.join(process.env.XDG_CONFIG_HOME, "opencode") : "",
    path.join(os.homedir(), ".config", "opencode"),
    process.env.APPDATA ? path.join(process.env.APPDATA, "opencode") : "",
  ].filter(Boolean);
  const stateDirs = [
    process.env.XDG_STATE_HOME ? path.join(process.env.XDG_STATE_HOME, "opencode") : "",
    path.join(os.homedir(), ".local", "state", "opencode"),
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "opencode", "state") : "",
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "opencode") : "",
  ].filter(Boolean);
  const files = [...new Set([...configDirs, ...stateDirs].map((dir) => path.join(dir, "service.json")))];
  const records = [];
  for (const file of files) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      if (parsed && typeof parsed === "object") records.push(parsed);
    } catch {
      // try next file
    }
  }
  return records;
}

function pickLocalUrl(records) {
  for (const record of records) {
    if (typeof record?.url === "string" && /^https?:\/\//i.test(record.url) && isLoopback(record.url)) {
      return record.url.replace(/\/+$/, "");
    }
  }
  return "";
}

function enableRemote() {
  try {
    const args = ["pair", "--remote", "--yes"];
    const options = {
      encoding: "utf8",
      timeout: 180_000,
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
      input: "",
    };
    let result;
    if (process.platform === "win32") {
      // Run via cmd.exe so npm's opencode.cmd shim is found, without shell:true's
      // Node 22 deprecation warning about unescaped args.
      const quote = (value) => (/[\s"&<>|^]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
      const line = [opencodeCommand, ...args].map(quote).join(" ");
      result = spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `"${line}"`], {
        ...options,
        windowsVerbatimArguments: true,
      });
    } else {
      result = spawnSync(opencodeCommand, args, options);
    }
    const output = stripAnsi(`${result.stdout || ""}\n${result.stderr || ""}`).trim();
    if (result.error) {
      if (result.error.code === "ENOENT") {
        return {
          ok: false,
          output,
          reason: `Could not find the \`${opencodeCommand}\` command in PATH (set POCKET_OPENCODE_BIN to the opencode binary or pass --server <https-url>).`,
        };
      }
      if (result.error.code === "ETIMEDOUT") {
        return {
          ok: false,
          output,
          reason: `\`${opencodeCommand} pair --remote --yes\` timed out after 180s while setting up OpenTunnel.`,
        };
      }
      return { ok: false, output, reason: `Could not run \`${opencodeCommand} pair --remote --yes\`: ${result.error.message}` };
    }
    if (result.status !== 0) {
      const tail = output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(-3).join(" | ");
      return {
        ok: false,
        output,
        reason: `\`${opencodeCommand} pair --remote --yes\` exited with code ${result.status ?? result.signal ?? "unknown"}${tail ? `: ${tail}` : ""}.`,
      };
    }
    return { ok: true, output, reason: "" };
  } catch (error) {
    return { ok: false, output: "", reason: `Could not run \`${opencodeCommand} pair --remote --yes\`: ${error?.message || String(error)}` };
  }
}

// OpenCode keeps the password in the config service file and the active URL in
// its state service file. Read both so `pair` follows a custom port / platform default.
const serviceRecords = readServiceRecords();
if (!password) {
  for (const record of serviceRecords) {
    if (typeof record?.password === "string" && record.password) {
      password = record.password;
      break;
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

let local = localOverride || pickLocalUrl(serviceRecords) || DEFAULT_LOCAL;
const auth = "Basic " + Buffer.from(`opencode:${password}`).toString("base64");
async function fetchInfo() {
  const response = await fetch(`${local}/api/info`, {
    headers: { Authorization: auth },
    signal: AbortSignal.timeout(8_000),
  });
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
  let remoteStatus = "";
  let remoteOutput = "";
  if (preferRemote && !infoError && !isPublicHttps(serverUrl)) {
    console.error("  Enabling OpenCode remote access (opencode pair --remote --yes) — this can take a minute…");
    const enabled = enableRemote();
    remoteOutput = enabled.output;
    if (!enabled.ok) {
      remoteStatus = enabled.reason;
      // The command may have timed out after the tunnel was already attached.
      await sleep(1000);
      try {
        if (!localOverride) local = pickLocalUrl(readServiceRecords()) || local;
        serverUrl = pickServerUrl(await fetchInfo(), true);
      } catch {
        // tunnel may still be starting
      }
    } else {
      const deadline = Date.now() + 30_000;
      while (Date.now() < deadline && !isPublicHttps(serverUrl)) {
        await sleep(750);
        try {
          if (!localOverride) local = pickLocalUrl(readServiceRecords()) || local;
          serverUrl = pickServerUrl(await fetchInfo(), true);
        } catch {
          // tunnel may still be starting
        }
      }
      if (!isPublicHttps(serverUrl)) {
        const fromOutput = tunnelUrlFromText(enabled.output);
        if (fromOutput) {
          serverUrl = fromOutput;
          remoteStatus = "the server did not report the tunnel URL in /api/info yet — using the OpenTunnel address printed by `opencode pair`";
        } else {
          remoteStatus = "`opencode pair --remote --yes` finished, but no HTTPS OpenTunnel URL appeared in /api/info within 30s";
        }
      }
    }
  }

  if (!serverUrl && infoError) {
    console.error(`Could not reach the OpenCode service at ${local}: ${infoError}`);
    console.error("Make sure OpenCode is running on this computer (`opencode service status`), then try again.");
    if (!localOverride) console.error("You can also pass the right address with --local <url> (find it with `opencode service status`).");
    process.exit(1);
  }
  if (!serverUrl) serverUrl = local;

  if (preferRemote && isLoopback(serverUrl)) {
    console.error("");
    console.error(`  Only a local server URL is available: ${serverUrl}`);
    console.error("  A phone cannot reach 127.0.0.1/localhost — on the phone that is the phone itself.");
    console.error("");
    console.error(`  Could not enable OpenCode remote access: ${remoteStatus || "OpenCode did not report a public HTTPS URL."}`);
    const excerpt = remoteOutput.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(-6);
    if (excerpt.length > 0) {
      console.error("  Output from `opencode pair --remote --yes`:");
      for (const line of excerpt) console.error(`    ${line}`);
    }
    console.error("");
    console.error("  Check that this computer can reach https://opentunnel.xyz, then try:");
    console.error("    opencode pair --remote --yes");
    console.error("    npx opencode-pocket pair --remote");
    console.error("  Or pass an existing tunnel URL: npx opencode-pocket pair --server https://<route>.<tunnel>.opentunnel.xyz");
    console.error("");
    process.exit(1);
  }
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
