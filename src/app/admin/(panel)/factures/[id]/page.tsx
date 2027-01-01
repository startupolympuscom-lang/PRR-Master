import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Mail, Trash2, Undo2 } from "lucide-react";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/PrintButton";
import { ScaledDoc } from "@/components/ScaledDoc";
import { getClient, getInvoice, getSettings, invoiceToken } from "@/lib/repo";
import { siteUrl } from "@/lib/mail";
import { waLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { mad } from "@/lib/format";
import { deleteInvoiceAction, emailInvoiceAction, setInvoicePaidAction } from "@/app/admin/actions";
import { EmailLogPanel } from "@/app/admin/EmailLogPanel";
import { emailLogFor, mailConfigured } from "@/lib/mail";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [inv, s, emails] = await Promise.all([getInvoice(id), getSettings(), emailLogFor({ invoiceId: id })]);
  if (!inv) notFound();
  const [token, base, client] = await Promise.all([invoiceToken(inv), siteUrl(), inv.client_id ? getClient(inv.client_id) : null]);
  const link = `${base}/facture/${inv.number}?t=${token}`;
  const wa = client?.phone
    ? waLink(client.phone, `Bonjour ${client.first_name}, voici votre facture ${inv.number} (${mad(inv.ttc, { decimals: true })}) : ${link}`)
    : null;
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
          {inv.client_id && (
            <form action={emailInvoiceAction.bind(null, inv.id)}>
              <button className="btn btn-ghost btn-sm"><Mail size={14} /> <span>Envoyer au client</span></button>
            </form>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="btn btn-sm bg-[#25D366] text-ink hover:bg-[#1fbe5a]">
              <WhatsAppIcon size={14} /> WhatsApp
            </a>
          )}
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
      <div className="no-print max-w-xl space-y-2">
        <p className="eyebrow text-mute">Lien client (lecture seule)</p>
        <input readOnly value={link} className="input h-10 w-full font-mono text-xs" />
      </div>
      <div className="no-print max-w-xl">
        <EmailLogPanel rows={emails} configured={mailConfigured()} />
      </div>
      <form action={deleteInvoiceAction.bind(null, inv.id)} className="no-print">
        <button className="flex items-center gap-2 text-sm text-bad hover:underline"><Trash2 size={14} /> Supprimer la facture</button>
      </form>
    </div>
  );
}
