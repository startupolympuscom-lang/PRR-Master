"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";
import { compressImage } from "@/lib/image";
import { addClientLogoAction, deleteClientLogoAction } from "@/app/admin/actions";

export function LogoManager({ logos, files }: { logos: { id: string; name: string; photo_id: string }[]; files: string[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, start] = useTransition();
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
        {files.map((f) => (
          <div key={f} className="relative flex h-24 items-center justify-center bg-paper p-3 ring-1 ring-ink/8" title="Fichier du dossier public/clients">
            <img src={`/clients/${encodeURIComponent(f)}`} alt={f} className="max-h-full max-w-full object-contain" />
            <span className="absolute bottom-1 left-1 text-[9px] text-mute">dossier</span>
          </div>
        ))}
        {logos.map((l) => (
          <div key={l.id} className="group relative flex h-24 items-center justify-center bg-paper p-3 ring-1 ring-ink/8">
            <img src={`/api/photos/${l.photo_id}`} alt={l.name} className="max-h-full max-w-full object-contain" />
            <button
              onClick={() => start(async () => { await deleteClientLogoAction(l.id); router.refresh(); })}
              className="absolute top-1 right-1 hidden bg-white p-1 group-hover:block"
              title="Supprimer"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du client" className="input h-10 w-56" />
        <label className="btn btn-ink btn-sm h-10 cursor-pointer">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Ajouter un logo
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              start(async () => {
                const data = await compressImage(f, 600, 0.92, "image/png");
                await addClientLogoAction(name || f.name.replace(/\.[^.]+$/, ""), data);
                setName("");
                router.refresh();
              });
            }}
          />
        </label>
      </div>
    </div>
  );
}
