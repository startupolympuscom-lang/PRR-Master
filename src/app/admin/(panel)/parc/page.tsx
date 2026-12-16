import Link from "next/link";
import { Plus } from "lucide-react";
import { CarVisual } from "@/components/CarArt";
import { carRevenue, listCars } from "@/lib/repo";
import { carFinance } from "@/lib/finance";
import { cx, date, mad, num } from "@/lib/format";
import { Kpi, PageHead, Progress, Table } from "@/app/admin/ui";

export default async function Fleet({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const sp = await searchParams;
  const [all, revenue] = await Promise.all([listCars(), carRevenue()]);
  const cars = all.filter((c) => c.status !== "retired" && (!sp.type || c.ownership === sp.type));
  const own = all.filter((c) => c.ownership === "own" && c.status !== "retired");
  const fin = own.map((c) => carFinance(c, revenue.get(c.id)));
  const sum = (f: (x: ReturnType<typeof carFinance>) => number) => fin.reduce((s, x) => s + f(x), 0);
  const monthlyInstallments = own.reduce((s, c) => s + (c.installments_paid < c.installments_total ? c.installment_amount : 0), 0);

  return (
    <div className="space-y-6">
      <PageHead eyebrow={`${cars.length} véhicule(s)`} title="Parc">
        <Link href="/admin/parc/nouveau" className="btn btn-ink btn-sm">
          <Plus size={14} /> Ajouter un véhicule
        </Link>
      </PageHead>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Kpi tone="dark" label="Véhicules en propre" value={own.length} sub={`${all.filter((c) => c.ownership === "partner" && c.status !== "retired").length} en partenariat`} />
        <Kpi label="Investissement total" value={mad(sum((x) => x.totalCost))} sub="acquisition + assurances" />
        <Kpi label="Déjà amorti" value={mad(sum((x) => Math.min(x.revenue, x.totalCost)))} sub={`${Math.round((sum((x) => Math.min(x.revenue, x.totalCost)) / Math.max(1, sum((x) => x.totalCost))) * 100)}% du parc`} />
        <Kpi tone="sun" label="Mensualités en cours" value={mad(monthlyInstallments)} sub={`Reste dû : ${mad(sum((x) => x.debtLeft))}`} />
      </div>

      <div className="flex gap-2">
        {[
          ["", "Tous"],
          ["own", "En propre"],
          ["partner", "Partenaires"],
        ].map(([k, l]) => (
          <Link key={k} href={`/admin/parc${k ? `?type=${k}` : ""}`} className={cx("tag ring-1 ring-ink/15", (sp.type ?? "") === k ? "bg-ink text-sun" : "hover:bg-ink/5")}>
            {l}
          </Link>
        ))}
        <p className="ml-auto self-center text-xs text-mute">La propriété n&apos;est jamais visible sur le site public.</p>
      </div>

      <Table head={["Véhicule", "Propriété", "Jour / Sem. / Mois", "Crédit", "Assurance", "Amortissement", "Statut"]}>
        {cars.map((c) => {
          const f = c.ownership === "own" ? carFinance(c, revenue.get(c.id)) : null;
          return (
            <tr key={c.id} className="hover:bg-paper/70">
              <td className="px-4 py-3">
                <Link href={`/admin/parc/${c.id}`} className="flex items-center gap-3 hover:underline">
                  <span className="block h-10 w-16 shrink-0 overflow-hidden bg-paper">
                    <CarVisual photoId={c.photo_id} body={c.body} alt="" className="!px-0.5" />
                  </span>
                  <span>
                    <b>{c.brand} {c.model}</b>
                    <span className="block text-xs text-mute">{c.plate} · {c.year} · {num(c.mileage)} km</span>
                  </span>
                </Link>
              </td>
              <td className="px-4 py-3">
                {c.ownership === "own" ? <span className="tag bg-ink text-sun">Propre</span> : <span className="tag bg-ink/6">{c.partner_name || "Partenaire"}</span>}
                {!c.is_public && <span className="tag ml-1 bg-bad/10 text-bad">Masqué</span>}
              </td>
              <td className="num px-4 py-3 text-xs">
                {num(c.price_day)} / {num(c.price_week)} / {c.price_month ? num(c.price_month) : "—"}
              </td>
              <td className="px-4 py-3 text-xs">
                {f && c.installments_total ? (
                  <>
                    <b>{c.installments_paid}</b>/{c.installments_total} payées
                    <span className="block text-mute">reste {f.installmentsLeft} · {mad(f.debtLeft)}</span>
                  </>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3 text-xs">
                {f && c.insurance_due ? (
                  <span className={cx(f.insuranceDaysLeft !== null && f.insuranceDaysLeft < 30 && "font-semibold text-bad")}>
                    {date(c.insurance_due)}
                    <span className="block text-mute">{mad(c.insurance_cost)}</span>
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="w-56 px-4 py-3 text-xs">
                {f ? (
                  <>
                    <div className="flex justify-between">
                      <span>{Math.round(f.progress * 100)}%</span>
                      <span className="text-mute">{f.remaining > 0 ? `point mort ${f.breakEvenDate ? f.breakEvenDate.toLocaleDateString("fr-FR", { month: "short", year: "numeric" }) : "—"}` : "rentabilisé ✓"}</span>
                    </div>
                    <div className="mt-1.5"><Progress value={f.progress} tone={f.progress >= 1 ? "ok" : "sun"} /></div>
                  </>
                ) : (
                  <span className="text-mute">—</span>
                )}
              </td>
              <td className="px-4 py-3 text-xs">{c.status === "maintenance" ? <span className="tag bg-[#d97706]/15 text-[#b45309]">Entretien</span> : <span className="tag bg-ok/10 text-ok">Actif</span>}</td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}
