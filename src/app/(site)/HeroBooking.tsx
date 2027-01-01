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

  const field = "flex flex-col gap-1 border-ink/15 px-4 py-3";
  const control = "bg-transparent text-[15px] outline-none";
  return (
    <div className="bg-white ring-1 ring-ink/15">
      <div role="tablist" className="grid grid-cols-3 border-b border-ink/15">
        {(Object.keys(FORMULAS) as Formula[]).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={formula === f}
            onClick={() => setFormula(f)}
            className={cx(
              "-mb-px border-b-2 px-3 py-3.5 text-left text-[15px] transition md:px-4",
              formula === f ? "border-ink font-semibold text-ink" : "border-transparent text-ink/55 hover:text-ink",
            )}
          >
            {FORMULAS[f].short}
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-2 md:divide-x md:divide-ink/15">
        <label className={cx(field, "border-b md:col-span-2")}>
          <span className="label text-ink/50">Remise des clés</span>
          <select value={place} onChange={(e) => setPlace(e.target.value)} className={control}>
            {LOCATIONS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className={cx(field, "border-b md:border-b-0")}>
          <span className="label text-ink/50">{formula === "lld" ? "Début du contrat" : "Départ"}</span>
          <input type="datetime-local" suppressHydrationWarning value={start} onChange={(e) => setStart(e.target.value)} className={control} />
        </label>
        {formula === "lld" ? (
          <label className={field}>
            <span className="label text-ink/50">Durée</span>
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className={control}>
              {[3, 6, 12, 18, 24, 36].map((m) => (
                <option key={m} value={m}>
                  {m} mois
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className={field}>
            <span className="label text-ink/50">Retour</span>
            <input type="datetime-local" suppressHydrationWarning value={end} onChange={(e) => setEnd(e.target.value)} className={control} />
          </label>
        )}
      </div>
      <div className="flex flex-col gap-3 border-t border-ink/15 p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="px-1 text-sm text-ink/55">{FORMULAS[formula].line}</p>
        <button onClick={go} className="btn btn-sun shrink-0 ring-1 ring-ink">
          Voir les voitures disponibles <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
