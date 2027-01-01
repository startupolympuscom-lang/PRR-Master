import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, FileText, Phone } from "lucide-react";
import { CarVisual } from "@/components/CarArt";
import { loadContract } from "@/lib/contract-data";
import { FORMULAS, PAYMENT_METHODS } from "@/lib/defaults";
import { date, num } from "@/lib/format";
import { getSettings } from "@/lib/repo";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { agencyWaLink } from "@/lib/whatsapp";

export const metadata = { title: "Réservation envoyée", robots: { index: false } };

export default async function Confirmation({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ ref }, { t }] = await Promise.all([params, searchParams]);
  const r = await loadContract(ref, t);
  if (!r) notFound();
  const s = await getSettings();
  const { booking: b, car } = r;
  return (
    <>
      <section className="border-b border-ink/12">
        <div className="mx-auto max-w-[1100px] px-6 pt-10 pb-14 md:px-10 md:pt-14">
          <p className="label flex items-center gap-2 text-ok">
            <Check size={16} /> Demande {b.ref} envoyée
          </p>
          <h1 className="display mt-4 text-[2.4rem] md:text-[3.4rem]">Merci, votre contrat est signé</h1>
          <p dir="rtl" className="mt-1 text-left text-xl text-ink/40">
            شكرا، تم توقيع العقد
          </p>
          <p className="mt-6 max-w-xl text-lg text-ink/70">
            Merci {r.client?.first_name}. Votre demande et votre contrat signé sont transmis à l&apos;agence, et une copie part à votre adresse e-mail.
            Nous vous confirmons la disponibilité et organisons la remise des clés.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={`/contrat/${b.ref}?t=${t}`} className="btn btn-ink">
              <FileText size={16} /> Voir & imprimer le contrat
            </Link>
            <a
              href={agencyWaLink(s, `Bonjour, je viens de signer le contrat ${b.ref} (${car?.brand ?? ""} ${car?.model ?? ""}).`)}
              target="_blank"
              rel="noreferrer"
              className="btn bg-[#25D366] text-ink ring-1 ring-ink hover:bg-[#1fbe5a]"
            >
              <WhatsAppIcon size={16} /> WhatsApp
            </a>
            <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="btn ring-1 ring-ink/25 hover:bg-ink/5">
              <Phone size={16} /> <span>{s.phone}</span>
            </a>
          </div>
          <p className="mt-6 text-xs text-ink/50">Conservez ce lien : il donne accès à votre contrat à tout moment.</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-[1100px] gap-10 px-6 py-16 md:grid-cols-2 md:px-10">
        <div className="bg-bone ring-1 ring-ink/10">
          <div className="aspect-[2/1]">
            <CarVisual photoId={car?.photo_id ?? null} body={car?.body ?? "sedan"} alt="" />
          </div>
          <div className="border-t border-ink/10 p-6">
            <p className="eyebrow text-mute">{FORMULAS[b.formula].title}</p>
            <p className="display-soft mt-2 text-2xl">
              {car?.brand} {car?.model}
            </p>
          </div>
        </div>
        <dl className="divide-y divide-ink/10 border-y border-ink/10 text-sm">
          {[
            ["Départ", date(b.start_at, true)],
            [b.formula === "lld" ? "Fin du contrat" : "Retour", date(b.end_at, true)],
            ["Livraison", b.pickup_location],
            ["Tarif", b.breakdown],
            ["Caution", b.deposit ? `${num(b.deposit)} MAD` : "—"],
            ["Paiement", PAYMENT_METHODS[b.payment_method]],
            ["Total", `${num(b.total)} MAD`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-4">
              <dt className="text-mute">{k}</dt>
              <dd className="text-right font-semibold">{v}</dd>
            </div>
          ))}
          {b.payment_method === "transfer" && s.rib && (
            <div className="py-4">
              <dt className="text-mute">Virement</dt>
              <dd className="mt-1 font-semibold">
                {s.bank_name} · RIB {s.rib}
              </dd>
            </div>
          )}
        </dl>
      </section>
    </>
  );
}
