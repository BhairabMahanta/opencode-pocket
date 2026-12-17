import { useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { marked } from "marked";
import { Icon } from "./Icon";
import { FileTile } from "./FileCard";
import { KIND_META, formatBytes } from "../lib/kinds";
import type { FileKind } from "../lib/types";

function extOf(name: string): string {
  return name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
}

export function Preview({ kind, name, blob }: { kind: FileKind; name: string; blob: Blob }) {
  switch (kind) {
    case "image":
      return <ImagePreview blob={blob} name={name} />;
    case "video":
      return <MediaPreview blob={blob} name={name} kind="video" />;
    case "audio":
      return <MediaPreview blob={blob} name={name} kind="audio" />;
    case "pdf":
      return <PdfPreview blob={blob} name={name} />;
    case "html":
      return <HtmlPreview blob={blob} name={name} />;
    case "sheet":
      return <SheetPreview blob={blob} />;
    case "doc":
      return extOf(name) === "docx" ? <DocxPreview blob={blob} /> : <UnsupportedPreview kind={kind} name={name} blob={blob} />;
    case "text":
      return extOf(name) === "md" || extOf(name) === "markdown" ? <MarkdownPreview blob={blob} /> : <TextPreview blob={blob} />;
    case "code":
      return <TextPreview blob={blob} />;
    default:
      return <UnsupportedPreview kind={kind} name={name} blob={blob} />;
  }
}

function useObjectUrl(blob: Blob): string {
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return url;
}

function ImagePreview({ blob, name }: { blob: Blob; name: string }) {
  const url = useObjectUrl(blob);
  const [full, setFull] = useState(false);
  return (
    <>
      <button type="button" className="image-wrap" onClick={() => setFull(true)} aria-label="Open full screen">
        <img src={url} alt={name} className="preview-image" />
        <span className="image-hint">Tap to zoom</span>
      </button>
      {full && (
        <div className="image-full" onClick={() => setFull(false)} role="presentation">
          <img src={url} alt={name} />
          <button type="button" className="image-full-close" aria-label="Close">
            <Icon name="close" size={22} />
          </button>
        </div>
      )}
    </>
  );
}

function MediaPreview({ blob, name, kind }: { blob: Blob; name: string; kind: "video" | "audio" }) {
  const url = useObjectUrl(blob);
  if (kind === "audio") {
    return (
      <div className="audio-card">
        <div className="audio-icon">
          <Icon name="audio" size={26} />
        </div>
        <div className="audio-name">{name}</div>
        <audio controls src={url} className="audio-player" />
      </div>
    );
  }
  return (
    <div className="video-wrap">
      <video controls playsInline src={url} className="preview-video" />
    </div>
  );
}

function TextPreview({ blob }: { blob: Blob }) {
  const [state, setState] = useState<{ text: string; truncated: boolean } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const limit = 400 * 1024;
    const slice = blob.size > limit ? blob.slice(0, limit) : blob;
    slice.text().then((text) => {
      if (!cancelled) setState({ text, truncated: blob.size > limit });
    });
    return () => {
      cancelled = true;
    };
  }, [blob]);
  if (!state) return <PreviewLoading label="Loading file…" />;
  return (
    <div className="text-preview">
      {state.truncated && <div className="preview-note">Showing the first {formatBytes(400 * 1024)} of this file.</div>}
      <pre className="code-block">{state.text}</pre>
    </div>
  );
}

function MarkdownPreview({ blob }: { blob: Blob }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    blob
      .slice(0, 1024 * 1024)
      .text()
      .then(async (text) => {
        const rendered = await marked.parse(text, { gfm: true, breaks: false });
        const clean = DOMPurify.sanitize(rendered, { USE_PROFILES: { html: true } });
        if (!cancelled) setHtml(clean);
      });
    return () => {
      cancelled = true;
    };
  }, [blob]);
  if (html === null) return <PreviewLoading label="Rendering markdown…" />;
  return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

function HtmlPreview({ blob, name }: { blob: Blob; name: string }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    blob
      .slice(0, 2 * 1024 * 1024)
      .text()
      .then((text) => {
        if (!cancelled) setHtml(text);
      });
    return () => {
      cancelled = true;
    };
  }, [blob]);
  if (html === null) return <PreviewLoading label="Loading page…" />;
  return (
    <div className="html-preview">
      <iframe title={name} sandbox="allow-scripts allow-forms allow-modals allow-popups" srcDoc={html} className="html-frame" />
    </div>
  );
}

