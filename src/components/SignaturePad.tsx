"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";

/** Pointer-based signature pad (mouse, finger, stylus). Emits a trimmed PNG data URL. */
export function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = ref.current!;
    const resize = () => {
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = r.width * dpr;
      c.height = r.height * dpr;
      const ctx = c.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0b1d5c";
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  function pos(e: React.PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function export_() {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const { width, height } = c;
    const data = ctx.getImageData(0, 0, width, height).data;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    for (let y = 0; y < height; y += 2)
      for (let x = 0; x < width; x += 2)
        if (data[(y * width + x) * 4 + 3] > 0) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
    if (maxX <= minX) return onChange(null);
    const pad = 12;
    const w = Math.min(width, maxX - minX + pad * 2);
    const h = Math.min(height, maxY - minY + pad * 2);
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d")!.drawImage(c, Math.max(0, minX - pad), Math.max(0, minY - pad), w, h, 0, 0, w, h);
    onChange(out.toDataURL("image/png"));
  }

  return (
    <div className="relative">
      <canvas
        ref={ref}
        className="h-48 w-full touch-none bg-white ring-1 ring-ink/15"
        onPointerDown={(e) => {
          (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
          drawing.current = true;
          last.current = pos(e);
        }}
        onPointerMove={(e) => {
          if (!drawing.current || !last.current) return;
          const p = pos(e);
          const ctx = ref.current!.getContext("2d")!;
          const speed = Math.hypot(p.x - last.current.x, p.y - last.current.y);
          ctx.lineWidth = Math.max(1.4, 3.2 - speed * 0.06) * (e.pressure && e.pointerType === "pen" ? e.pressure * 1.6 : 1);
          ctx.beginPath();
          ctx.moveTo(last.current.x, last.current.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          last.current = p;
          if (empty) setEmpty(false);
        }}
        onPointerUp={() => {
          drawing.current = false;
          last.current = null;
          export_();
        }}
      />
      <div className="pointer-events-none absolute inset-x-8 bottom-10 border-b border-dashed border-ink/20" />
      {empty && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-ink/30">Signez ici avec la souris ou le doigt</p>}
      <button
        type="button"
        className="absolute top-3 right-3 flex items-center gap-1.5 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink/70 hover:text-ink"
        onClick={() => {
          const c = ref.current!;
          c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
          setEmpty(true);
          onChange(null);
        }}
      >
        <Eraser size={13} /> Effacer
      </button>
    </div>
  );
}
