import Link from "next/link";
import { AlertTriangle, ArrowRight, Plus } from "lucide-react";
import { dashboardStats, listBookings } from "@/lib/repo";
import { FORMULAS } from "@/lib/defaults";
import { date, fullName, mad, num } from "@/lib/format";
import { Kpi, PageHead, Panel, PayBadge, StatusBadge } from "../ui";

export default async function Dashboard() {
  const st = await dashboardStats();
  const now = new Date();
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString();
  const [requests, departures, returns] = await Promise.all([
    listBookings(`WHERE b.status = 'pending'`),
    listBookings(`WHERE b.status = 'confirmed' AND b.start_at <= $1`, [in7]),
    listBookings(`WHERE b.status = 'active' AND b.formula <> 'lld' AND b.end_at <= $1`, [in7]),
  ]);
  return (
    <div className="space-y-8">
      <PageHead eyebrow={now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} title="Tableau de bord">
        <Link href="/admin/reservations/nouvelle" className="btn btn-ink btn-sm">
          <Plus size={14} /> Contrat au comptoir
        </Link>
      </PageHead>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Kpi tone="sun" label="Nouvelles demandes" value={st.pending} sub={`${st.signed_pending} contrat(s) déjà signé(s)`} />
        <Kpi tone="dark" label="Encaissé ce mois" value={mad(st.month_revenue)} sub={`${mad(st.total_revenue)} depuis le début`} />
        <Kpi label="En location" value={st.active} sub={`${st.confirmed} confirmée(s) à livrer · ${st.lld} LLD en cours`} />
        <Kpi label="Impayés échus" value={mad(st.overdue_total)} sub={`${st.overdue.length} facture(s)`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Demandes à traiter" action={<Link href="/admin/reservations?statut=pending" className="text-xs font-semibold hover:underline">Tout voir</Link>}>
          {requests.length === 0 ? (
            <p className="text-sm text-mute">Aucune nouvelle demande.</p>
          ) : (
            <ul className="-my-2 divide-y divide-ink/6">
              {requests.slice(0, 6).map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/reservations/${b.id}`} className="flex items-center gap-4 py-3 hover:bg-paper/60">
                    <span className="tag bg-ink text-sun">{FORMULAS[b.formula].code}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{fullName(b)}</p>
                      <p className="truncate text-xs text-mute">
                        {b.car_brand} {b.car_model} · {date(b.start_at, true)}
                      </p>
                    </div>
                    <span className="text-xs">{b.signed_at ? "✍︎ signé" : "non signé"}</span>
                    <span className="num text-sm font-semibold">{num(b.total)}</span>
                    <ArrowRight size={14} className="text-mute" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="7 prochains jours">
          <div className="space-y-5">
            <div>
              <p className="eyebrow text-mute">Livraisons</p>
              {departures.length === 0 && <p className="mt-2 text-sm text-mute">Rien de prévu.</p>}
              {departures.map((b) => (
                <Link key={b.id} href={`/admin/reservations/${b.id}`} className="mt-2 flex items-center justify-between gap-3 text-sm hover:underline">
                  <span>
                    <b>{date(b.start_at, true)}</b> · {b.car_brand} {b.car_model} → {fullName(b)}
                  </span>
                  {!b.has_checkout && <span className="tag bg-sun">360° à faire</span>}
                </Link>
              ))}
            </div>
            <div>
              <p className="eyebrow text-mute">Retours</p>
              {returns.length === 0 && <p className="mt-2 text-sm text-mute">Rien de prévu.</p>}
              {returns.map((b) => (
                <Link key={b.id} href={`/admin/reservations/${b.id}`} className="mt-2 flex items-center justify-between gap-3 text-sm hover:underline">
                  <span>
                    <b>{date(b.end_at, true)}</b> · {b.car_brand} {b.car_model} ← {fullName(b)}
                  </span>
                  <PayBadge total={Number(b.total)} paid={Number(b.paid)} method={b.payment_method} />
                </Link>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="Factures échues non payées" action={<Link href="/admin/factures?statut=unpaid" className="text-xs font-semibold hover:underline">Factures</Link>}>
          {st.overdue.length === 0 ? (
            <p className="text-sm text-mute">Tout est à jour.</p>
          ) : (
            <ul className="-my-2 divide-y divide-ink/6 text-sm">
              {st.overdue.slice(0, 8).map((i) => (
                <li key={i.id}>
                  <Link href={`/admin/factures/${i.id}`} className="flex items-center justify-between gap-4 py-2.5 hover:underline">
                    <span className="font-semibold">{i.number}</span>
                    <span className="flex-1 truncate text-ink/60">{i.client_name}</span>
                    <span className="text-xs text-bad">échue le {date(i.due_date)}</span>
                    <span className="num font-semibold">{mad(i.ttc, { decimals: true })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Assurances à renouveler (45 j)">
          {st.insurance.length === 0 ? (
            <p className="text-sm text-mute">Aucune échéance proche.</p>
          ) : (
            <ul className="-my-2 divide-y divide-ink/6 text-sm">
              {st.insurance.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/parc/${c.id}`} className="flex items-center justify-between gap-4 py-2.5 hover:underline">
                    <span className="flex items-center gap-2 font-semibold">
                      <AlertTriangle size={14} className="text-[#d97706]" /> {c.brand} {c.model}
                    </span>
                    <span className="text-ink/60">{c.insurance_company}</span>
                    <span>{date(c.insurance_due)}</span>
                    <span className="num font-semibold">{mad(c.insurance_cost)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <p className="text-xs text-mute">Statuts : <StatusBadge status="pending" /> → <StatusBadge status="confirmed" /> → <StatusBadge status="active" /> → <StatusBadge status="returned" /></p>
    </div>
  );
}
