// Generates docs/_social.html — a 1280x640 social preview card source.
// Used once with Playwright to render docs/social-preview.png.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const fontPath = path.join(root, "node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2");
const fontB64 = fs.readFileSync(fontPath).toString("base64");
const pngSize = (file) => {
  const buf = fs.readFileSync(file);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
};
for (const name of ["files-dark.png", "chat.png", "pdf-preview.png"]) {
  const s = pngSize(path.join(root, "docs/screenshots", name));
  console.log(name, s.w + "x" + s.h);
}

const html = `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
@font-face {
  font-family: "Archivo";
  src: url(data:font/woff2;base64,${fontB64}) format("woff2");
  font-weight: 100 900;
  font-stretch: 62% 125%;
  font-display: block;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1280px; height: 640px; overflow: hidden; }
body {
  font-family: "Archivo", "Segoe UI", sans-serif;
  background: #070c18;
  color: #fff;
  position: relative;
}
.bg {
  position: absolute; inset: 0;
  background:
    radial-gradient(620px 460px at 88% 18%, rgba(43, 75, 255, 0.42), transparent 65%),
    radial-gradient(560px 420px at 70% 96%, rgba(255, 183, 43, 0.22), transparent 62%),
    radial-gradient(520px 420px at 6% 100%, rgba(33, 68, 229, 0.25), transparent 65%),
    #070c18;
}
.grid {
  position: absolute; inset: 0;
  background-image:
    linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(900px 620px at 40% 45%, #000 30%, transparent 100%);
  -webkit-mask-image: radial-gradient(900px 620px at 40% 45%, #000 30%, transparent 100%);
}
.rail {
  position: absolute; left: 0; top: 0; bottom: 0; width: 14px;
  background: repeating-linear-gradient(180deg, #ffb72b 0 46px, #070c18 46px 58px, #4f7cff 58px 104px, #070c18 104px 116px);
}
.left { position: absolute; left: 74px; top: 46px; width: 640px; }
.brand { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
.brand img { width: 62px; height: 62px; border-radius: 16px; box-shadow: 0 12px 30px -8px rgba(0,0,0,0.7), 0 0 0 1.5px rgba(255,255,255,0.14); }
.eyebrow { font-size: 16px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #9fb4ff; }
h1 {
  font-size: 88px; line-height: 0.92; font-weight: 850; font-stretch: 124%; letter-spacing: -0.025em;
  margin-bottom: 20px;
}
h1 .pocket { color: #ffb72b; display: block; }
.tag { font-size: 26px; line-height: 1.3; font-weight: 560; color: #cfdaf3; max-width: 590px; margin-bottom: 22px; letter-spacing: -0.01em; }
.tag b { color: #fff; font-weight: 720; }
.pills { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 26px; }
.pill {
  display: inline-flex; align-items: center; gap: 8px;
  font-size: 16px; font-weight: 680; letter-spacing: 0.01em; color: #0d1424;
  background: #ffb72b; border-radius: 999px; padding: 9px 16px;
}
.pill.alt { background: #16223c; color: #e7eeff; box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.12); }
.pill .dot { width: 7px; height: 7px; border-radius: 50%; background: #ffb72b; }
.cmd {
  display: inline-flex; align-items: center; gap: 12px;
  font-family: "Cascadia Mono", Consolas, monospace; font-size: 19px; font-weight: 600; color: #eef3ff;
  background: rgba(10, 17, 33, 0.86); border: 1.5px solid rgba(255,255,255,0.14);
  border-radius: 14px; padding: 14px 20px; box-shadow: 0 16px 40px -18px rgba(0,0,0,0.8);
}
.cmd .prompt { color: #ffb72b; }
.cmd .arg { color: #9db6ff; }
.foot { margin-top: 22px; display: flex; gap: 18px; align-items: center; font-size: 17px; font-weight: 620; color: #8fa3c9; }
.foot .sep { width: 5px; height: 5px; border-radius: 50%; background: #40527a; }
.foot .url { color: #ffd27a; }
.phones { position: absolute; right: 0; top: 0; width: 570px; height: 640px; }
.phone {
  position: absolute; border-radius: 34px; overflow: hidden; background: #0b1120;
  border: 2px solid rgba(255,255,255,0.16);
  box-shadow: 0 40px 90px -30px rgba(0,0,0,0.9), 0 0 0 1px rgba(0,0,0,0.6);
}
.phone img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; }
.p-back { width: 250px; height: 560px; right: 296px; top: 104px; transform: rotate(-9deg); }
.p-mid  { width: 258px; height: 580px; right: 150px; top: 62px; transform: rotate(-1.5deg); }
.p-front { width: 274px; height: 616px; right: -30px; top: 54px; transform: rotate(5.5deg); }
.badge-float {
  position: absolute; right: 26px; top: 26px; z-index: 5;
  display: flex; align-items: center; gap: 8px;
  background: #ffb72b; color: #1a0f00; font-weight: 800; font-size: 15px; letter-spacing: 0.03em;
  border-radius: 999px; padding: 9px 15px; box-shadow: 0 14px 30px -10px rgba(0,0,0,0.8);
  transform: rotate(3deg);
}
</style></head>
<body>
  <div class="bg"></div>
  <div class="grid"></div>
  <div class="rail"></div>
  <div class="left">
    <div class="brand">
      <img src="../apps/pwa/public/icons/icon-192.png" alt="" />
      <div class="eyebrow">OpenCode plugin + mobile PWA</div>
    </div>
    <h1>OpenCode<span class="pocket">Pocket</span></h1>
    <div class="tag">Chat with your coding agent and get <b>the files it makes</b> on your phone — preview, share, even offline.</div>
    <div class="pills">
      <span class="pill">Chat built in</span>
      <span class="pill">Offline copies</span>
      <span class="pill alt"><span class="dot"></span>One-tap share</span>
      <span class="pill alt"><span class="dot"></span>PDF · Word · Excel</span>
    </div>
    <div class="cmd"><span class="prompt">$</span> opencode plugin add <span class="arg">opencode-pocket</span></div>
    <div class="foot">
      <span class="url">bhairabmahanta.github.io/opencode-pocket</span>
      <span class="sep"></span><span>MIT</span>
      <span class="sep"></span><span>Self-hosted</span>
    </div>
  </div>
  <div class="phones">
    <div class="badge-float">★ Star on GitHub</div>
    <div class="phone p-back"><img src="screenshots/chat.png" alt="" /></div>
    <div class="phone p-mid"><img src="screenshots/pdf-preview.png" alt="" /></div>
    <div class="phone p-front"><img src="screenshots/files-dark.png" alt="" /></div>
  </div>
</body></html>`;
fs.writeFileSync(path.join(root, "docs/_social.html"), html);
console.log("wrote docs/_social.html");
