"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Loader2, RotateCw, Trash2 } from "lucide-react";
import { DamageView } from "@/components/DamageDiagram";
import { DAMAGE_TYPES } from "@/lib/damage";
import { ANGLES, EXTRA_SHOTS } from "@/lib/defaults";
import { compressImage } from "@/lib/image";
import { cx, num } from "@/lib/format";
import type { Damage, Inspection, InspectionPhase } from "@/lib/types";
import { saveInspectionAction, uploadPhoto } from "../../../../../actions";

type Draft = Pick<Inspection, "photos" | "damages" | "fuel" | "km" | "washed" | "condition" | "notes">;

export function InspectionEditor({
  bookingId,
  phase,
  initial,
  previous,
  previousPhotos,
  departureKm,
  finalized,
}: {
  bookingId: string;
  phase: InspectionPhase;
  initial: Draft;
  previous: Damage[];
  previousPhotos: Inspection["photos"];
  departureKm: number;
  finalized: boolean;
}) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(initial);
  const [uploading, setUploading] = useState<string | null>(null);
  const [type, setType] = useState<Damage["type"]>("R");
  const [viewer, setViewer] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const drag = useRef<{ x: number; i: number } | null>(null);

  const photoFor = (k: string) => d.photos.find((p) => p.angle === k)?.photo_id;
  const ringDone = ANGLES.filter((a) => photoFor(a.key)).length;
  const ringPhotos = ANGLES.map((a) => ({ ...a, id: photoFor(a.key) })).filter((a) => a.id);
  const newDamages = phase === "checkin" ? d.damages : d.damages;

  async function onFile(angle: string, file: File | undefined) {
    if (!file) return;
    setUploading(angle);
    setError(null);
    try {
      const data = await compressImage(file);
      const id = await uploadPhoto(data);
      setD((x) => ({ ...x, photos: [...x.photos.filter((p) => p.angle !== angle), { angle, photo_id: id }] }));
    } catch {
      setError("Échec de l'envoi de la photo. Réessayez.");
    } finally {
      setUploading(null);
    }
  }

  function addDamage(view: Damage["view"], x: number, y: number) {
    setD((s) => ({ ...s, damages: [...s.damages, { id: Math.random().toString(36).slice(2, 9), view, x, y, type, note: "" }] }));
  }

  function save(finalize: boolean) {
    setError(null);
    if (finalize && phase === "checkout" && ringDone < 8) return setError("Les 8 photos à 360° sont obligatoires avant la remise des clés.");
    if (finalize && phase === "checkin" && !d.condition) return setError("Indiquez si le véhicule est rendu avec ou sans dommage.");
    if (finalize && phase === "checkin" && departureKm && d.km < departureKm) return setError("Le kilométrage retour est inférieur au départ.");
    start(async () => {
      await saveInspectionAction({ booking_id: bookingId, phase, ...d, finalize });
      router.push(`/admin/reservations/${bookingId}`);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 2xl:grid-cols-[1.25fr_1fr]">
      <div className="space-y-6">
        {/* 360 capture */}
        <section className="card">
          <header className="flex items-center justify-between border-b border-ink/8 px-5 py-3.5">
            <h2 className="eyebrow">Photos 360° · {ringDone}/8</h2>
            <div className="flex h-1.5 w-40 bg-ink/8">
              <div className="bg-sun transition-all" style={{ width: `${(ringDone / 8) * 100}%` }} />
            </div>
          </header>
          <div className="grid gap-6 p-5 lg:grid-cols-[1fr_300px]">
            {/* viewer */}
            <div
              className="relative aspect-[4/3] cursor-grab touch-none select-none overflow-hidden bg-ink active:cursor-grabbing"
              onPointerDown={(e) => {
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
                drag.current = { x: e.clientX, i: viewer };
              }}
              onPointerMove={(e) => {
                if (!drag.current || !ringPhotos.length) return;
                const step = Math.round((e.clientX - drag.current.x) / 60);
                setViewer((((drag.current.i - step) % ringPhotos.length) + ringPhotos.length) % ringPhotos.length);
              }}
              onPointerUp={() => (drag.current = null)}
            >
              {ringPhotos.length ? (
                <>
                  <img src={`/api/photos/${ringPhotos[viewer % ringPhotos.length].id}`} alt="" className="pointer-events-none h-full w-full object-cover" draggable={false} />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-ink/80 to-transparent px-4 pt-10 pb-3 text-paper">
                    <span className="eyebrow">{ringPhotos[viewer % ringPhotos.length].label}</span>
                    <span className="flex items-center gap-1.5 text-xs text-paper/70">
                      <RotateCw size={13} /> Glissez pour tourner
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-paper/40">
                  <RotateCw size={32} />
                  <p className="text-sm">La vue 360° apparaît dès les premières photos</p>
                </div>
              )}
            </div>

            {/* ring of slots */}
            <div className="relative mx-auto aspect-square w-full max-w-[300px]">
              <div className="absolute inset-[22%] flex items-center justify-center rounded-full border border-dashed border-ink/15">
                <svg viewBox="0 0 60 110" className="h-[70%] text-ink/70">
                  <rect x="4" y="4" width="52" height="102" rx="18" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M10 30 Q30 22 50 30 L46 44 Q30 40 14 44 Z" fill="currentColor" opacity=".15" />
                  <rect x="9" y="2" width="12" height="4" fill="#ffc914" />
                  <rect x="39" y="2" width="12" height="4" fill="#ffc914" />
                </svg>
              </div>
              {ANGLES.map((a, i) => {
                const t = (i / 8) * Math.PI * 2 - Math.PI / 2;
                const x = 50 + Math.cos(t) * 41;
                const y = 50 + Math.sin(t) * 41;
                const id = photoFor(a.key);
                return (
                  <label
                    key={a.key}
                    className={cx(
                      "absolute flex h-[23%] w-[23%] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center overflow-hidden ring-2 transition",
                      id ? "ring-sun" : "bg-paper-2 ring-ink/10 hover:ring-ink/40",
                    )}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    title={a.label}
                  >
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(a.key, e.target.files?.[0])} disabled={finalized && phase === "checkout"} />
                    {uploading === a.key ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : id ? (
                      <img src={`/api/photos/${id}`} alt={a.label} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex flex-col items-center text-[9px] leading-tight text-mute">
                        <Camera size={15} />
                        {i + 1}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-ink/8 p-5 md:grid-cols-4">
            {EXTRA_SHOTS.map((s) => {
              const id = photoFor(s.key);
              return (
                <label key={s.key} className="relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center overflow-hidden bg-paper-2 ring-1 ring-ink/10 hover:ring-ink/40">
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(s.key, e.target.files?.[0])} />
                  {uploading === s.key ? <Loader2 className="animate-spin" /> : id ? <img src={`/api/photos/${id}`} alt="" className="h-full w-full object-cover" /> : <Camera size={18} className="text-mute" />}
                  <span className="absolute bottom-0 left-0 bg-ink/80 px-1.5 text-[10px] text-paper">{s.label}</span>
                </label>
              );
            })}
            {phase === "checkin" &&
              previousPhotos
                .filter((p) => ANGLES.some((a) => a.key === p.angle))
                .slice(0, 2)
                .map((p) => (
                  <div key={p.angle} className="relative aspect-[4/3] overflow-hidden opacity-70">
                    <img src={`/api/photos/${p.photo_id}`} alt="" className="h-full w-full object-cover" />
                    <span className="absolute bottom-0 left-0 bg-ink/80 px-1.5 text-[10px] text-paper">Départ · {ANGLES.find((a) => a.key === p.angle)?.label}</span>
                  </div>
                ))}
          </div>
        </section>

        {/* damages */}
        <section className="card">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 px-5 py-3.5">
            <h2 className="eyebrow">{phase === "checkout" ? "Dommages existants" : "Nouveaux dommages"} · {newDamages.length}</h2>
            <div className="flex gap-1">
              {DAMAGE_TYPES.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setType(t.key)}
                  className={cx("flex items-center gap-2 px-3 py-1.5 text-xs font-semibold transition", type === t.key ? "bg-ink text-paper" : "ring-1 ring-ink/15 hover:ring-ink/40")}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
                  {t.key} · {t.fr}
                </button>
              ))}
            </div>
          </header>
          <div className="p-5">
            <p className="mb-4 text-xs text-mute">
              Choisissez le type puis cliquez sur le schéma à l&apos;endroit du dommage. Cliquez sur un repère pour le supprimer.
              {phase === "checkin" && " Les repères gris sont les dommages déjà relevés au départ."}
            </p>
            <div className="grid items-center gap-6 md:grid-cols-[1.6fr_1fr]">
              <DamageView view="top" damages={d.damages} previous={previous} onAdd={(x, y) => addDamage("top", x, y)} onRemove={(id) => setD((s) => ({ ...s, damages: s.damages.filter((z) => z.id !== id) }))} />
              <DamageView view="front" damages={d.damages} previous={previous} onAdd={(x, y) => addDamage("front", x, y)} onRemove={(id) => setD((s) => ({ ...s, damages: s.damages.filter((z) => z.id !== id) }))} />
              <DamageView view="side" damages={d.damages} previous={previous} className="md:col-span-2 md:mx-auto md:w-3/4" onAdd={(x, y) => addDamage("side", x, y)} onRemove={(id) => setD((s) => ({ ...s, damages: s.damages.filter((z) => z.id !== id) }))} />
            </div>
            {d.damages.length > 0 && (
              <ul className="mt-6 space-y-2">
                {d.damages.map((dm, i) => (
                  <li key={dm.id} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: DAMAGE_TYPES.find((t) => t.key === dm.type)?.color }}>
                      {dm.type}
                    </span>
                    <span className="w-6 text-xs text-mute">#{i + 1}</span>
                    <input
                      value={dm.note}
                      onChange={(e) => setD((s) => ({ ...s, damages: s.damages.map((z) => (z.id === dm.id ? { ...z, note: e.target.value } : z)) }))}
                      placeholder="Précision (ex. rayure 10 cm portière AVD)"
                      className="input h-9 flex-1 text-sm"
                    />
                    <button onClick={() => setD((s) => ({ ...s, damages: s.damages.filter((z) => z.id !== dm.id) }))} className="text-mute hover:text-bad">
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* readings & validation */}
      <aside className="space-y-6 2xl:sticky 2xl:top-6 2xl:self-start">
        <section className="card p-5">
          <h2 className="eyebrow">Relevés</h2>
          <div className="mt-5 space-y-5">
            <label className="field">
              <span>Kilométrage {phase === "checkin" && departureKm ? `(départ : ${num(departureKm)} km)` : ""}</span>
              <input type="number" className="input" value={d.km || ""} onChange={(e) => setD({ ...d, km: Number(e.target.value) })} />
            </label>
            {phase === "checkin" && departureKm > 0 && d.km > departureKm && <p className="-mt-3 text-xs text-mute">{num(d.km - departureKm)} km parcourus</p>}
            <div className="field">
              <span>Carburant · {d.fuel}%</span>
              <div className="mt-1 grid grid-cols-8 gap-1">
                {[12.5, 25, 37.5, 50, 62.5, 75, 87.5, 100].map((v) => (
                  <button key={v} onClick={() => setD({ ...d, fuel: Math.round(v) })} className={cx("h-8", d.fuel >= Math.round(v) ? "bg-sun" : "bg-ink/8 hover:bg-ink/15")} title={`${v}%`} />
                ))}
              </div>
              <div className="flex justify-between text-[10px] text-mute">
                <span>Réserve</span>
                <span>1/2</span>
                <span>Plein</span>
              </div>
            </div>
            {phase === "checkin" && (
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" checked={d.washed} onChange={(e) => setD({ ...d, washed: e.target.checked })} className="h-5 w-5 accent-[#0b0b0c]" />
                Véhicule rendu propre (lavage)
              </label>
            )}
            <label className="field">
              <span>Autres observations</span>
              <textarea className="input" value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} placeholder="Accessoires, odeurs, objets oubliés…" />
            </label>
          </div>
        </section>

        {phase === "checkin" && (
          <section className="card p-5">
            <h2 className="eyebrow">Constat de retour</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => setD({ ...d, condition: "ok" })} className={cx("p-4 text-left text-sm font-semibold transition", d.condition === "ok" ? "bg-ok text-white" : "ring-1 ring-ink/15 hover:ring-ok")}>
                Sans dommage
              </button>
              <button onClick={() => setD({ ...d, condition: "damaged" })} className={cx("p-4 text-left text-sm font-semibold transition", d.condition === "damaged" ? "bg-bad text-white" : "ring-1 ring-ink/15 hover:ring-bad")}>
                Avec dommages
              </button>
            </div>
            {d.damages.length > 0 && d.condition === "ok" && <p className="mt-3 text-xs text-bad">{d.damages.length} nouveau(x) dommage(s) marqué(s) : vérifiez le constat.</p>}
          </section>
        )}

        {error && <p className="bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}
        <div className="flex flex-col gap-2">
          <button onClick={() => save(!finalized)} disabled={pending || !!uploading} className="btn btn-sun">
            {pending ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
            {finalized ? "Enregistrer les modifications" : phase === "checkout" ? "Valider & remettre les clés" : "Valider le retour"}
          </button>
          {!finalized && (
            <button onClick={() => save(false)} disabled={pending || !!uploading} className="btn btn-ghost btn-sm">
              <span>Enregistrer le brouillon</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
