import { useEffect, useRef, useState, type FormEvent } from "react";
import { Api, normalizeServerUrl, type Connection } from "../lib/api";
import type { ThemeChoice } from "../lib/connection";
import { applyTheme } from "../lib/connection";
import { parsePairLink } from "../lib/pairing";
import { QrScanner } from "../components/QrScanner";
import { Sheet } from "../components/Sheet";
import { Icon, LogoMark } from "../components/Icon";

export function ConnectPage({
  theme,
  setTheme,
  onConnected,
  initial,
  mode = "connect",
  onCancel,
}: {
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  onConnected: (connection: Connection) => void;
  initial?: { url?: string; password?: string };
  mode?: "connect" | "add";
  onCancel?: () => void;
}) {
  const adding = mode === "add";
  const [url, setUrl] = useState(initial?.url ?? "");
  const [password, setPassword] = useState(initial?.password ?? "");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanKey, setScanKey] = useState(0);

  const cycleTheme = () => {
    const next: ThemeChoice = theme === "system" ? "dark" : theme === "dark" ? "light" : "system";
    applyTheme(next);
    setTheme(next);
  };

  async function connect(rawUrl: string, rawPassword: string) {
    if (busy) return;
    setError(null);
    let normalized = "";
    try {
      normalized = normalizeServerUrl(rawUrl);
      if (!normalized) throw new Error("empty");
    } catch {
      setError("Enter a valid server URL, for example https://your-tunnel.opentunnel.xyz");
      return;
    }
    setBusy(true);
    const candidate: Connection = { url: normalized, password: rawPassword };
    const api = new Api(candidate);
    let serverHostname = "";
    try {
      const info = await api.info();
      serverHostname = typeof info?.hostname === "string" ? info.hostname.trim() : "";
    } catch (err: any) {
      setBusy(false);
      setError(
        err?.status === 401
          ? "The server rejected the password. Check the password in service.json."
          : err?.message || "Could not reach the server.",
      );
      return;
    }
    try {
      await api.rpc("info", {});
    } catch {
      setBusy(false);
      setError(
        "Connected to OpenCode, but the Pocket plugin isn't responding. Install and enable the opencode-pocket plugin on your computer, then try again.",
      );
      return;
    }
    setBusy(false);
    onConnected({
      ...candidate,
      label: name.trim() || serverHostname || undefined,
      hostname: serverHostname || undefined,
    });
  }

  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current) return;
    autoRan.current = true;
    if (initial?.url && initial?.password) {
      void connect(initial.url, initial.password);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    void connect(url, password);
  }

  function onScanText(text: string) {
    setScanOpen(false);
    const parsed = parsePairLink(text);
    if (!parsed) {
      setError("That QR isn't a Pocket pairing QR. Run `npx opencode-pocket pair` on your computer and scan the QR it prints.");
      return;
    }
    setUrl(parsed.url);
    setPassword(parsed.password);
    void connect(parsed.url, parsed.password);
  }

  return (
    <div className="connect-page">
      <section className="connect-hero">
        <div className="connect-topline">
          <span className="connect-brand-mark">
            <LogoMark size={34} />
            <span>OpenCode Pocket</span>
          </span>
          <button type="button" className="theme-fab" onClick={cycleTheme} aria-label="Change theme">
            <Icon name={theme === "light" ? "sun" : theme === "dark" ? "moon" : "monitor"} size={18} />
          </button>
        </div>
        <div className="connect-stamp" aria-hidden="true">
          <span>{adding ? "Add" : "Dispatch"}</span>
          <strong>{adding ? "02" : "01"}</strong>
        </div>
        <h1 className="connect-headline">
          Your agent makes it.
          <br />
          <em>Pocket brings it.</em>
        </h1>
        <p className="connect-lede">
          {adding
            ? "Connect another computer. Switch between your computers anytime from the Pocket header."
            : "Preview, download and share the files your agent creates — straight from your phone."}
        </p>
        <div className="connect-rail" aria-hidden="true" />
      </section>

      <form className="connect-card" onSubmit={submit}>
        {onCancel && (
          <button type="button" className="link-btn connect-cancel" onClick={onCancel}>
            <Icon name="back" size={15} />
            Back to Pocket
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-block connect-scan-btn"
          onClick={() => {
            setError(null);
            setScanKey((value) => value + 1);
            setScanOpen(true);
          }}
        >
          <Icon name="qr" size={18} />
          Scan pairing QR
        </button>
        <label className="field">
          <span className="field-label">Server URL</span>
          <div className="field-input">
            <Icon name="globe" size={18} />
            <input
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="https://your-tunnel.opentunnel.xyz"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
            />
          </div>
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <div className="field-input">
            <Icon name="lock" size={18} />
            <input
              type={showPassword ? "text" : "password"}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Server password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="field-eye"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
            </button>
          </div>
        </label>
        <label className="field">
          <span className="field-label">Computer name (optional)</span>
          <div className="field-input">
            <Icon name="server" size={18} />
            <input
              type="text"
              autoCapitalize="words"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Laptop, Office PC…"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
        </label>

        {error && (
          <div className="alert alert-error">
            <Icon name="info" size={18} />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? <span className="spinner spinner-light" /> : <Icon name="arrowRight" size={19} />}
          {busy ? (adding ? "Adding…" : "Connecting…") : adding ? "Add computer" : "Connect"}
        </button>
      </form>

      <div className="connect-help">
        <button type="button" className="link-btn" onClick={() => setHelpOpen((value) => !value)}>
          <Icon name={helpOpen ? "chevronDown" : "chevronRight"} size={16} />
          Where do I find the URL and password?
        </button>
        {helpOpen && (
          <div className="help-body">
            <p>
              <strong>Server URL</strong> — the address of the OpenCode server on your computer. Pairing with{" "}
              <code>opencode pair --remote</code> shows the same tunnel URL your OpenCode app uses, like{" "}
              <code>https://….opentunnel.xyz</code>.
            </p>
            <p>
              <strong>Password</strong> — on your computer open the OpenCode service file and copy the <code>password</code> value.
              Linux: <code>~/.config/opencode/service.json</code> · Windows:{" "}
              <code>%USERPROFILE%\.config\opencode\service.json</code>.
            </p>
            <p>
              <strong>Hosted Pocket</strong> — if this app isn't served from your computer, allow its origin on the server. For the hosted app:{" "}
              <code>opencode service set cors https://bhairabmahanta.github.io</code>, then{" "}
              <code>opencode service restart</code>.
            </p>
            <p>
              <strong>Fastest way:</strong> on your computer run <code>npx opencode-pocket pair</code> — it prints a QR code; scan it with
              your phone camera and this form fills in by itself.
            </p>
          </div>
        )}
      </div>
      <div className="connect-foot">Local-first · files stay on your computer</div>
      <Sheet open={scanOpen} title="Scan pairing QR" onClose={() => setScanOpen(false)}>
        <p className="panel-note">
          Scan the QR from <code>npx opencode-pocket pair</code> (or <code>node scripts/pair-qr.mjs</code>) on your computer.
        </p>
        <QrScanner key={scanKey} onResult={onScanText} />
      </Sheet>
    </div>
  );
}
