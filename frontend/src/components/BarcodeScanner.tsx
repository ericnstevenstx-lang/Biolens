"use client";
import { useEffect, useRef, useState } from "react";

// Camera barcode scanner. Decoding happens on the device: the browser's own
// BarcodeDetector where it exists (Chrome on Android), zxing everywhere else
// (iPhone Safari, Firefox). No image is uploaded.

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;
const RETAIL_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];

// Retail barcodes are 8, 12, 13 or 14 digits. Anything else is a misread.
const isRetailCode = (s: string) => /^\d{8}$|^\d{12,14}$/.test(s);

export default function BarcodeScanner({ onDetect, onClose }: { onDetect: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"starting" | "scanning" | "denied" | "unavailable">("starting");

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let zxingStop: (() => void) | null = null;
    let raf = 0;
    const done = (code: string) => { if (stopped) return; stopped = true; navigator.vibrate?.(60); onDetect(code); };

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) { setStatus("unavailable"); return; }
      const video = videoRef.current!;
      const Native = (window as unknown as { BarcodeDetector?: DetectorCtor & { getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
      let nativeOk = false;
      if (Native) {
        try { const f = (await Native.getSupportedFormats?.()) || []; nativeOk = RETAIL_FORMATS.some(x => f.includes(x)); } catch { nativeOk = false; }
      }
      try {
        if (nativeOk && Native) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
          if (stopped) return;
          video.srcObject = stream;
          await video.play();
          setStatus("scanning");
          const detector = new Native({ formats: RETAIL_FORMATS });
          const tick = async () => {
            if (stopped) return;
            try {
              if (video.readyState >= 2) {
                const hits = await detector.detect(video);
                const code = hits.map(h => h.rawValue).find(isRetailCode);
                if (code) return done(code);
              }
            } catch { /* keep trying */ }
            raf = requestAnimationFrame(tick);
          };
          tick();
        } else {
          const { BrowserMultiFormatReader } = await import("@zxing/browser");
          const { DecodeHintType, BarcodeFormat } = await import("@zxing/library");
          const hints = new Map();
          hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]);
          const reader = new BrowserMultiFormatReader(hints);
          const controls = await reader.decodeFromConstraints(
            { video: { facingMode: { ideal: "environment" } }, audio: false }, video,
            (result) => { const code = result?.getText(); if (code && isRetailCode(code)) { controls.stop(); done(code); } },
          );
          zxingStop = () => controls.stop();
          if (stopped) { controls.stop(); return; }
          setStatus("scanning");
        }
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
      }
    }
    start();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      zxingStop?.();
      stream?.getTracks().forEach(t => t.stop());
    };
  }, [onDetect]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#0F1B2D] text-white" role="dialog" aria-modal="true" aria-label="Scan a barcode">
      <div className="flex items-center justify-between px-4 py-3">
        <p className="font-semibold">Scan a barcode</p>
        <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-[#5EEAD4] hover:bg-white/10">Close</button>
      </div>
      <div className="relative flex-1 overflow-hidden bg-black">
        <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
        {status === "scanning" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-36 w-72 max-w-[80%] rounded-2xl border-4 border-[#22D3EE]" />
          </div>
        )}
        {status !== "scanning" && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <div className="max-w-xs space-y-3">
              {status === "starting" && <p>Starting the camera…</p>}
              {status === "denied" && <>
                <p className="text-lg font-semibold">Camera access is off</p>
                <p className="text-sm text-[#CFD8E3]">Allow the camera for this site in your browser settings, or type the numbers printed under the barcode.</p>
              </>}
              {status === "unavailable" && <>
                <p className="text-lg font-semibold">No camera available</p>
                <p className="text-sm text-[#CFD8E3]">Type the numbers printed under the barcode instead.</p>
              </>}
              {status !== "starting" && <button onClick={onClose} className="rounded-lg bg-[#06B6D4] px-5 py-2.5 font-semibold text-[#062A33]">Type the numbers</button>}
            </div>
          </div>
        )}
      </div>
      <p className="px-4 py-3 text-center text-sm text-[#CFD8E3]">Hold the barcode inside the frame. The image stays on your device.</p>
    </div>
  );
}
