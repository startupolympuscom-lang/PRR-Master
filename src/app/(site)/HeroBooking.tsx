"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { FORMULAS, LOCATIONS } from "@/lib/defaults";
import { cx } from "@/lib/format";
import type { Formula } from "@/lib/types";

function localInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:00`;
}

export function HeroBooking() {
  const router = useRouter();
  const [formula, setFormula] = useState<Formula>("lcd");
  const tomorrow = new Date(Date.now() + 86400000);
  tomorrow.setHours(10, 0, 0, 0);
  const [start, setStart] = useState(localInput(tomorrow));
  const [end, setEnd] = useState(localInput(new Date(tomorrow.getTime() + 3 * 86400000)));
  const [months, setMonths] = useState(12);
  const [place, setPlace] = useState(LOCATIONS[0]);

  useEffect(() => {
    // recompute defaults in the visitor's timezone (the server renders in UTC)
    const t = new Date(Date.now() + 86400000);
    t.setHours(10, 0, 0, 0);
    setStart(localInput(t));
    setEnd(localInput(new Date(t.getTime() + 3 * 86400000)));
  }, []);

  function go() {
    const q = new URLSearchParams({ formule: formula, depart: start, lieu: place });
    if (formula === "lld") q.set("mois", String(months));
    else q.set("retour", end);
    router.push(`/reserver?${q}`);
  }

  return (
    <div className="bg-ink-2/90 ring-1 ring-white/8 backdrop-blur-xl">
      <div className="grid grid-cols-3">
        {(Object.keys(FORMULAS) as Formula[]).map((f) => (
          <button
            key={f}
            onClick={() => setFormula(f)}
            className={cx(
              "relative px-4 py-4 text-left transition md:px-6 md:py-5",
              formula === f ? "bg-sun text-ink" : "text-paper/60 hover:bg-white/5 hover:text-paper",
            )}
          >
            <span className="eyebrow block opacity-70">{FORMULAS[f].code}</span>
            <span className="display-soft mt-1 block text-sm md:text-base">{FORMULAS[f].short}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-px bg-white/6 md:grid-cols-[1.2fr_1fr_1fr_auto]">
        <label className="field bg-ink-2 px-5 py-4">
          <span>Lieu de livraison</span>
          <select value={place} onChange={(e) => setPlace(e.target.value)} className="bg-transparent text-paper outline-none">
            {LOCATIONS.map((l) => (
              <option key={l} className="text-ink">{l}</option>
            ))}
          </select>
        </label>
        <label className="field bg-ink-2 px-5 py-4">
          <span>{formula === "lld" ? "Début du contrat" : "Départ"}</span>
          <input type="datetime-local" suppressHydrationWarning value={start} onChange={(e) => setStart(e.target.value)} className="bg-transparent text-paper outline-none [color-scheme:dark]" />
        </label>
        {formula === "lld" ? (
          <label className="field bg-ink-2 px-5 py-4">
            <span>Durée</span>
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="bg-transparent text-paper outline-none">
              {[3, 6, 12, 18, 24, 36].map((m) => (
                <option key={m} value={m} className="text-ink">{m} mois</option>
              ))}
            </select>
          </label>
        ) : (
          <label className="field bg-ink-2 px-5 py-4">
            <span>Retour</span>
            <input type="datetime-local" suppressHydrationWarning value={end} onChange={(e) => setEnd(e.target.value)} className="bg-transparent text-paper outline-none [color-scheme:dark]" />
          </label>
        )}
        <button onClick={go} className="btn btn-sun h-auto min-h-16 px-8">
          Voir les voitures <ArrowRight size={16} />
        </button>
      </div>
      <p className="px-5 py-3 text-xs text-paper/45 md:px-6">{FORMULAS[formula].line}</p>
    </div>
  );
}
