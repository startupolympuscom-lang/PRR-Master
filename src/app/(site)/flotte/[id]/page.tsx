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
  if (car.allow_lld && car.price_month > 0) offers.push({ f: "lld", price: car.price_month, unit: "/ mois", extra: "Loyer fixe, de 3 à 36 mois" });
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
    <div className="sticky top-32 space-y-3">
      {offers.map((o) => (
        <Link
          key={o.f}
          href={`/reserver?formule=${o.f}&vehicule=${car.id}`}
          className="group flex items-center justify-between gap-4 bg-white p-5 ring-1 ring-ink/15 hover:ring-ink"
        >
          <div>
            <p className="label text-ink/55">{FORMULAS[o.f].short}</p>
            <p className="num mt-2">
              <span className="display-soft text-3xl">{num(o.price)}</span>
              <span className="ml-1 text-xs font-semibold text-mute">MAD {o.unit}</span>
            </p>
            {o.extra && <p className="mt-1 text-xs text-mute">{o.extra}</p>}
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-ink text-paper group-hover:bg-sun group-hover:text-ink">
            <ArrowRight size={18} />
          </span>
        </Link>
      ))}
      {car.status !== "available" && (
        <p className="bg-bad/10 px-4 py-3 text-sm text-bad">Ce véhicule est momentanément en entretien. Contactez-nous pour une alternative.</p>
      )}
      <a href={wa} target="_blank" rel="noreferrer" className="btn w-full bg-[#25D366] text-ink ring-1 ring-ink hover:bg-[#1fbe5a]">
        <WhatsAppIcon /> Demander sur WhatsApp
      </a>
      <p className="px-1 text-xs leading-relaxed text-mute">Prix TTC. Aucun paiement en ligne : vous réglez à la livraison (espèces ou carte) ou par virement.</p>
    </div>
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="border-b border-ink/12">
        <div className="mx-auto max-w-[1280px] px-6 pt-8 pb-8 md:px-10 md:pt-10">
          <Link href="/flotte" className="inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
            <ArrowLeft size={14} /> Toutes les voitures
          </Link>
          <h1 className="display mt-6 text-[2.5rem] md:text-[3.6rem]">
            {car.brand} {car.model}
          </h1>
          <p className="mt-2 text-ink/55">
            {car.category} · {car.year}
            {car.color ? ` · ${car.color}` : ""}
          </p>
          <div className="mt-5">
            <CarSpecs car={car} />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1280px] gap-10 px-6 py-10 md:px-10 lg:grid-cols-12">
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
              <h2 className="label text-ink/55">Le véhicule</h2>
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
              <h2 className="label text-ink/55">Inclus</h2>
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
                      <I size={18} className="mt-0.5 shrink-0 text-ink/45" /> {t as string}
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
          <div className="mx-auto max-w-[1280px] px-6 py-16 md:px-10">
            <h2 className="display text-3xl md:text-5xl">
              Dans la même gamme
            </h2>
            <div className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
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
