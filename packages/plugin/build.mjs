import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const src = (name) => fileURLToPath(new URL(`./src/${name}`, import.meta.url));
const outdir = fileURLToPath(new URL("./dist", import.meta.url));
const pairEntry = fileURLToPath(new URL("../../scripts/pair-qr.mjs", import.meta.url));

await build({
  entryPoints: [src("index.ts"), src("rpc.ts")],
  outdir,
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node20",
  sourcemap: false,
  minify: false,
  external: ["@opencode/plugin", "@opencode/plugin/*", "@opentunnel/client", "effect", "effect/*"],
  banner: {
    js: `// opencode-pocket v${pkg.version}`,
  },
  logLevel: "info",
});

// Standalone `opencode-pocket pair` CLI (bin). Bundled so it needs no extra dependencies.
await build({
  entryPoints: [pairEntry],
  outdir,
  entryNames: "pair",
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node20",
  sourcemap: false,
  minify: false,
  banner: {
    js: `// opencode-pocket pair v${pkg.version}`,
  },
  logLevel: "info",
});
