/* eslint-disable @next/next/no-img-element */
import { date, num } from "@/lib/format";
import { amountInWords } from "@/lib/words";
import type { CompanySettings, Invoice } from "@/lib/types";

export function InvoiceDocument({ s, inv }: { s: CompanySettings; inv: Invoice & { ht: number; vat: number; ttc: number } }) {
  const legal = [
    s.legal_name,
    s.capital && `Capital ${s.capital}`,
    s.rc && `RC ${s.rc}`,
    s.if_number && `IF ${s.if_number}`,
    s.patente && `Patente ${s.patente}`,
    s.cnss && `CNSS ${s.cnss}`,
    s.ice && `ICE ${s.ice}`,
  ].filter(Boolean);
  return (
    <article className="doc print-page relative mx-auto flex min-h-[297mm] w-[210mm] flex-col overflow-hidden bg-white text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,.35)]">
      <div className="h-2 bg-ink" />
      <div className="h-[3px] w-40 bg-[#ffc914]" />
      <div className="flex-1 px-[16mm] pt-[12mm]">
        <header className="flex items-start justify-between">
          <img src="/brand/logo-horizontal-dark.png" alt={s.name} className="h-[17mm] w-auto" />
          <div className="text-right">
            <p className="display text-[34px] leading-none">Facture</p>
            <p className="mt-2 text-[13px] font-semibold tracking-wide">N° {inv.number}</p>
          </div>
        </header>

        <div className="mt-[12mm] grid grid-cols-2 gap-[10mm] text-[11px] leading-relaxed">
          <div>
            <p className="eyebrow text-[9px] text-mute">Émetteur</p>
            <p className="mt-2 text-[13px] font-bold">{s.legal_name}</p>
            <p>{s.address}</p>
            <p>{s.city}, Maroc</p>
            <p>Tél. {s.phone}{s.phone2 ? ` · ${s.phone2}` : ""}</p>
            {s.email && <p>{s.email}</p>}
            {s.ice && <p className="mt-1">ICE : {s.ice}</p>}
          </div>
          <div className="bg-[#f6f4ef] p-5">
            <p className="eyebrow text-[9px] text-mute">Facturé à</p>
            <p className="mt-2 text-[13px] font-bold">{inv.client_name || "—"}</p>
            {inv.client_address && <p className="whitespace-pre-line">{inv.client_address}</p>}
            {inv.client_ice && <p className="mt-1">ICE : {inv.client_ice}</p>}
          </div>
        </div>

        <div className="mt-[8mm] grid grid-cols-4 border-y border-ink/15 text-[10.5px]">
          {[
            ["Date d'émission", date(inv.issue_date)],
            ["Échéance", date(inv.due_date)],
            ["Taux TVA", `${num(inv.vat_rate)} %`],
            ["Statut", inv.status === "paid" ? `Payée le ${date(inv.paid_at)}` : "À régler"],
          ].map(([k, v], i) => (
            <div key={k} className={`px-3 py-3 ${i ? "border-l border-ink/10" : ""}`}>
              <p className="text-[9px] tracking-wider text-mute uppercase">{k}</p>
              <p className="mt-1 font-semibold">{v}</p>
            </div>
          ))}
        </div>
        {inv.period_label && <p className="mt-4 text-[11px] text-ink/70">Objet : {inv.period_label}</p>}

        <table className="mt-[6mm] w-full text-[11px]">
          <thead>
            <tr className="bg-ink text-left text-[9.5px] tracking-[0.14em] text-white uppercase">
              <th className="px-3 py-2.5 font-semibold">Désignation</th>
              <th className="w-14 px-3 py-2.5 text-right font-semibold">Qté</th>
              <th className="w-28 px-3 py-2.5 text-right font-semibold">P.U. HT</th>
              <th className="w-32 px-3 py-2.5 text-right font-semibold">Total HT</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l, i) => {
              const [title, ...rest] = l.label.split("\n");
              return (
                <tr key={i} className="border-b border-ink/10 align-top">
                  <td className="px-3 py-3">
                    <p className="font-semibold">{title}</p>
                    {rest.length > 0 && <p className="mt-0.5 text-[10px] text-ink/60">{rest.join(" · ")}</p>}
                  </td>
                  <td className="num px-3 py-3 text-right">{num(l.qty, Number.isInteger(Number(l.qty)) ? 0 : 2)}</td>
                  <td className="num px-3 py-3 text-right">{num(l.unit_price, 2)}</td>
                  <td className="num px-3 py-3 text-right font-semibold">{num(Number(l.qty) * Number(l.unit_price), 2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-[6mm] flex justify-end">
          <dl className="w-[78mm] text-[11px]">
            <div className="flex justify-between py-1.5"><dt className="text-ink/60">Total HT</dt><dd className="num">{num(inv.ht, 2)} MAD</dd></div>
            <div className="flex justify-between border-b border-ink/15 py-1.5"><dt className="text-ink/60">TVA {num(inv.vat_rate)} %</dt><dd className="num">{num(inv.vat, 2)} MAD</dd></div>
            <div className="flex items-end justify-between pt-3">
              <dt className="text-[10px] font-bold tracking-[0.16em] uppercase">Total TTC</dt>
              <dd className="display num text-[24px] leading-none">{num(inv.ttc, 2)} <span className="text-[11px]">MAD</span></dd>
            </div>
            <div className="mt-2 h-[3px] bg-[#ffc914]" />
          </dl>
        </div>

        <p className="mt-[8mm] text-[10.5px] text-ink/75">
          Arrêtée la présente facture à la somme de : <b className="text-ink">{amountInWords(Math.round(inv.ttc * 100) / 100)}</b> TTC.
        </p>

        <div className="mt-[8mm] grid grid-cols-2 gap-[10mm] text-[10.5px]">
          <div>
            <p className="eyebrow text-[9px] text-mute">Règlement</p>
            {s.rib || s.iban ? (
              <div className="mt-2 space-y-0.5">
                {s.bank_name && <p>Banque : <b>{s.bank_name}</b></p>}
                {s.rib && <p>RIB : <b className="num">{s.rib}</b></p>}
                {s.iban && <p>IBAN : <b className="num">{s.iban}</b></p>}
              </div>
            ) : (
              <p className="mt-2 text-ink/60">Espèces, carte ou virement à l&apos;agence.</p>
            )}
            {inv.notes && <p className="mt-3 text-ink/70">{inv.notes}</p>}
          </div>
          <div className="flex items-start justify-end">
            {inv.status === "paid" && (
              <div className="-rotate-6 border-[3px] border-ok px-5 py-2 text-center text-ok">
                <p className="display text-[22px] leading-none">Payée</p>
                <p className="mt-1 text-[9px] font-semibold">{date(inv.paid_at)}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="mt-[10mm] px-[16mm] pb-[10mm]">
        {s.invoice_footer && <p className="mb-3 text-[9.5px] text-ink/55">{s.invoice_footer}</p>}
        <div className="flex items-center gap-3 border-t border-ink/15 pt-3">
          <img src="/brand/mark-dark.png" alt="" className="h-5 w-auto" />
          <p className="text-[8.5px] leading-relaxed text-ink/55">
            {legal.join(" · ")}
            <br />
            {s.address}, {s.city} · {s.phone} · {s.email} {s.website && `· ${s.website}`}
          </p>
        </div>
      </footer>
    </article>
  );
}
