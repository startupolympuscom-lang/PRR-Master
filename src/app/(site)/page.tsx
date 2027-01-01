import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CarArt } from "@/components/CarArt";
import { ContractDocument, type ContractData } from "@/components/ContractDocument";
import { ScaledDoc } from "@/components/ScaledDoc";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getClientLogos } from "@/lib/client-logos";
import { LOCATIONS } from "@/lib/defaults";
import { num } from "@/lib/format";
import { chauffeurDayPrice } from "@/lib/pricing";
import { getSettings, listCars } from "@/lib/repo";
import type { Car, CompanySettings } from "@/lib/types";
import { agencyWaLink } from "@/lib/whatsapp";
import { HeroBooking } from "./HeroBooking";

const AR_PLACES: Record<string, string> = {
  "Agence Meknès — Hay Saada": "الوكالة · مكناس، حي السعادة",
  "Gare ONCF Meknès": "محطة القطار · مكناس",
  "Aéroport Fès-Saïss": "مطار فاس سايس",
  "Livraison à domicile (Meknès)": "التوصيل إلى المنزل · مكناس",
  "Fès — centre-ville": "فاس · وسط المدينة",
};

export default async function Home() {
  const [cars, s, logos] = await Promise.all([listCars({ publicOnly: true }), getSettings(), getClientLogos()]);
  const lcd = cars.filter((c) => c.allow_lcd && c.price_day > 0);
  const lld = cars.filter((c) => c.allow_lld && c.price_month > 0);
  const vtc = cars.filter((c) => c.allow_chauffeur);
  const min = (xs: number[]) => (xs.length ? Math.min(...xs) : 0);
  const deposits = cars.map((c) => c.deposit || s.default_deposit).filter(Boolean);
  const year = new Date().getFullYear();

  return (
    <>
      {/* ───────── Counter: what we do, where, and the booking form ───────── */}
      <section className="border-b border-ink/12">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-6 pt-10 pb-14 md:px-10 md:pt-14 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <p className="label text-ink/55">Agence de location · {s.city}, Hay Saada</p>
            <h1 className="display mt-5 text-[2.7rem] md:text-[4.4rem]">
              Location de voitures
              <br />à {s.city}
            </h1>
            <p dir="rtl" className="mt-2 text-left text-2xl text-ink/40 md:text-[2rem]">
              كراء السيارات بمكناس
            </p>
            <p className="mt-7 max-w-[38rem] text-lg leading-relaxed text-ink/75">
              À la journée, au mois ou avec chauffeur. Vous choisissez la voiture ici, vous signez le contrat en ligne, et on vous remet les clés à
              l&apos;agence, à la gare de {s.city} ou à l&apos;aéroport Fès-Saïss.
            </p>
            <div className="mt-9">
              <HeroBooking />
            </div>
          </div>
          <aside className="lg:col-span-5">
            {s.hero_video_url || s.hero_photo_id ? <HeroMedia video={s.hero_video_url} photo={s.hero_photo_id} /> : <PriceBoard cars={lcd} year={year} />}
          </aside>
        </div>
      </section>

      {/* ───────── The full tariff sheet ───────── */}
      <section id="tarifs" className="scroll-mt-28">
        <div className="mx-auto max-w-[1280px] px-6 py-20 md:px-10">
          <Heading fr="Grille tarifaire" ar="لائحة الأثمنة" aside={`Prix TTC en dirhams · ${year}`} />
          <TariffTable cars={cars} />
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink/60">
            Caution{" "}
            {deposits.length > 1 && min(deposits) !== Math.max(...deposits)
              ? `de ${num(min(deposits))} à ${num(Math.max(...deposits))} MAD selon la voiture`
              : `${num(deposits[0] ?? s.default_deposit)} MAD`}
            , rendue au retour. {s.km_per_day} km par jour inclus, puis {num(s.extra_km_price, 2)} MAD le kilomètre. La voiture se rend avec le même
            niveau de carburant qu&apos;au départ. Toute journée de 24 h commencée est due.
          </p>
        </div>
      </section>

      {/* ───────── Three ways to rent, said plainly ───────── */}
      <section id="formules" className="scroll-mt-28 border-y border-ink/12 bg-bone">
        <div className="mx-auto max-w-[1280px] px-6 py-20 md:px-10">
          <Heading fr="Trois façons de louer" ar="ثلاث صيغ للكراء" />
          <div className="mt-12 grid border-t border-ink md:grid-cols-3 md:divide-x md:divide-ink/12">
            <Formula
              code="LCD"
              ar="كراء قصير المدة"
              title="À la journée"
              text="Pour un week-end, un déplacement ou quelques semaines. À partir de sept jours, le tarif semaine s'applique dès qu'il est plus avantageux."
              facts={[
                ["À partir de", `${num(min(lcd.map((c) => c.price_day)))} MAD / jour`],
                ["Kilométrage", `${s.km_per_day} km / jour inclus`],
                ["Voitures", `${lcd.length}`],
              ]}
              href="/reserver?formule=lcd"
              cta="Réserver à la journée"
            />
            <Formula
              code="LLD"
              ar="كراء طويل المدة"
              title="Au mois"
              text="Pour les entreprises, les expatriés et ceux qui ne veulent pas acheter. Un loyer fixe, et une facture envoyée chaque mois par e-mail."
              facts={[
                ["À partir de", `${num(min(lld.map((c) => c.price_month)))} MAD / mois`],
                ["Facturation", "Mensuelle"],
                ["Voitures", `${lld.length}`],
              ]}
              href="/reserver?formule=lld"
              cta="Demander une longue durée"
            />
            <Formula
              code="VTC"
              ar="كراء مع سائق"
              title="Avec chauffeur"
              text={`Transferts, mariages, rendez-vous d'affaires. Nous conduisons, vous profitez : ${vtc.map((c) => `${c.brand} ${c.model}`).join(", ") || "sur demande"}.`}
              facts={[
                ["À partir de", `${num(min(vtc.map((c) => chauffeurDayPrice(c, s.chauffeur_day_fee))))} MAD / jour`],
                ["Chauffeur", "Inclus dans le prix"],
                ["Voitures", `${vtc.length}`],
              ]}
              href="/reserver?formule=chauffeur"
              cta="Réserver avec chauffeur"
            />
          </div>
        </div>
      </section>

      {/* ───────── The actual paperwork ───────── */}
      <section id="contrat" className="scroll-mt-28">
        <div className="mx-auto grid max-w-[1280px] gap-14 px-6 py-20 md:px-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Heading fr="Le contrat que vous signez" ar="العقد الذي توقعونه" />
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75">
              C&apos;est le même contrat bilingue que celui du comptoir. La seule différence : vous le lisez tranquillement chez vous, et vous le
              signez sur votre téléphone.
            </p>
            <ol className="mt-10 border-t border-ink/12">
              {[
                ["Vous réservez", "Vos informations (CIN ou passeport, permis), les dates, le lieu. Vous signez à l'écran ; une copie part à votre adresse e-mail."],
                ["On inspecte ensemble", "Avant de vous donner les clés, on photographie la voiture sous huit angles et on reporte sur le contrat chaque rayure, bosse ou cassure déjà présente."],
                ["Vous roulez", `${s.km_per_day} km par jour inclus, partout au Maroc. Besoin de prolonger ? Un message WhatsApp avant la fin du contrat.`],
                ["Retour et caution", "Même contrôle au retour, photos comparées aux premières. Seul un dommage nouveau peut vous être demandé ; la caution vous est ensuite rendue."],
              ].map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[3rem_1fr] gap-2 border-b border-ink/12 py-5">
                  <span className="num font-mono text-sm text-ink/45">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="font-semibold">{t}</p>
                    <p className="mt-1 leading-relaxed text-ink/65">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <figure className="min-w-0 lg:col-span-6">
            <div className="relative bg-paper-2 p-4 ring-1 ring-ink/10 md:p-8">
              <div className="relative aspect-[210/297] overflow-hidden shadow-[0_1px_0_rgba(0,0,0,.08),0_18px_40px_-24px_rgba(0,0,0,.45)]">
                <ScaledDoc>
                  <ContractDocument s={s} c={specimen(cars[0], s)} />
                </ScaledDoc>
                <span className="absolute top-[38%] left-1/2 -translate-x-1/2 -rotate-[24deg] border-2 border-bad/60 px-4 py-1 font-mono text-2xl tracking-[0.3em] text-bad/60 md:text-3xl">
                  SPÉCIMEN
                </span>
              </div>
            </div>
            <figcaption className="mt-3 text-sm text-ink/55">
              Recto du contrat, avec le relevé des dommages au départ. Au verso : les 18 articles des conditions générales, en français et en arabe.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ───────── Where you get the keys + how to reach us ───────── */}
      <section id="contact" className="scroll-mt-28 border-t border-ink/12 bg-paper-2">
        <div className="mx-auto grid max-w-[1280px] gap-14 px-6 py-20 md:px-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Heading fr="Où récupérer la voiture" ar="أين تتسلمون السيارة" />
            <RoadSign places={LOCATIONS} />
            <p className="mt-4 text-sm text-ink/55">Le lieu de remise et celui du retour se choisissent au moment de réserver ; ils peuvent être différents.</p>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <Heading fr="Passer ou appeler" ar="اتصلوا بنا" />
            <dl className="mt-8 border-t border-ink text-[15px]">
              {[
                ["Adresse", `${s.address}, ${s.city}`],
                ["Horaires", s.hours.split("\n").filter(Boolean).join(" · ")],
                ["Téléphone", s.phone],
                ["E-mail", s.email],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-ink/12 py-3.5">
                  <dt className="label pt-0.5 text-ink/50">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 flex flex-wrap gap-2">
              <a href={agencyWaLink(s, "Bonjour Prestige Rent Road, je souhaite un renseignement.")} target="_blank" rel="noreferrer" className="btn bg-[#25D366] text-ink ring-1 ring-ink hover:bg-[#1fbe5a]">
                <WhatsAppIcon size={17} /> WhatsApp
              </a>
              <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="btn btn-ink">
                Appeler
              </a>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(`${s.address} ${s.city}`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn ring-1 ring-ink/25 hover:bg-ink/5"
              >
                Itinéraire
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── References (only when there are real logos) ───────── */}
      {logos.length > 0 && (
        <section id="references" className="scroll-mt-28 border-t border-ink/12">
          <div className="mx-auto max-w-[1280px] px-6 py-16 md:px-10">
            <div className="flex flex-col gap-10 md:flex-row md:items-center">
              <div className="md:w-64 md:shrink-0">
                <p className="label text-ink/50">Ils louent chez nous</p>
                <Link href="/reserver?formule=lld" className="mt-3 inline-flex items-center gap-1.5 text-sm underline underline-offset-4">
                  Une flotte pour votre entreprise <ArrowRight size={14} />
                </Link>
              </div>
              <ul className="flex flex-1 flex-wrap items-center gap-x-14 gap-y-8">
                {logos.map((l) => (
                  <li key={l.src} title={l.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.src} alt={l.name} className="h-16 w-auto max-w-[180px] object-contain mix-blend-multiply" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ───────── Questions, all open ───────── */}
      <section className="border-t border-ink/12 bg-bone">
        <div className="mx-auto max-w-[1280px] px-6 py-20 md:px-10">
          <Heading fr="Questions fréquentes" ar="أسئلة متكررة" />
          <dl className="mt-12 grid gap-x-16 md:grid-cols-2">
            {[
              ["Quels papiers faut-il ?", "Votre CIN ou votre passeport, et un permis de conduire obtenu depuis au moins un an. Le conducteur doit avoir 21 ans ou plus. Pour la location avec chauffeur, une pièce d'identité suffit."],
              ["Combien coûte la caution ?", `Elle dépend de la voiture et figure sur sa fiche (à partir de ${num(min(deposits))} MAD). Elle vous est rendue au retour, après l'inspection.`],
              ["Comment je paie ?", "Vous choisissez en réservant : espèces ou carte à la remise des clés, ou virement. En longue durée, une facture est émise chaque mois."],
              ["Le contrat signé en ligne est-il valable ?", "Oui. C'est le contrat de l'agence, signé électroniquement (loi 43-20). Vous gardez un lien permanent vers votre exemplaire, imprimable en PDF."],
              ["Puis-je quitter le Maroc avec la voiture ?", "Non, sauf autorisation écrite de l'agence."],
              ["Et si je rends la voiture en retard ?", "Prévenez-nous avant la fin du contrat pour prolonger. La location se compte par tranches de 24 heures."],
            ].map(([q, a]) => (
              <div key={q} className="border-t border-ink/15 py-6">
                <dt className="text-lg font-semibold">{q}</dt>
                <dd className="mt-2 leading-relaxed text-ink/70">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

/* ───────── pieces ───────── */

function Heading({ fr, ar, aside }: { fr: string; ar: string; aside?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <h2 className="display flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[2rem] md:text-[2.75rem]">
        {fr}
        <span dir="rtl" className="text-[1.35rem] font-medium text-ink/40 md:text-[1.7rem]">
          {ar}
        </span>
      </h2>
      {aside && <p className="label text-ink/50">{aside}</p>}
    </div>
  );
}

/** The agency's price board: cheapest first, dotted leaders, like the one on the counter wall. */
function PriceBoard({ cars, year }: { cars: Car[]; year: number }) {
  const rows = [...cars].sort((a, b) => a.price_day - b.price_day).slice(0, 7);
  return (
    <div className="bg-ink p-6 text-paper md:p-8">
      <div className="flex items-baseline justify-between border-b border-paper/20 pb-4">
        <p className="font-semibold">Tarifs à la journée</p>
        <p dir="rtl" className="text-paper/60">
          الثمن لليوم
        </p>
      </div>
      <ul className="mt-2">
        {rows.map((c) => (
          <li key={c.id}>
            <Link href={`/flotte/${c.id}`} className="group flex items-baseline gap-3 py-2.5">
              <span className="shrink-0 group-hover:underline">
                {c.brand} {c.model}
              </span>
              <span className="mb-1 flex-1 border-b border-dotted border-paper/30" />
              <span className="num shrink-0 text-lg font-semibold text-sun">{num(c.price_day)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between border-t border-paper/20 pt-4 text-sm text-paper/55">
        <span>MAD TTC · {year}</span>
        <a href="#tarifs" className="inline-flex items-center gap-1 text-paper hover:underline">
          Semaine et mois <ArrowRight size={14} />
        </a>
      </div>
    </div>
  );
}

function HeroMedia({ video, photo }: { video: string; photo: string }) {
  const poster = photo ? `/api/photos/${photo}` : undefined;
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden bg-ink lg:aspect-auto lg:h-full lg:min-h-[520px]">
      {video ? (
        <video src={video} poster={poster} autoPlay muted loop playsInline preload="metadata" className="h-full w-full object-cover" aria-label="Prestige Rent Road en vidéo" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="Voiture Prestige Rent Road" className="h-full w-full object-cover" />
      )}
    </div>
  );
}

function TariffTable({ cars }: { cars: Car[] }) {
  const dash = <span className="text-ink/25">—</span>;
  return (
    <div className="mt-10 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
        <thead>
          <tr className="border-b-2 border-ink">
            <th className="label py-3 pr-4 font-medium text-ink/55">Voiture</th>
            <th className="label hidden py-3 pr-4 font-medium text-ink/55 md:table-cell">Boîte</th>
            <th className="label hidden py-3 pr-4 font-medium text-ink/55 md:table-cell">Carburant</th>
            <th className="label hidden py-3 pr-4 font-medium text-ink/55 lg:table-cell">Places</th>
            <th className="label py-3 pr-4 text-right font-medium text-ink/55">Jour</th>
            <th className="label py-3 pr-4 text-right font-medium text-ink/55">Semaine</th>
            <th className="label py-3 pr-4 text-right font-medium text-ink/55">Mois</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {cars.map((c) => (
            <tr key={c.id} className="group border-b border-ink/12 hover:bg-bone">
              <td className="py-3 pr-4">
                <Link href={`/flotte/${c.id}`} className="flex items-center gap-4">
                  <span className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden bg-paper-2">
                    {c.photo_id ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/photos/${c.photo_id}`} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <CarArt body={c.body} className="w-[72px]" />
                    )}
                  </span>
                  <span>
                    <span className="block font-semibold group-hover:underline">
                      {c.brand} {c.model}
                    </span>
                    <span className="text-sm text-ink/50">{c.category}</span>
                  </span>
                </Link>
              </td>
              <td className="hidden py-3 pr-4 text-ink/70 md:table-cell">{c.transmission}</td>
              <td className="hidden py-3 pr-4 text-ink/70 md:table-cell">{c.fuel}</td>
              <td className="num hidden py-3 pr-4 text-ink/70 lg:table-cell">{c.seats}</td>
              <td className="num py-3 pr-4 text-right font-semibold">{c.allow_lcd && c.price_day ? num(c.price_day) : dash}</td>
              <td className="num py-3 pr-4 text-right text-ink/75">{c.allow_lcd && c.price_week ? num(c.price_week) : dash}</td>
              <td className="num py-3 pr-4 text-right text-ink/75">{c.allow_lld && c.price_month ? num(c.price_month) : dash}</td>
              <td className="py-3 text-right">
                <Link href={`/flotte/${c.id}`} aria-label={`${c.brand} ${c.model}`} className="inline-flex h-8 w-8 items-center justify-center text-ink/40 group-hover:bg-ink group-hover:text-paper">
                  <ArrowUpRight size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Formula({
  code,
  ar,
  title,
  text,
  facts,
  href,
  cta,
}: {
  code: string;
  ar: string;
  title: string;
  text: string;
  facts: [string, string][];
  href: string;
  cta: string;
}) {
  return (
    <article className="flex flex-col border-b border-ink/12 py-8 md:border-b-0 md:px-8 md:first:pl-0 md:last:pr-0">
      <div className="flex items-baseline justify-between gap-4">
        <span className="label text-ink/45">{code}</span>
        <span dir="rtl" className="text-sm text-ink/45">
          {ar}
        </span>
      </div>
      <h3 className="display mt-4 text-3xl">{title}</h3>
      <p className="mt-3 leading-relaxed text-ink/70">{text}</p>
      <dl className="mt-6 border-t border-ink/12 text-[15px]">
        {facts.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-ink/12 py-2.5">
            <dt className="text-ink/55">{k}</dt>
            <dd className="num font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <Link href={href} className="mt-6 inline-flex items-center gap-2 self-start font-semibold underline-offset-4 hover:underline">
        {cta} <ArrowRight size={16} />
      </Link>
    </article>
  );
}

/** Moroccan motorway-style sign: Arabic above, French below, one line per handover point. */
function RoadSign({ places }: { places: string[] }) {
  return (
    <div className="mt-8 bg-road p-2 text-white shadow-[0_2px_0_rgba(0,0,0,.15)]">
      <ul className="divide-y divide-white/70 rounded-[6px] border-2 border-white/90">
        {places.map((p) => (
          <li key={p} className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              {AR_PLACES[p] && (
                <p dir="rtl" className="text-left text-[15px] leading-tight text-white/85">
                  {AR_PLACES[p]}
                </p>
              )}
              <p className="text-lg leading-tight font-semibold">{p}</p>
            </div>
            <ArrowRight size={22} className="shrink-0" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A filled-in example, so visitors see exactly what they will sign. */
function specimen(car: Car | undefined, s: CompanySettings): ContractData {
  const start = new Date();
  start.setDate(start.getDate() + 7);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 3 * 86400000);
  const day = car?.price_day ?? 300;
  return {
    ref: `PRR-${start.getFullYear()}-0000`,
    formula: "lcd",
    car: { brand: car?.brand ?? "Renault", model: car?.model ?? "Clio", plate: "—", body: car?.body ?? "hatch", photo_id: car?.photo_id ?? null },
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    months: 0,
    pickup_location: LOCATIONS[0],
    return_location: LOCATIONS[0],
    quantity: 3,
    unit: "jour",
    total: day * 3,
    deposit: car?.deposit || s.default_deposit,
    breakdown: `${num(day)} MAD × 3 jours`,
    driver: { last_name: "EXEMPLE", first_name: "Client", address: s.city, id_number: "—", license_number: "—", phone: "—" },
    payment_method: "cash_on_delivery",
    checkout: {
      damages: [
        { id: "d1", view: "side", x: 0.3, y: 0.55, type: "R", note: "Rayure portière avant" },
        { id: "d2", view: "top", x: 0.62, y: 0.2, type: "B", note: "Petite bosse" },
      ],
      fuel: 50,
      km: 48210,
      notes: "",
    },
  };
}
