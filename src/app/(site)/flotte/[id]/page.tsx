import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, Check, FileSignature, MapPin, ShieldCheck } from "lucide-react";
import { CarCard, CarSpecs } from "@/components/CarCard";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { FORMULAS } from "@/lib/defaults";
import { num } from "@/lib/format";
import { chauffeurDayPrice } from "@/lib/pricing";
import { getCar, getSettings, listCars } from "@/lib/repo";
import { agencyWaLink } from "@/lib/whatsapp";
import type { Formula } from "@/lib/types";
import { Gallery } from "./Gallery";

async function load(id: string) {
  const car = await getCar(id);
  if (!car || !car.is_public || car.status === "retired") return null;
  return car;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const car = await load((await params).id);
  if (!car) return { title: "Véhicule introuvable" };
  const title = `${car.brand} ${car.model} — location à Meknès`;
  const description = `Louez la ${car.brand} ${car.model} (${car.transmission}, ${car.fuel}, ${car.seats} places) dès ${num(car.price_day)} MAD/jour. Contrat signé en ligne, livraison Meknès, Fès & aéroport.`;
  const image = car.photo_id ? [`/api/photos/${car.photo_id}`] : undefined;
  return { title, description, openGraph: { title, description, images: image } };
}

export default async function CarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [car, s, all] = await Promise.all([load(id), getSettings(), listCars({ publicOnly: true })]);
  if (!car) notFound();

  const name = `${car.brand} ${car.model}`;
  const photos = [car.photo_id, ...(car.gallery ?? [])].filter((x): x is string => !!x);
  const offers: { f: Formula; price: number; unit: string; extra?: string }[] = [];
  if (car.allow_lcd && car.price_day > 0)
    offers.push({ f: "lcd", price: car.price_day, unit: "/ jour", extra: car.price_week > 0 ? `${num(car.price_week)} MAD la semaine` : undefined });
  if (car.allow_lld && car.price_month > 0) offers.push({ f: "lld", price: car.price_month, unit: "/ mois", extra: "Loyer fixe, de 1 à 36 mois" });
  if (car.allow_chauffeur) offers.push({ f: "chauffeur", price: chauffeurDayPrice(car, s.chauffeur_day_fee), unit: "/ jour", extra: "Chauffeur et carburant selon devis" });

  const wa = agencyWaLink(s, `Bonjour Prestige Rent Road, je suis intéressé(e) par la ${name}. Est-elle disponible du … au … ?`);
  const similar = all.filter((c) => c.id !== car.id && (c.category === car.category || c.body === car.body)).slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    brand: { "@type": "Brand", name: car.brand },
    category: car.category,
    description: car.description || undefined,
    offers: offers.map((o) => ({
      "@type": "Offer",
      priceCurrency: "MAD",
      price: o.price,
      name: FORMULAS[o.f].title,
      availability: car.status === "available" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    })),
  };

  const bookingBox = (
    <div className="sticky top-28 space-y-3">
      {offers.map((o) => (
        <Link
          key={o.f}
          href={`/reserver?formule=${o.f}&vehicule=${car.id}`}
          className="group flex items-center justify-between gap-4 bg-bone p-5 ring-1 ring-ink/10 transition hover:bg-ink hover:text-paper"
        >
          <div>
            <p className="eyebrow text-mute group-hover:text-sun">{FORMULAS[o.f].short}</p>
            <p className="num mt-2">
              <span className="display-soft text-3xl">{num(o.price)}</span>
              <span className="ml-1 text-xs font-semibold text-mute">MAD {o.unit}</span>
            </p>
            {o.extra && <p className="mt-1 text-xs text-mute">{o.extra}</p>}
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-sun text-ink">
            <ArrowRight size={18} />
          </span>
        </Link>
      ))}
      {car.status !== "available" && (
        <p className="bg-bad/10 px-4 py-3 text-sm text-bad">Ce véhicule est momentanément en entretien. Contactez-nous pour une alternative.</p>
      )}
      <a href={wa} target="_blank" rel="noreferrer" className="btn w-full bg-[#25D366] text-ink hover:bg-[#1fbe5a]">
        <WhatsAppIcon /> Demander sur WhatsApp
      </a>
      <p className="px-1 text-xs leading-relaxed text-mute">Prix TTC. Aucun paiement en ligne : vous réglez à la livraison (espèces ou carte) ou par virement.</p>
    </div>
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="bg-ink pt-32 pb-12 text-paper md:pt-36">
        <div className="mx-auto max-w-[1360px] px-6 md:px-10">
          <Link href="/flotte" className="eyebrow inline-flex items-center gap-2 text-paper/50 hover:text-sun">
            <ArrowLeft size={14} /> La flotte
          </Link>
          <p className="eyebrow mt-10 text-sun">
            {car.category} · {car.year}
          </p>
          <h1 className="display mt-4 text-5xl md:text-7xl">
            {car.brand} <span className="text-paper/45">{car.model}</span>
            <span className="text-sun">.</span>
          </h1>
          <div className="mt-6">
            <CarSpecs car={car} dark />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1360px] gap-10 px-6 py-12 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8">
          <Gallery photos={photos} body={car.body} alt={name} />
        </div>

        {/* On phones the prices come right after the photos; on desktop they sit in a sticky column. */}
        <aside className="lg:col-span-5 lg:row-span-2 xl:col-span-4">
          {bookingBox}
        </aside>

        <div className="lg:col-span-7 xl:col-span-8">
          <div className="grid gap-10 md:grid-cols-2 lg:mt-2">
            <div>
              <h2 className="eyebrow text-mute">Le véhicule</h2>
              <p className="mt-4 leading-relaxed text-ink/75">
                {car.description ||
                  `${name} ${car.year}, boîte ${car.transmission.toLowerCase()}, ${car.fuel.toLowerCase()}. ${car.seats} places, ${car.doors} portes, ${car.luggage} bagages.`}
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-px bg-ink/10 text-sm ring-1 ring-ink/10">
                {[
                  ["Boîte", car.transmission],
                  ["Carburant", car.fuel],
                  ["Places", car.seats],
                  ["Portes", car.doors],
                  ["Bagages", car.luggage],
                  ["Couleur", car.color || "—"],
                ].map(([k, v]) => (
                  <div key={k as string} className="bg-bone px-4 py-3">
                    <dt className="text-xs text-mute">{k}</dt>
                    <dd className="mt-0.5 font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h2 className="eyebrow text-mute">Inclus</h2>
              <ul className="mt-4 space-y-3 text-ink/80">
                {[
                  [ShieldCheck, "Assurance responsabilité civile incluse"],
                  [Check, `${s.km_per_day} km par jour inclus`],
                  [Camera, "État des lieux photo à 360° à la remise et au retour"],
                  [FileSignature, "Contrat signé en ligne, copie par e-mail"],
                  [MapPin, "Livraison agence, gare, aéroport Fès-Saïss"],
                ].map(([Icon, t], k) => {
                  const I = Icon as typeof Check;
                  return (
                    <li key={k} className="flex gap-3">
                      <I size={18} className="mt-0.5 shrink-0 text-sun-2" /> {t as string}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-6 text-sm text-mute">
                Caution : <span className="num font-semibold text-ink">{num(car.deposit || s.default_deposit)} MAD</span>, restituée au retour du véhicule.
              </p>
            </div>
          </div>
        </div>

      </section>

      {similar.length > 0 && (
        <section className="border-t border-ink/10 bg-paper">
          <div className="mx-auto max-w-[1360px] px-6 py-20 md:px-10">
            <h2 className="display text-3xl md:text-5xl">
              Dans la même gamme<span className="text-sun">.</span>
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {similar.map((c) => (
                <CarCard key={c.id} car={c} chauffeurFee={s.chauffeur_day_fee} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
