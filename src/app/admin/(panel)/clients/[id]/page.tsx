import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { getClient, listBookings, listInvoices } from "@/lib/repo";
import { FORMULAS } from "@/lib/defaults";
import type { Client } from "@/lib/types";
import { date, fullName, mad, num } from "@/lib/format";
import { saveClientAction } from "@/app/admin/actions";
import { Kpi, Panel, PayBadge, StatusBadge } from "@/app/admin/ui";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getClient(id);
  if (!c) notFound();
  const [bookings, invoices] = await Promise.all([listBookings(`WHERE b.client_id = $1`, [id]), listInvoices(`WHERE i.client_id = $1`, [id])]);
  const today = new Date().toISOString().slice(0, 10);
  const billed = invoices.reduce((s, i) => s + i.ttc, 0);
  const paid = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.ttc, 0);
  const overdue = invoices.filter((i) => i.status === "unpaid" && i.due_date <= today).reduce((s, i) => s + i.ttc, 0);
  const F = ({ k, l, type = "text" }: { k: keyof Client; l: string; type?: string }) => (
    <label className="field">
      <span>{l}</span>
      <input name={k} type={type} defaultValue={String(c[k] ?? "")} className="input h-10" />
    </label>
  );
  return (
    <div className="space-y-6">
      <Link href="/admin/clients" className="inline-flex items-center gap-2 text-sm text-mute hover:text-ink">
        <ArrowLeft size={14} /> Clients
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <p className="eyebrow text-mute">{c.is_lld ? "Client LLD" : "Client"} · depuis le {date(c.created_at)}</p>
          <h1 className="display mt-2 text-3xl md:text-4xl">{fullName(c)}</h1>
          {c.company && <p className="mt-1 text-ink/60">{c.company}</p>}
        </div>
        <Link href={`/admin/reservations/nouvelle?client=${c.id}`} className="btn btn-ink btn-sm">
          <Plus size={14} /> Nouveau contrat
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Contrats" value={bookings.length} />
        <Kpi label="Facturé" value={mad(billed)} />
        <Kpi label="Payé" value={mad(paid)} />
        <Kpi tone={overdue > 0 ? "sun" : "light"} label="Impayé échu" value={mad(overdue)} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel title="Fiche">
          <form action={saveClientAction.bind(null, c.id)} className="grid gap-4 md:grid-cols-2">
            <F k="last_name" l="Nom" />
            <F k="first_name" l="Prénom" />
            <F k="phone" l="Téléphone" />
            <F k="email" l="E-mail" />
            <F k="company" l="Société" />
            <F k="birth_date" l="Naissance" type="date" />
            <div className="md:col-span-2"><F k="address" l="Adresse" /></div>
            <F k="id_number" l="CIN / passeport" />
            <F k="id_issued" l="Délivré le" type="date" />
            <F k="license_number" l="Permis" />
            <F k="license_issued" l="Délivré le" type="date" />
            <label className="flex items-center gap-3 text-sm md:col-span-2">
              <input type="checkbox" name="is_lld" defaultChecked={c.is_lld} className="h-5 w-5 accent-[#0b0b0c]" /> Client longue durée (LLD)
            </label>
            <label className="field md:col-span-2">
              <span>Notes</span>
              <textarea name="notes" defaultValue={c.notes} className="input" />
            </label>
            <div><button className="btn btn-ink btn-sm">Enregistrer</button></div>
          </form>
        </Panel>
        <div className="space-y-6">
          <Panel title="Contrats">
            {bookings.length === 0 ? (
              <p className="text-sm text-mute">Aucun contrat.</p>
            ) : (
              <ul className="-my-2 divide-y divide-ink/6 text-sm">
                {bookings.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/reservations/${b.id}`} className="flex flex-wrap items-center gap-3 py-2.5 hover:underline">
                      <span className="font-semibold">{b.ref}</span>
                      <span className="tag bg-ink/6">{FORMULAS[b.formula].code}</span>
                      <span className="flex-1">{b.car_brand} {b.car_model}</span>
                      <span className="text-xs text-mute">{date(b.start_at)} → {date(b.end_at)}</span>
                      <PayBadge total={Number(b.total)} paid={Number(b.paid)} method={b.payment_method} />
                      <StatusBadge status={b.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Factures">
            {invoices.length === 0 ? (
              <p className="text-sm text-mute">Aucune facture.</p>
            ) : (
              <ul className="-my-2 max-h-[420px] divide-y divide-ink/6 overflow-y-auto text-sm">
                {invoices.map((i) => (
                  <li key={i.id}>
                    <Link href={`/admin/factures/${i.id}`} className="flex items-center gap-3 py-2 hover:underline">
                      <span className="w-32 font-semibold">{i.number}</span>
                      <span className="flex-1 text-xs text-mute">échéance {date(i.due_date)}</span>
                      <span className="num">{num(i.ttc, 2)}</span>
                      <span className={`tag ${i.status === "paid" ? "bg-ok/15 text-ok" : i.due_date <= today ? "bg-bad/10 text-bad" : "bg-ink/6"}`}>
                        {i.status === "paid" ? "Payée" : i.due_date <= today ? "Échue" : "À venir"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
