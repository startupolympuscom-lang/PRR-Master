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
      <section className="relative overflow-hidden bg-ink pt-36 pb-20 text-paper">
        <div className="mx-auto max-w-[1100px] px-6 md:px-10">
          <span className="flex h-14 w-14 items-center justify-center bg-sun text-ink">
            <Check size={28} />
          </span>
          <p className="eyebrow mt-10 text-sun">Demande {b.ref}</p>
          <h1 className="display mt-5 text-4xl md:text-7xl">
            Contrat signé<span className="text-sun">.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-paper/60">
            Merci {r.client?.first_name}. Votre demande et votre contrat signé sont transmis à l&apos;agence, et une copie part à votre adresse e-mail.
            Nous vous confirmons la disponibilité et organisons la remise des clés.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={`/contrat/${b.ref}?t=${t}`} className="btn btn-sun">
              <FileText size={16} /> Voir & imprimer le contrat
            </Link>
            <a
              href={agencyWaLink(s, `Bonjour, je viens de signer le contrat ${b.ref} (${car?.brand ?? ""} ${car?.model ?? ""}).`)}
              target="_blank"
              rel="noreferrer"
              className="btn bg-[#25D366] text-ink hover:bg-[#1fbe5a]"
            >
              <WhatsAppIcon size={16} /> WhatsApp
            </a>
            <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="btn btn-ghost text-paper">
              <Phone size={16} /> <span>{s.phone}</span>
            </a>
          </div>
          <p className="mt-6 text-xs text-paper/40">Conservez ce lien : il donne accès à votre contrat à tout moment.</p>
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
