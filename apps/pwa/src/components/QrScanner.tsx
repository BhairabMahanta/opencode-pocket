import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

type Detector = { detect(source: CanvasImageSource): Promise<Array<{ rawValue?: string }>> };
type JsQrDecoder = typeof import("jsqr").default;

/**
 * Camera QR scanner for Pocket pairing links. Uses the native BarcodeDetector
 * when available and falls back to jsQR (works on Chrome Android and iOS Safari).
 */
export function QrScanner({ onResult }: { onResult: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resultRef = useRef(onResult);
  resultRef.current = onResult;
  const [status, setStatus] = useState<"starting" | "scanning" | "error">("starting");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let disposed = false;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let finished = false;

    const stop = () => {
      if (timer) window.clearTimeout(timer);
      timer = undefined;
      if (stream) {
        for (const track of stream.getTracks()) track.stop();
        stream = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
    };

    const finish = (text: string) => {
      if (finished) return;
      finished = true;
      stop();
      resultRef.current(text);
    };

    let jsQrFn: JsQrDecoder | null = null;
    const loadJsQr = async () => {
      if (jsQrFn) return jsQrFn;
      try {
        jsQrFn = (await import("jsqr")).default;
      } catch {
        jsQrFn = null;
      }
      return jsQrFn;
    };

    const detect = async (nativeDetector: Detector | null): Promise<string> => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return "";
      if (nativeDetector) {
        try {
          const codes = await nativeDetector.detect(video);
          const value = codes.find((code) => typeof code.rawValue === "string" && code.rawValue)?.rawValue;
          if (value) return value;
        } catch {
          // fall through to jsQR
        }
      }
      const decoder = await loadJsQr();
      if (!decoder) return "";
      const canvas = canvasRef.current;
      if (!canvas) return "";
      const maxWidth = 720;
      const scale = Math.min(1, maxWidth / video.videoWidth);
      const width = Math.max(1, Math.round(video.videoWidth * scale));
      const height = Math.max(1, Math.round(video.videoHeight * scale));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return "";
      context.drawImage(video, 0, 0, width, height);
      const image = context.getImageData(0, 0, width, height);
      const result = decoder(image.data, image.width, image.height, { inversionAttempts: "dontInvert" });
      return result?.data ?? "";
    };

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("error");
        setMessage("Camera scanning isn't supported in this browser — paste the pairing link below instead.");
        return;
      }
      let nativeDetector: Detector | null = null;
      try {
        const Ctor = (window as unknown as { BarcodeDetector?: new (options: { formats: string[] }) => Detector }).BarcodeDetector;
        if (Ctor) {
          nativeDetector = new Ctor({ formats: ["qr_code"] });
        }
      } catch {
        nativeDetector = null;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (disposed) {
          stop();
          return;
        }
        const video = videoRef.current;
        if (!video) {
          stop();
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (disposed) return;
        setStatus("scanning");

        const tick = async () => {
          if (disposed || finished) return;
          try {
            const value = await detect(nativeDetector);
            if (value) {
              finish(value);
              return;
            }
          } catch {
            // keep scanning
          }
          if (!disposed && !finished) timer = window.setTimeout(() => void tick(), 180);
        };
        void tick();
      } catch (error: any) {
        if (disposed) return;
        stop();
        setStatus("error");
        const denied = error?.name === "NotAllowedError" || error?.name === "SecurityError";
        const missing = error?.name === "NotFoundError" || error?.name === "OverconstrainedError";
        setMessage(
          denied
            ? "Camera permission was denied. Allow camera access for Pocket, or paste the pairing link below."
            : missing
              ? "No camera was found — paste the pairing link below instead."
              : "Couldn't start the camera. Paste the pairing link below instead.",
        );
      }
    };

    void start();
    return () => {
      disposed = true;
      stop();
    };
  }, []);

  return (
    <div className="qr-scanner">
      <div className={`qr-camera ${status}`}>
        <video ref={videoRef} playsInline muted autoPlay aria-label="Camera preview for QR scanning" />
        <canvas ref={canvasRef} hidden />
        {status === "scanning" && (
          <>
            <div className="qr-frame" aria-hidden="true" />
            <div className="qr-hint">Point at the pairing QR code</div>
          </>
        )}
        {status === "starting" && (
          <div className="qr-overlay">
            <span className="spinner spinner-light" />
            <span>Starting camera…</span>
          </div>
        )}
        {status === "error" && (
          <div className="qr-overlay qr-error">
            <Icon name="info" size={20} />
            <span>{message}</span>
          </div>
        )}
      </div>
    </div>
  );
}
