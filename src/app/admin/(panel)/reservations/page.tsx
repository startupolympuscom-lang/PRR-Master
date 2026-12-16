import Link from "next/link";
import { Plus } from "lucide-react";
import { listBookings } from "@/lib/repo";
import { FORMULAS, STATUS_LABELS } from "@/lib/defaults";
import { cx, date, fullName, num } from "@/lib/format";
import { PageHead, PayBadge, StatusBadge, Table } from "../../ui";

export default async function Reservations({ searchParams }: { searchParams: Promise<{ statut?: string; formule?: string; q?: string }> }) {
  const sp = await searchParams;
  const where: string[] = [];
  const params: unknown[] = [];
  if (sp.statut) {
    params.push(sp.statut);
    where.push(`b.status = $${params.length}`);
  }
  if (sp.formule) {
    params.push(sp.formule);
    where.push(`b.formula = $${params.length}`);
  }
  if (sp.q) {
    params.push(`%${sp.q.toLowerCase()}%`);
    where.push(`(lower(b.ref) LIKE $${params.length} OR lower(cl.last_name) LIKE $${params.length} OR lower(cl.first_name) LIKE $${params.length} OR lower(c.plate) LIKE $${params.length})`);
  }
  const rows = await listBookings(where.length ? `WHERE ${where.join(" AND ")}` : "", params);
  const link = (p: Record<string, string>) => `/admin/reservations?${new URLSearchParams({ ...(sp as Record<string, string>), ...p })}`;
  return (
    <div className="space-y-6">
      <PageHead eyebrow={`${rows.length} dossier(s)`} title="Réservations">
        <Link href="/admin/reservations/nouvelle" className="btn btn-ink btn-sm">
          <Plus size={14} /> Nouveau contrat
        </Link>
      </PageHead>
      <div className="flex flex-wrap items-center gap-2">
        {["", "pending", "confirmed", "active", "returned", "cancelled"].map((s) => (
          <Link key={s} href={link({ statut: s })} className={cx("tag ring-1 ring-ink/15", (sp.statut ?? "") === s ? "bg-ink text-sun" : "hover:bg-ink/5")}>
            {s ? STATUS_LABELS[s] : "Tous"}
          </Link>
        ))}
        <span className="mx-2 h-5 w-px bg-ink/15" />
        {["", "lcd", "lld", "chauffeur"].map((f) => (
          <Link key={f} href={link({ formule: f })} className={cx("tag ring-1 ring-ink/15", (sp.formule ?? "") === f ? "bg-ink text-sun" : "hover:bg-ink/5")}>
            {f ? FORMULAS[f as keyof typeof FORMULAS].code : "Toutes formules"}
          </Link>
        ))}
        <form className="ml-auto">
          <input name="q" defaultValue={sp.q} placeholder="Réf., nom, immatriculation…" className="input h-9 w-64 text-sm" />
        </form>
      </div>
      <Table head={["Réf.", "Client", "Véhicule", "Formule", "Période", "Contrat", "Paiement", "Total", "Statut"]}>
        {rows.map((b) => (
          <tr key={b.id} className="hover:bg-paper/70">
            <td className="px-4 py-3 font-semibold">
              <Link href={`/admin/reservations/${b.id}`} className="hover:underline">{b.ref}</Link>
            </td>
            <td className="px-4 py-3">
              <Link href={`/admin/clients/${b.client_id}`} className="hover:underline">{fullName(b)}</Link>
              <p className="text-xs text-mute">{b.phone}</p>
            </td>
            <td className="px-4 py-3">
              {b.car_brand} {b.car_model}
              <p className="text-xs text-mute">{b.car_plate}</p>
            </td>
            <td className="px-4 py-3"><span className="tag bg-ink/6">{FORMULAS[b.formula].code}</span></td>
            <td className="px-4 py-3 text-xs">
              {date(b.start_at)} → {date(b.end_at)}
              {b.formula === "lld" && <p className="text-mute">{b.months} mois</p>}
            </td>
            <td className="px-4 py-3 text-xs">{b.signed_at ? <span className="text-ok">✓ Signé</span> : <span className="text-mute">Non signé</span>}</td>
            <td className="px-4 py-3"><PayBadge total={Number(b.total)} paid={Number(b.paid)} method={b.payment_method} /></td>
            <td className="num px-4 py-3 font-semibold">{num(b.total)}</td>
            <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={9} className="px-4 py-10 text-center text-mute">Aucune réservation.</td>
          </tr>
        )}
      </Table>
    </div>
  );
}
