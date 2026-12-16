import Link from "next/link";
import { listClients } from "@/lib/repo";
import { cx, date, fullName, mad } from "@/lib/format";
import { PageHead, Table } from "@/app/admin/ui";

export default async function Clients({ searchParams }: { searchParams: Promise<{ type?: string; q?: string }> }) {
  const sp = await searchParams;
  const all = await listClients();
  const q = (sp.q ?? "").toLowerCase();
  const rows = all.filter(
    (c) =>
      (!sp.type || (sp.type === "lld" ? c.is_lld : !c.is_lld)) &&
      (!q || `${c.first_name} ${c.last_name} ${c.company} ${c.phone} ${c.id_number}`.toLowerCase().includes(q)),
  );
  return (
    <div className="space-y-6">
      <PageHead eyebrow={`${all.length} client(s) · ${all.filter((c) => c.is_lld).length} en LLD`} title="Clients" />
      <div className="flex flex-wrap items-center gap-2">
        {[
          ["", "Tous"],
          ["lld", "Clients LLD"],
          ["lcd", "Courte durée"],
        ].map(([k, l]) => (
          <Link key={k} href={`/admin/clients${k ? `?type=${k}` : ""}`} className={cx("tag ring-1 ring-ink/15", (sp.type ?? "") === k ? "bg-ink text-sun" : "hover:bg-ink/5")}>
            {l}
          </Link>
        ))}
        <form className="ml-auto">
          {sp.type && <input type="hidden" name="type" value={sp.type} />}
          <input name="q" defaultValue={sp.q} placeholder="Nom, société, téléphone, CIN…" className="input h-9 w-64 text-sm" />
        </form>
      </div>
      <Table head={["Client", "Contact", "CIN / passeport", "Type", "Contrats", "Impayé échu", "Depuis"]}>
        {rows.map((c) => (
          <tr key={c.id} className="hover:bg-paper/70">
            <td className="px-4 py-3">
              <Link href={`/admin/clients/${c.id}`} className="font-semibold hover:underline">{fullName(c)}</Link>
              {c.company && <p className="text-xs text-mute">{c.company}</p>}
            </td>
            <td className="px-4 py-3 text-xs">
              {c.phone}
              <p className="text-mute">{c.email}</p>
            </td>
            <td className="px-4 py-3 text-xs">{c.id_number || "—"}</td>
            <td className="px-4 py-3">
              {c.is_lld ? <span className="tag bg-ink text-sun">LLD{c.lld_active ? ` · ${c.lld_active} actif` : ""}</span> : <span className="tag bg-ink/6">LCD</span>}
            </td>
            <td className="px-4 py-3">{c.bookings}</td>
            <td className={cx("num px-4 py-3", Number(c.balance) > 0 && "font-semibold text-bad")}>{Number(c.balance) > 0 ? mad(c.balance) : "—"}</td>
            <td className="px-4 py-3 text-xs text-mute">{date(c.created_at)}</td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={7} className="px-4 py-10 text-center text-mute">Aucun client.</td>
          </tr>
        )}
      </Table>
    </div>
  );
}
