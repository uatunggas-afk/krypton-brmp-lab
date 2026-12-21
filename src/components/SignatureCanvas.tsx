import React, { useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool } from 'lucide-react';

interface SignatureCanvasProps {
  onApply: (dataUrl: string) => void;
  initialDataUrl?: string;
  label?: string;
  height?: number;
}

export const SignatureCanvas: React.FC<SignatureCanvasProps> = ({
  onApply,
  initialDataUrl,
  label = 'Tanda Tangan Digital (Gunakan Mouse / Layar Sentuh)',
  height = 140,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasStroke, setHasStroke] = useState(Boolean(initialDataUrl));
  const [applied, setApplied] = useState(Boolean(initialDataUrl));
  const drawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(280, rect.width || 460);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#0f172a';
  }, [height]);

  const getPoint = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) {
      const t = e.touches[0] || e.changedTouches[0];
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const start = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const p = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const move = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = getPoint(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    setHasStroke(true);
    setApplied(false);
  };

  const end = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    setApplied(false);
    onApply('');
  };

  const handleApply = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    // Ekspor pada ukuran standar ringkas (maks lebar 420px) agar tajam namun ringan di Google Sheets
    const maxExportWidth = 420;
    let dataUrl: string;
    if (canvas.width > maxExportWidth) {
      const ratio = maxExportWidth / canvas.width;
      const tmp = document.createElement('canvas');
      tmp.width = Math.round(canvas.width * ratio);
      tmp.height = Math.round(canvas.height * ratio);
      const tctx = tmp.getContext('2d');
      if (tctx) {
        tctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
        dataUrl = tmp.toDataURL('image/png');
      } else {
        dataUrl = canvas.toDataURL('image/png');
      }
    } else {
      dataUrl = canvas.toDataURL('image/png');
    }
    setApplied(true);
    onApply(dataUrl);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <PenTool className="h-3.5 w-3.5 text-teal-700" />
          {label}
        </span>
        {applied && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <Check className="h-3 w-3" /> TTD Tersimpan
          </span>
        )}
      </div>

      <div className="relative overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/60">
        <canvas
          ref={canvasRef}
          style={{ height: `${height}px`, width: '100%' }}
          className="block cursor-crosshair touch-none"
          onMouseDown={start}
          onMouseMove={move}
          onMouseUp={end}
          onMouseLeave={end}
          onTouchStart={start}
          onTouchMove={move}
          onTouchEnd={end}
        />
        {!hasStroke && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
            Coretkan tanda tangan Anda di area ini...
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <Eraser className="h-3.5 w-3.5 text-rose-600" />
          Hapus / Ulangi
        </button>
        <button
          type="button"
          disabled={!hasStroke}
          onClick={handleApply}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-800 disabled:opacity-45 cursor-pointer"
        >
          <Check className="h-3.5 w-3.5" />
          Terapkan Tanda Tangan
        </button>
      </div>
    </div>
  );
};
