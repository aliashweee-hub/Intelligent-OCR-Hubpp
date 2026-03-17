import { useEffect, useRef, useState, useCallback } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { NotFoundException } from "@zxing/library";
import { X, Camera } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface BarcodeScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (barcode: string) => void;
  title?: string;
}

export default function BarcodeScanner({ isOpen, onClose, onDetected, title = "مسح الباركود" }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const [error, setError] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [lastScanned, setLastScanned] = useState("");
  const lastScanTime = useRef(0);

  const stopScanner = useCallback(() => {
    if (readerRef.current) {
      readerRef.current.reset();
      readerRef.current = null;
    }
    setScanning(false);
  }, []);

  const startScanner = useCallback(async () => {
    if (!videoRef.current || !isOpen) return;
    setError("");
    setScanning(true);

    try {
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;

      const devices = await BrowserMultiFormatReader.listVideoInputDevices();
      const backCamera = devices.find(d =>
        d.label.toLowerCase().includes("back") ||
        d.label.toLowerCase().includes("rear") ||
        d.label.toLowerCase().includes("environment")
      ) || devices[devices.length - 1];

      const deviceId = backCamera?.deviceId;

      await reader.decodeFromVideoDevice(
        deviceId || undefined,
        videoRef.current,
        (result, err) => {
          if (result) {
            const now = Date.now();
            const text = result.getText();
            if (text !== lastScanned || now - lastScanTime.current > 2000) {
              lastScanTime.current = now;
              setLastScanned(text);
              onDetected(text);
              // vibrate if supported
              if (navigator.vibrate) navigator.vibrate(100);
            }
          }
          if (err && !(err instanceof NotFoundException)) {
            // ignore not found errors - normal during scanning
          }
        }
      );
    } catch (e: any) {
      if (e.name === "NotAllowedError") {
        setError("لم يتم منح إذن الكاميرا. يرجى السماح بالوصول إلى الكاميرا.");
      } else if (e.name === "NotFoundError") {
        setError("لا توجد كاميرا متاحة على هذا الجهاز.");
      } else {
        setError("حدث خطأ في تشغيل الكاميرا. حاول مرة أخرى.");
      }
      setScanning(false);
    }
  }, [isOpen, onDetected, lastScanned]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(startScanner, 300);
      return () => clearTimeout(timer);
    } else {
      stopScanner();
      setLastScanned("");
    }
  }, [isOpen]);

  useEffect(() => {
    return () => stopScanner();
  }, [stopScanner]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-gray-900 rounded-3xl overflow-hidden w-full max-w-sm shadow-2xl border border-white/10"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/30">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <Camera className="w-4 h-4 text-primary" />
                </div>
                <span className="font-bold text-white">{title}</span>
              </div>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Camera View */}
            <div className="relative bg-black" style={{ aspectRatio: '4/3' }}>
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
                autoPlay
              />

              {/* Scanning overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative w-56 h-40">
                  {/* Corners */}
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-lg" />
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-lg" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-lg" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-lg" />

                  {/* Scan line */}
                  {scanning && !error && (
                    <motion.div
                      className="absolute left-2 right-2 h-0.5 bg-primary shadow-[0_0_8px_rgba(59,130,246,0.8)]"
                      animate={{ top: ["10%", "85%", "10%"] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    />
                  )}
                </div>
              </div>

              {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 p-6 text-center">
                  <Camera className="w-12 h-12 text-white/30 mb-3" />
                  <p className="text-white/80 text-sm leading-relaxed">{error}</p>
                  <button
                    onClick={startScanner}
                    className="mt-4 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-black/30 text-center">
              {lastScanned ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <p className="text-emerald-400 text-sm font-bold">تم مسح: {lastScanned}</p>
                </div>
              ) : (
                <p className="text-white/50 text-sm">وجّه الكاميرا نحو الباركود للمسح التلقائي</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
