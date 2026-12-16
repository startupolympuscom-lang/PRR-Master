import Link from "next/link";
import { CarCard } from "@/components/CarCard";
import { FORMULAS } from "@/lib/defaults";
import { cx } from "@/lib/format";
import { getSettings, listCars } from "@/lib/repo";
import type { Formula } from "@/lib/types";

export const metadata = { title: "La flotte" };

export default async function Fleet({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const formula = (["lcd", "lld", "chauffeur"].includes(sp.formule ?? "") ? sp.formule : "lcd") as Formula;
  const cat = sp.categorie ?? "";
  const boite = sp.boite ?? "";
  const [all, s] = await Promise.all([listCars({ publicOnly: true }), getSettings()]);
  const eligible = all.filter((c) => (formula === "lcd" ? c.allow_lcd : formula === "lld" ? c.allow_lld && c.price_month > 0 : c.allow_chauffeur));
  const cats = [...new Set(eligible.map((c) => c.category))];
  const cars = eligible.filter((c) => (!cat || c.category === cat) && (!boite || c.transmission === boite));
  const href = (p: Record<string, string>) => `/flotte?${new URLSearchParams({ formule: formula, categorie: cat, boite, ...p })}`;

  return (
    <>
      <section className="bg-ink pt-36 pb-16 text-paper">
        <div className="mx-auto max-w-[1360px] px-6 md:px-10">
          <p className="eyebrow text-sun">La flotte</p>
          <h1 className="display mt-6 text-5xl md:text-8xl">
            {cars.length} voitures<span className="text-sun">.</span>
          </h1>
          <div className="mt-12 flex flex-wrap gap-2">
            {(Object.keys(FORMULAS) as Formula[]).map((f) => (
              <Link
                key={f}
                href={`/flotte?formule=${f}`}
                className={cx("btn btn-sm", formula === f ? "btn-sun" : "text-paper/70 ring-1 ring-white/15 hover:text-paper")}
              >
                {FORMULAS[f].title}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <div className="sticky top-20 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-2 px-6 py-4 md:px-10">
          <span className="eyebrow mr-2 text-mute">Catégorie</span>
          {["", ...cats].map((c) => (
            <Link key={c || "all"} href={href({ categorie: c })} className={cx("tag ring-1 ring-ink/15", cat === c ? "bg-ink text-sun" : "hover:bg-ink/5")}>
              {c || "Toutes"}
            </Link>
          ))}
          <span className="eyebrow mr-2 ml-6 text-mute">Boîte</span>
          {["", "Manuelle", "Automatique"].map((b) => (
            <Link key={b || "all"} href={href({ boite: b })} className={cx("tag ring-1 ring-ink/15", boite === b ? "bg-ink text-sun" : "hover:bg-ink/5")}>
              {b || "Toutes"}
            </Link>
          ))}
        </div>
      </div>
      <section className="mx-auto max-w-[1360px] px-6 py-16 md:px-10">
        {cars.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cars.map((c) => (
              <CarCard key={c.id} car={c} formula={formula} chauffeurFee={s.chauffeur_day_fee} />
            ))}
          </div>
        ) : (
          <p className="py-20 text-center text-mute">Aucun véhicule ne correspond à ces critères.</p>
        )}
      </section>
    </>
  );
}
