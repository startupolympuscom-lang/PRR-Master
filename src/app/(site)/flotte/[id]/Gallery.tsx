"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { CarArt } from "@/components/CarArt";
import { cx } from "@/lib/format";

export function Gallery({ photos, body, alt }: { photos: string[]; body: string; alt: string }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const n = photos.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  if (!n) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center bg-bone ring-1 ring-ink/8">
        <CarArt body={body} title={alt} className="w-4/5 max-w-[560px]" />
      </div>
    );
  }

  return (
    <div>
      <div className="group relative aspect-[16/10] overflow-hidden bg-ink">
        <img src={`/api/photos/${photos[i]}`} alt={alt} className="h-full w-full object-cover" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="absolute top-4 right-4 flex items-center gap-2 bg-ink/80 px-3 py-2 text-xs font-semibold text-paper backdrop-blur hover:bg-ink"
        >
          <Expand size={14} /> Plein écran
        </button>
        {n > 1 && (
          <>
            <Arrow dir={-1} onClick={() => go(-1)} className="left-4" />
            <Arrow dir={1} onClick={() => go(1)} className="right-4" />
            <span className="num absolute bottom-4 left-4 bg-ink/80 px-2.5 py-1 text-xs text-paper">
              {i + 1} / {n}
            </span>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="mt-2 grid grid-cols-5 gap-2 md:grid-cols-6">
          {photos.map((p, k) => (
            <button
              key={p}
              type="button"
              onClick={() => setI(k)}
              className={cx("aspect-[4/3] overflow-hidden ring-2 transition", k === i ? "ring-sun" : "ring-transparent opacity-60 hover:opacity-100")}
              aria-label={`Photo ${k + 1}`}
            >
              <img src={`/api/photos/${p}`} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/95" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <img
            src={`/api/photos/${photos[i]}`}
            alt={alt}
            className="max-h-[88vh] max-w-[94vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button type="button" onClick={() => setOpen(false)} className="absolute top-5 right-5 p-2 text-paper hover:text-sun" aria-label="Fermer">
            <X size={26} />
          </button>
          {n > 1 && (
            <>
              <Arrow dir={-1} onClick={(e) => (e.stopPropagation(), go(-1))} className="left-5" />
              <Arrow dir={1} onClick={(e) => (e.stopPropagation(), go(1))} className="right-5" />
              <span className="num absolute bottom-6 text-sm text-paper/60">
                {i + 1} / {n}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Arrow({ dir, onClick, className }: { dir: 1 | -1; onClick: (e: React.MouseEvent) => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir < 0 ? "Photo précédente" : "Photo suivante"}
      className={cx("absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-paper/90 text-ink transition hover:bg-sun", className)}
    >
      {dir < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
    </button>
  );
}
