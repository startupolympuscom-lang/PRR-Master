"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, X } from "lucide-react";
import { compressImage } from "@/lib/image";
import { uploadPhoto } from "@/app/admin/actions";

/** Several photos at once; order is kept in a hidden JSON input. */
export function GalleryField({ name, initial }: { name: string; initial: string[] }) {
  const [ids, setIds] = useState<string[]>(initial);
  const [busy, setBusy] = useState(0);
  const move = (i: number, d: number) =>
    setIds((xs) => {
      const j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const next = [...xs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(ids)} />
      <div className="grid grid-cols-3 gap-2">
        {ids.map((id, i) => (
          <div key={id} className="group relative aspect-[4/3] overflow-hidden bg-paper-2 ring-1 ring-ink/10">
            <img src={`/api/photos/${id}`} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/70 opacity-0 transition group-hover:opacity-100">
              <button type="button" onClick={() => move(i, -1)} className="p-1.5 text-paper hover:text-sun" title="Avancer">
                <ChevronLeft size={14} />
              </button>
              <button type="button" onClick={() => move(i, 1)} className="p-1.5 text-paper hover:text-sun" title="Reculer">
                <ChevronRight size={14} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIds((xs) => xs.filter((x) => x !== id))}
              className="absolute top-1.5 right-1.5 bg-white/90 p-1 hover:bg-white"
              title="Retirer"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 bg-paper-2 text-xs font-semibold text-ink/60 border border-dashed border-ink/25 hover:text-ink">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
          {busy ? `Envoi (${busy})…` : "Ajouter des photos"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              setBusy(files.length);
              for (const f of files) {
                try {
                  const id = await uploadPhoto(await compressImage(f, 1800, 0.85));
                  setIds((xs) => [...xs, id]);
                } finally {
                  setBusy((n) => n - 1);
                }
              }
            }}
          />
        </label>
      </div>
    </div>
  );
}
