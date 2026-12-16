"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { compressImage } from "@/lib/image";
import { uploadPhoto } from "@/app/admin/actions";

/** Uploads immediately and stores the resulting photo id in a hidden input. */
export function PhotoField({ name, initial, fallback }: { name: string; initial: string | null; fallback?: React.ReactNode }) {
  const [id, setId] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <div className="relative aspect-[16/9] overflow-hidden bg-paper-2 ring-1 ring-ink/10">
      <input type="hidden" name={name} value={id ?? ""} />
      {id ? <img src={`/api/photos/${id}`} alt="" className="h-full w-full object-cover" /> : fallback}
      <label className="absolute right-3 bottom-3 flex cursor-pointer items-center gap-2 bg-ink px-3 py-2 text-xs font-semibold text-paper hover:bg-black">
        {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
        {id ? "Remplacer la photo" : "Ajouter une photo"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            try {
              setId(await uploadPhoto(await compressImage(f, 1800, 0.85)));
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {id && (
        <button type="button" onClick={() => setId(null)} className="absolute top-3 right-3 bg-white/90 p-1.5 hover:bg-white" title="Retirer">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