function DocxPreview({ blob }: { blob: Blob }) {
  const [state, setState] = useState<{ html?: string; error?: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mod: any = await import("mammoth");
        const mammoth = mod.default ?? mod;
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const clean = DOMPurify.sanitize(result.value ?? "", { USE_PROFILES: { html: true } });
        if (!cancelled) setState({ html: clean });
      } catch (error: any) {
        if (!cancelled) setState({ error: error?.message ?? "Could not render this document." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [blob]);
  if (!state) return <PreviewLoading label="Rendering document…" />;
  if (state.error) {
    return (
      <div className="preview-fallback">
        <Icon name="info" size={22} />
        <div>Preview isn't available for this document. You can still share or download it.</div>
      </div>
    );
  }
  return <div className="prose docx-preview" dangerouslySetInnerHTML={{ __html: state.html ?? "" }} />;
}

function SheetPreview({ blob }: { blob: Blob }) {
  const [state, setState] = useState<{ sheets?: { name: string; rows: string[][] }[]; error?: string } | null>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const XLSX: any = await import("xlsx");
        const arrayBuffer = await blob.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: "array" });
        const sheets: { name: string; rows: string[][] }[] = [];
        for (const sheetName of workbook.SheetNames.slice(0, 8)) {
          const sheet = workbook.Sheets[sheetName];
          const raw: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false, defval: "", raw: false });
          const rows: string[][] = raw.slice(0, 150).map((row) => {
            const cells = Array.isArray(row) ? row.slice(0, 24).map((cell) => String(cell ?? "")) : [];
            return cells;
          });
          const maxCols = rows.reduce((max, row) => Math.max(max, row.length), 0);
          sheets.push({ name: sheetName, rows: rows.map((row) => Array.from({ length: maxCols }, (_, i) => row[i] ?? "")) });
        }
        if (!cancelled) setState({ sheets });
      } catch (error: any) {
        if (!cancelled) setState({ error: error?.message ?? "Could not render spreadsheet." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [blob]);

  if (!state) return <PreviewLoading label="Rendering spreadsheet…" />;
  if (state.error || !state.sheets || state.sheets.length === 0) {
    return (
      <div className="preview-fallback">
        <Icon name="info" size={22} />
        <div>Preview isn't available for this spreadsheet. You can still share or download it.</div>
      </div>
    );
  }
  const sheet = state.sheets[Math.min(active, state.sheets.length - 1)];
  return (
    <div className="sheet-preview">
      {state.sheets.length > 1 && (
        <div className="sheet-tabs">
          {state.sheets.map((s, index) => (
            <button
              key={s.name + index}
              type="button"
              className={`chip${index === active ? " chip-active" : ""}`}
              onClick={() => setActive(index)}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
      <div className="table-scroll">
        <table className="sheet-table">
          <tbody>
            {sheet.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) =>
                  r === 0 ? (
                    <th key={c}>{cell}</th>
                  ) : (
                    <td key={c}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sheet.rows.length >= 150 && <div className="preview-note">Showing the first 150 rows.</div>}
    </div>
  );
}

function PdfPreview({ blob }: { blob: Blob; name?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; pages?: number; error?: string }>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    let doc: any;
    (async () => {
      try {
        const pdfjs: any = await import("pdfjs-dist");
        const worker: any = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default ?? worker;
        const data = new Uint8Array(await blob.arrayBuffer());
        doc = await pdfjs.getDocument({ data }).promise;
        if (cancelled) return;
        const total = Math.min(doc.numPages, 80);
        setState({ status: "ready", pages: total });
        await new Promise((resolve) => setTimeout(resolve, 60));
        const container = containerRef.current;
        if (!container) return;
        const width = Math.min(Math.max(container.clientWidth || 340, 280), 900);
        for (let n = 1; n <= total; n++) {
          if (cancelled) return;
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
          const viewport = page.getViewport({ scale: (width / base.width) * dpr });
          const canvas = container.querySelector(`canvas[data-page="${n}"]`) as HTMLCanvasElement | null;
          if (!canvas) continue;
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
          canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          await page.render({ canvasContext: ctx, viewport }).promise;
        }
      } catch (error: any) {
        if (!cancelled) setState({ status: "error", error: error?.message ?? "Could not render PDF" });
      }
    })();
    return () => {
      cancelled = true;
      try {
        doc?.destroy?.();
      } catch {
        // ignore
      }
    };
  }, [blob]);

  if (state.status === "error") {
    return (
      <div className="preview-fallback">
        <Icon name="info" size={22} />
        <div>Could not render this PDF on the phone. You can still share or download it.</div>
      </div>
    );
  }
  if (state.status === "loading") return <PreviewLoading label="Rendering PDF…" />;
  return (
    <div className="pdf-pages" ref={containerRef}>
      {Array.from({ length: state.pages ?? 0 }, (_, index) => (
        <div className="pdf-page" key={index}>
          <canvas data-page={index + 1} />
        </div>
      ))}
    </div>
  );
}

function UnsupportedPreview({ kind, name, blob }: { kind: FileKind; name: string; blob: Blob }) {
  const meta = KIND_META[kind] ?? KIND_META.other;
  const archive = kind === "archive";
  return (
    <div className="unsupported">
      <FileTile kind={kind} size={76} />
      <div className="unsupported-name">{name}</div>
      <div className="unsupported-text">
        {archive
          ? "Archives can't be previewed on the phone. Share or download to open them with another app."
          : `${meta.label} preview isn't available here yet. Share or download to open it with another app.`}
        {blob.size > 0 ? ` · ${formatBytes(blob.size)}` : ""}
      </div>
    </div>
  );
}

function PreviewLoading({ label }: { label: string }) {
  return (
    <div className="preview-loading">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}
