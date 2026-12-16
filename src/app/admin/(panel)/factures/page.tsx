import Link from "next/link";
import { listInvoices } from "@/lib/repo";
import { cx, date, mad, num } from "@/lib/format";
import { setInvoicePaidAction } from "@/app/admin/actions";
import { Kpi, PageHead, Table } from "@/app/admin/ui";
import { InvoiceTabs } from "./Tabs";

const KIND: Record<string, string> = { rental: "Location", lld: "LLD mensuelle", manual: "Manuelle" };

export default async function Invoices({ searchParams }: { searchParams: Promise<{ statut?: string; type?: string; q?: string; avenir?: string }> }) {
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const all = await listInvoices();
  // Future LLD instalments are generated upfront; hide them unless asked so the list reflects what is actually billable.
  const rows = all.filter(
    (i) =>
      (sp.avenir || i.issue_date <= today) &&
      (!sp.statut || (sp.statut === "overdue" ? i.status === "unpaid" && i.due_date <= today : i.status === sp.statut)) &&
      (!sp.type || i.kind === sp.type) &&
      (!sp.q || `${i.number} ${i.client_name} ${i.booking_ref ?? ""}`.toLowerCase().includes(sp.q.toLowerCase())),
  );
  const issued = all.filter((i) => i.issue_date <= today);
  const sum = (xs: typeof all) => xs.reduce((s, i) => s + i.ttc, 0);
  const link = (p: Record<string, string>) => `/admin/factures?${new URLSearchParams({ ...(sp as Record<string, string>), ...p })}`;
  return (
    <div className="space-y-6">
      <PageHead eyebrow={`${issued.length} facture(s) émise(s)`} title="Factures" />
      <InvoiceTabs active="list" />
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Facturé (émis)" value={mad(sum(issued))} />
        <Kpi label="Encaissé" value={mad(sum(issued.filter((i) => i.status === "paid")))} />
        <Kpi tone="sun" label="Impayés échus" value={mad(sum(issued.filter((i) => i.status === "unpaid" && i.due_date <= today)))} />
        <Kpi tone="dark" label="LLD à venir" value={mad(sum(all.filter((i) => i.issue_date > today)))} sub="échéances déjà programmées" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[
          ["", "Toutes"],
          ["unpaid", "Non payées"],
          ["overdue", "Échues"],
          ["paid", "Payées"],
        ].map(([k, l]) => (
          <Link key={k} href={link({ statut: k })} className={cx("tag ring-1 ring-ink/15", (sp.statut ?? "") === k ? "bg-ink text-sun" : "hover:bg-ink/5")}>
            {l}
          </Link>
        ))}
        <span className="mx-2 h-5 w-px bg-ink/15" />
        {[
          ["", "Tous types"],
          ["rental", "Location"],
          ["lld", "LLD"],
          ["manual", "Manuelles"],
        ].map(([k, l]) => (
          <Link key={k} href={link({ type: k })} className={cx("tag ring-1 ring-ink/15", (sp.type ?? "") === k ? "bg-ink text-sun" : "hover:bg-ink/5")}>
            {l}
          </Link>
        ))}
        <Link href={link({ avenir: sp.avenir ? "" : "1" })} className={cx("tag ring-1 ring-ink/15", sp.avenir ? "bg-ink text-sun" : "hover:bg-ink/5")}>
          + échéances futures
        </Link>
        <form className="ml-auto">
          <input name="q" defaultValue={sp.q} placeholder="N°, client, contrat…" className="input h-9 w-56 text-sm" />
        </form>
      </div>
      <Table head={["N°", "Client", "Type", "Émise", "Échéance", "TTC", "Statut", ""]}>
        {rows.map((i) => {
          const overdue = i.status === "unpaid" && i.due_date <= today;
          return (
            <tr key={i.id} className="hover:bg-paper/70">
              <td className="px-4 py-3 font-semibold"><Link href={`/admin/factures/${i.id}`} className="hover:underline">{i.number}</Link></td>
              <td className="px-4 py-3">
                {i.client_name}
                {i.booking_ref && <p className="text-xs text-mute">{i.booking_ref}</p>}
              </td>
              <td className="px-4 py-3 text-xs">{KIND[i.kind]}</td>
              <td className="px-4 py-3 text-xs">{date(i.issue_date)}</td>
              <td className={cx("px-4 py-3 text-xs", overdue && "font-semibold text-bad")}>{date(i.due_date)}</td>
              <td className="num px-4 py-3 font-semibold">{num(i.ttc, 2)}</td>
              <td className="px-4 py-3">
                <form action={setInvoicePaidAction.bind(null, i.id, i.status !== "paid", "")}>
                  <button className={cx("tag", i.status === "paid" ? "bg-ok/15 text-ok" : overdue ? "bg-bad/10 text-bad" : "bg-ink/6")} title="Basculer payée / non payée">
                    {i.status === "paid" ? "Payée" : overdue ? "Échue" : i.issue_date > today ? "Programmée" : "À payer"}
                  </button>
                </form>
              </td>
              <td className="px-4 py-3 text-right"><Link href={`/admin/factures/${i.id}`} className="text-xs font-semibold hover:underline">Voir</Link></td>
            </tr>
          );
        })}
        {rows.length === 0 && (
          <tr><td colSpan={8} className="px-4 py-10 text-center text-mute">Aucune facture.</td></tr>
        )}
      </Table>
    </div>
  );
}
