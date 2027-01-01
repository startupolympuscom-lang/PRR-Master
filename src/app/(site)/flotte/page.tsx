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
      <section className="border-b border-ink/12">
        <div className="mx-auto max-w-[1280px] px-6 pt-10 pb-8 md:px-10 md:pt-14">
          <p className="label text-ink/55">
            {eligible.length} voitures · {FORMULAS[formula].title.toLowerCase()}
          </p>
          <h1 className="display mt-4 flex flex-wrap items-baseline gap-x-5 text-[2.6rem] md:text-[3.6rem]">
            Nos voitures
            <span dir="rtl" className="text-[1.6rem] font-medium text-ink/40 md:text-[2rem]">
              سياراتنا
            </span>
          </h1>
          <div role="tablist" className="mt-8 flex gap-6 overflow-x-auto border-b border-ink/15">
            {(Object.keys(FORMULAS) as Formula[]).map((f) => (
              <Link
                key={f}
                href={`/flotte?formule=${f}`}
                className={cx(
                  "-mb-px shrink-0 border-b-2 pb-3 text-[15px]",
                  formula === f ? "border-ink font-semibold" : "border-transparent text-ink/55 hover:text-ink",
                )}
              >
                {FORMULAS[f].title}
              </Link>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <Filter label="Catégorie" options={["", ...cats]} current={cat} href={(v) => href({ categorie: v })} />
            <Filter label="Boîte" options={["", "Manuelle", "Automatique"]} current={boite} href={(v) => href({ boite: v })} />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1280px] px-6 py-12 md:px-10">
        {cars.length ? (
          <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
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

function Filter({ label, options, current, href }: { label: string; options: string[]; current: string; href: (v: string) => string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="label mr-1 text-ink/50">{label}</span>
      {options.map((o) => (
        <Link
          key={o || "all"}
          href={href(o)}
          className={cx("px-2.5 py-1 ring-1", current === o ? "bg-ink text-paper ring-ink" : "ring-ink/20 hover:bg-ink/5")}
        >
          {o || "Toutes"}
        </Link>
      ))}
    </div>
  );
}
