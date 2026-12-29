import { Camera, CameraOff, ScanLine, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge, EmptyState, FieldError, PageHeader, PageShell, SectionCard } from "@/components/ui";
import { decodeQrPayload } from "@/services/resources";
import { dateShort, money } from "@/utils/format";
import type { Product } from "@/types";

type BarcodeDetectorLike = {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
};
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    setSupported(Boolean(ctor));
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanning(false);
  };

  const handlePayload = async (payload: string) => {
    try {
      const found = await decodeQrPayload(payload);
      if (found) {
        setProduct(found);
        setError(null);
        stopCamera();
      } else {
        setError("Scanned code is not a KrushiMitra product QR code. Use the manual product id field.");
      }
    } catch {
      setError("Could not load the scanned product. Try manual entry.");
    }
  };

  const startCamera = async () => {
    setError(null);
    const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!ctor) {
      setError("This browser does not support camera QR scanning. Use manual entry below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      const detector = new ctor({ formats: ["qr_code"] });
      const tick = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0 && codes[0].rawValue) {
            await handlePayload(codes[0].rawValue);
            return;
          }
        } catch {
          // keep polling; transient decode errors are expected
        }
        window.setTimeout(() => void tick(), 500);
      };
      void tick();
    } catch {
      setError("Camera permission denied or unavailable. Use manual entry below.");
      stopCamera();
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="QR Code Scanner"
        subtitle="Scan a KrushiMitra product label to open live product details"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Camera Scan">
          <div className="relative overflow-hidden rounded-2xl bg-slate-900">
            <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
            {!scanning ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300">
                <CameraOff className="h-8 w-8" />
                <p className="text-xs">Camera is off</p>
              </div>
            ) : (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-40 w-40 rounded-2xl border-4 border-brand-green/80 shadow-glow" />
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-green" onClick={() => void startCamera()} disabled={scanning}>
              <Camera className="h-4 w-4" /> Start camera
            </button>
            <button type="button" className="btn-outline" onClick={stopCamera} disabled={!scanning}>
              <CameraOff className="h-4 w-4" /> Stop
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            {supported
              ? "Point the camera at a product QR label - details load automatically."
              : "Camera QR detection is not available in this browser; use manual entry."}
          </p>
        </SectionCard>

        <SectionCard title="Manual Entry">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void handlePayload(manual);
            }}
          >
            <div>
              <label className="label">Product ID or scanned QR text</label>
              <div className="relative">
                <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input className="input pl-10" placeholder="KM|64f1... or product id" value={manual} onChange={(e) => setManual(e.target.value)} />
              </div>
            </div>
            <FieldError message={error ?? undefined} />
            <button type="submit" className="btn-primary">
              <Search className="h-4 w-4" /> Look up product
            </button>
          </form>
        </SectionCard>
      </div>

      {product ? (
        <SectionCard title="Scanned Product">
          <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="h-36 w-full rounded-xl object-cover" />
            ) : (
              <div className="flex h-36 items-center justify-center rounded-xl bg-brand-light text-3xl font-extrabold text-brand">
                {product.name.slice(0, 1)}
              </div>
            )}
            <div className="space-y-2 text-sm text-slate-600">
              <p className="text-lg font-extrabold text-brand">{product.name}</p>
              <p><Badge tone="green">{product.category}</Badge></p>
              <p><strong>Brand:</strong> {product.brand || "-"}</p>
              <p><strong>Selling price:</strong> {money(product.selling_price)}</p>
              <p><strong>Stock available:</strong> {product.quantity}</p>
              <p><strong>Batch:</strong> {product.batch_number || "-"} · <strong>Expiry:</strong> {dateShort(product.expiry_date)}</p>
              {product.description ? <p className="text-slate-500">{product.description}</p> : null}
            </div>
          </div>
        </SectionCard>
      ) : (
        <EmptyState title="No product loaded yet" hint="Scan a QR label or paste a product id to view details." />
      )}
    </PageShell>
  );
}
