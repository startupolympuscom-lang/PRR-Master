import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ContractDocument } from "@/components/ContractDocument";
import { PrintButton } from "@/components/PrintButton";
import { isAdmin, loadContract } from "@/lib/contract-data";
import { getSettings } from "@/lib/repo";

export const metadata = { title: "Contrat de location", robots: { index: false } };

export default async function ContractPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ ref }, { t }] = await Promise.all([params, searchParams]);
  const r = await loadContract(ref, t);
  if (!r) notFound();
  const [s, admin] = await Promise.all([getSettings(), isAdmin()]);
  return (
    <div className="print-reset min-h-screen bg-paper-2 pb-16">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between bg-ink px-6 py-3 text-paper">
        <Link href={admin ? `/admin/reservations/${r.booking.id}` : `/reservation/${ref}?t=${t}`} className="flex items-center gap-2 text-sm text-paper/70 hover:text-sun">
          <ArrowLeft size={15} /> Retour
        </Link>
        <p className="eyebrow hidden text-paper/50 md:block">Contrat {ref}</p>
        <PrintButton label="Imprimer / PDF" />
      </div>
      <div className="print-reset overflow-x-auto pt-8">
        <ContractDocument s={s} c={r.data} />
      </div>
    </div>
  );
}
