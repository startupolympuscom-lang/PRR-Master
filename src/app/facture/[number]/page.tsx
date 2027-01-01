import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { Logo } from "@/components/Logo";
import { PrintButton } from "@/components/PrintButton";
import { ScaledDoc } from "@/components/ScaledDoc";
import { getInvoiceByNumber, getSettings } from "@/lib/repo";

export const metadata = { title: "Facture", robots: { index: false } };

/** Customer's read-only copy, reached from the e-mail link (number + secret token). */
export default async function PublicInvoice({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ number }, { t }] = await Promise.all([params, searchParams]);
  const inv = await getInvoiceByNumber(decodeURIComponent(number));
  if (!inv || !inv.token || !t || t !== inv.token) notFound();
  const s = await getSettings();
  return (
    <div className="print-reset min-h-screen bg-paper-2 pb-16">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between bg-ink px-6 py-3 text-paper">
        <Logo className="h-8 w-auto" />
        <p className="eyebrow hidden text-paper/50 md:block">Facture {inv.number}</p>
        <PrintButton label="Imprimer / PDF" />
      </div>
      <div className="print-reset mx-auto max-w-[794px] p-3 pt-8 md:p-8">
        <ScaledDoc>
          <InvoiceDocument s={s} inv={inv} />
        </ScaledDoc>
      </div>
    </div>
  );
}
