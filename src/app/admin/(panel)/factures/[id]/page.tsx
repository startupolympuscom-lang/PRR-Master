import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Trash2, Undo2 } from "lucide-react";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/PrintButton";
import { ScaledDoc } from "@/components/ScaledDoc";
import { getInvoice, getSettings } from "@/lib/repo";
import { deleteInvoiceAction, setInvoicePaidAction } from "@/app/admin/actions";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [inv, s] = await Promise.all([getInvoice(id), getSettings()]);
  if (!inv) notFound();
  return (
    <div className="print-reset space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/factures" className="inline-flex items-center gap-2 text-sm text-mute hover:text-ink">
          <ArrowLeft size={14} /> Factures
        </Link>
        <div className="flex flex-wrap gap-2">
          {inv.booking_id && (
            <Link href={`/admin/reservations/${inv.booking_id}`} className="btn btn-ghost btn-sm"><span>Réservation</span></Link>
          )}
          <form action={setInvoicePaidAction.bind(null, inv.id, inv.status !== "paid", "")}>
            {inv.status === "paid" ? (
              <button className="btn btn-ghost btn-sm"><Undo2 size={14} /> <span>Marquer non payée</span></button>
            ) : (
              <button className="btn btn-ink btn-sm"><Check size={14} /> Marquer payée</button>
            )}
          </form>
          <PrintButton label="Imprimer / PDF" />
        </div>
      </div>
      <div className="print-reset bg-paper-2 p-3 md:p-8">
        <div className="print-reset mx-auto max-w-[794px]">
          <ScaledDoc>
            <InvoiceDocument s={s} inv={inv} />
          </ScaledDoc>
        </div>
      </div>
      {!s.ice && (
        <p className="no-print text-sm text-mute">
          Astuce : complétez l&apos;ICE, le RC, l&apos;IF et le RIB dans <Link href="/admin/factures/parametres" className="font-semibold text-ink underline">Paramètres société</Link> pour des factures conformes.
        </p>
      )}
      <form action={deleteInvoiceAction.bind(null, inv.id)} className="no-print">
        <button className="flex items-center gap-2 text-sm text-bad hover:underline"><Trash2 size={14} /> Supprimer la facture</button>
      </form>
    </div>
  );
}
