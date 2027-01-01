import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, FileSignature, KeyRound, MapPin, Phone, RotateCcw, ShieldCheck } from "lucide-react";
import { CarArt } from "@/components/CarArt";
import { CarCard } from "@/components/CarCard";
import { getClientLogos } from "@/lib/client-logos";
import { FORMULAS } from "@/lib/defaults";
import { num } from "@/lib/format";
import { chauffeurDayPrice } from "@/lib/pricing";
import { getSettings, listCars } from "@/lib/repo";
import { HeroBooking } from "./HeroBooking";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { agencyWaLink } from "@/lib/whatsapp";
import { Faq } from "./Faq";

export default async function Home() {
  const [cars, s, logos] = await Promise.all([listCars({ publicOnly: true }), getSettings(), getClientLogos()]);
  const min = (xs: number[]) => (xs.length ? Math.min(...xs) : 0);
  const from = {
    lcd: min(cars.filter((c) => c.allow_lcd && c.price_day > 0).map((c) => c.price_day)),
    lld: min(cars.filter((c) => c.allow_lld && c.price_month > 0).map((c) => c.price_month)),
    chauffeur: min(cars.filter((c) => c.allow_chauffeur).map((c) => chauffeurDayPrice(c, s.chauffeur_day_fee))),
  };

  return (
    <>
      {/* ───────── HERO ───────── */}
      <section className="relative overflow-hidden bg-ink pt-32 text-paper md:pt-40">
        <Image
          src="/brand/halftone-wave.png"
          alt=""
          width={1254}
          height={1254}
          priority
          className="pointer-events-none absolute -top-24 -right-48 w-[880px] max-w-none opacity-[0.22] md:-right-24"
        />
        <div className="relative mx-auto max-w-[1360px] px-6 md:px-10">
          <p className="eyebrow reveal flex items-center gap-3 text-sun">
            <span className="h-px w-10 bg-sun" /> Location de voitures · Meknès — Fès
          </p>
          <h1 className="display reveal mt-8 text-[13vw] [animation-delay:80ms] md:text-[7.6rem] lg:text-[9rem]">
            Prenez
            <br />
            la route<span className="text-sun">.</span>
          </h1>
          <div className="mt-8 grid gap-10 md:grid-cols-12 md:items-end">
            <p className="reveal max-w-md text-lg leading-relaxed text-paper/65 [animation-delay:160ms] md:col-span-5">
              Courte durée, longue durée ou chauffeur privé. Réservez en deux minutes, signez votre contrat en ligne,
              on vous livre la voiture — inspectée à 360°.
            </p>
            <div className="relative md:col-span-7">
              {s.hero_video_url || s.hero_photo_id ? (
                <HeroMedia video={s.hero_video_url} photo={s.hero_photo_id} />
              ) : (
                <>
                  <CarArt body="suv" tone="dark" className="relative z-10 w-full max-w-[640px] md:ml-auto" />
                  <div className="lane -mt-2 w-full opacity-70 [animation:drive_1.2s_linear_infinite]" style={{ backgroundSize: "56px 2px" }} />
                </>
              )}
            </div>
          </div>
          <div className="reveal relative z-10 mt-12 [animation-delay:240ms]">
            <HeroBooking />
          </div>
        </div>
        <div className="relative mx-auto mt-20 grid max-w-[1360px] grid-cols-2 border-t border-white/8 md:grid-cols-4">
          {[
            ["3 min", "pour signer le contrat en ligne"],
            ["360°", "photos à chaque remise de clés"],
            ["7j/7", "livraison Meknès, Fès & aéroport"],
            [`${cars.length}`, "véhicules disponibles"],
          ].map(([k, v], i) => (
            <div key={k} className={`px-6 py-8 md:px-10 ${i ? "md:border-l border-white/8" : ""} ${i % 2 ? "border-l border-white/8" : ""}`}>
              <p className="display text-3xl text-sun md:text-4xl">{k}</p>
              <p className="mt-2 text-sm text-paper/50">{v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── FORMULES ───────── */}
      <section id="formules" className="mx-auto max-w-[1360px] scroll-mt-20 px-6 py-28 md:px-10">
        <SectionHead index="01" eyebrow="Trois formules" title={<>Une formule<br />pour chaque trajet</>} />
        <div className="mt-16 grid gap-px bg-ink/10 md:grid-cols-3">
          {(
            [
              ["lcd", from.lcd, "/ jour", ["Du week-end à plusieurs semaines", "Tarif semaine dégressif automatique", `${s.km_per_day} km/jour inclus`, "Livraison à l'agence, gare ou aéroport"]],
              ["lld", from.lld, "/ mois", ["De 3 à 36 mois, loyer fixe", "Facture mensuelle automatique", "Entretien & assurance inclus", "Idéal entreprises et expatriés"]],
              ["chauffeur", from.chauffeur, "/ jour", ["Chauffeur professionnel bilingue", "Transferts aéroport & événements", "Berlines premium et vans 7 places", "Mise à disposition à la journée"]],
            ] as const
          ).map(([f, price, unit, points], i) => (
            <article key={f} className="group relative flex flex-col bg-paper p-8 transition hover:bg-bone md:p-10">
              <div className="flex items-baseline justify-between">
                <span className="display text-6xl text-ink/8 transition group-hover:text-sun">0{i + 1}</span>
                <span className="tag bg-ink text-sun">{FORMULAS[f].code}</span>
              </div>
              <h3 className="display-soft mt-10 text-2xl">{FORMULAS[f].title}</h3>
              <p className="mt-3 text-ink/60">{FORMULAS[f].line}</p>
              <ul className="mt-8 space-y-3 text-sm">
                {points.map((p) => (
                  <li key={p} className="flex gap-3">
                    <span className="mt-2 h-[2px] w-3 shrink-0 bg-sun" /> {p}
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex items-end justify-between border-t border-ink/10 pt-6">
                <p className="text-sm text-mute">
                  dès <span className="display-soft num text-2xl text-ink">{num(price)}</span> MAD {unit}
                </p>
                <Link href={`/reserver?formule=${f}`} className="btn btn-ink btn-sm">
                  Choisir <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ───────── FLOTTE ───────── */}
      <section className="bg-paper-2/60">
        <div className="mx-auto max-w-[1360px] px-6 py-28 md:px-10">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHead index="02" eyebrow="La flotte" title={<>Citadines, SUV<br />& premium</>} />
            <Link href="/flotte" className="btn btn-ghost self-start md:self-auto">
              <span>Toute la flotte</span> <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cars.slice(0, 6).map((c) => (
              <CarCard key={c.id} car={c} />
            ))}
          </div>
        </div>
      </section>

      {/* ───────── METHODE ───────── */}
      <section id="etat-des-lieux" className="relative scroll-mt-20 overflow-hidden bg-ink text-paper">
        <div className="mx-auto grid max-w-[1360px] gap-16 px-6 py-28 md:px-10 lg:grid-cols-2">
          <div>
            <SectionHead dark index="03" eyebrow="Zéro litige" title={<>Signé en ligne.<br />Inspecté<br />à 360°.</>} />
            <p className="mt-8 max-w-md leading-relaxed text-paper/60">
              Chaque véhicule est photographié sous huit angles devant vous, avant la remise des clés et au retour.
              Les dommages existants sont relevés sur le contrat : vous ne payez jamais pour une rayure qui n'est pas la vôtre.
            </p>
            <ol className="mt-12 space-y-px">
              {[
                [FileSignature, "Réservez & signez", "Contrat bilingue FR / AR signé du bout du doigt, depuis votre téléphone."],
                [Camera, "État des lieux 360°", "8 photos horodatées + relevé des rayures, bosses et cassures."],
                [KeyRound, "Remise des clés", "À l'agence, à la gare, à l'aéroport ou à votre porte."],
                [RotateCcw, "Retour comparé", "Photos avant / après côte à côte. Caution restituée sur place."],
              ].map(([Icon, t, d], i) => {
                const I = Icon as typeof Camera;
                return (
                  <li key={t as string} className="flex gap-5 bg-white/[0.03] p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-sun text-ink">
                      <I size={18} />
                    </span>
                    <div>
                      <p className="display-soft text-base">
                        <span className="mr-2 text-sun/70">0{i + 1}</span>
                        {t as string}
                      </p>
                      <p className="mt-1 text-sm text-paper/50">{d as string}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="flex items-center justify-center">
            <Ring360 />
          </div>
        </div>
      </section>

      {/* ───────── LLD ENTREPRISES ───────── */}
      <section className="relative overflow-hidden bg-sun">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-6 py-20 md:grid-cols-12 md:items-center md:px-10">
          <div className="md:col-span-7">
            <p className="eyebrow">Entreprises · LLD</p>
            <h2 className="display mt-5 text-4xl md:text-5xl">Votre flotte, sans immobiliser votre capital.</h2>
          </div>
          <div className="md:col-span-5">
            <ul className="space-y-3 text-ink/80">
              <li className="flex gap-3"><ShieldCheck className="shrink-0" size={20} /> Loyer fixe, facture mensuelle émise automatiquement.</li>
              <li className="flex gap-3"><ShieldCheck className="shrink-0" size={20} /> Véhicule de remplacement pendant l'entretien.</li>
              <li className="flex gap-3"><ShieldCheck className="shrink-0" size={20} /> Un interlocuteur unique, un contrat signé en ligne.</li>
            </ul>
            <Link href="/reserver?formule=lld" className="btn btn-ink mt-8">
              Demander une LLD <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── REFERENCES ───────── */}
      <section id="references" className="scroll-mt-20 border-b border-ink/10 py-24">
        <div className="mx-auto max-w-[1360px] px-6 md:px-10">
          <SectionHead index="04" eyebrow="Références" title={<>Ils nous font<br />confiance</>} />
        </div>
        <ClientMarquee logos={logos} />
      </section>

      {/* ───────── FAQ + CONTACT ───────── */}
      <section id="contact" className="mx-auto grid max-w-[1360px] scroll-mt-20 gap-16 px-6 py-28 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionHead index="05" eyebrow="Questions" title={<>Bon à savoir</>} />
          <div className="mt-12">
            <Faq
              items={[
                ["Quels documents faut-il présenter ?", "Votre CIN ou passeport et votre permis de conduire valide depuis au moins un an. Pour la location avec chauffeur, une pièce d'identité suffit."],
                ["Quel est le montant de la caution ?", `Elle dépend du véhicule (à partir de ${num(Math.min(...cars.map((c) => c.deposit).filter(Boolean), s.default_deposit))} MAD). Elle est restituée au retour après l'état des lieux comparé.`],
                ["Comment se passe le paiement ?", "Vous choisissez au moment de la réservation : espèces ou carte à la livraison, ou virement. Pour la LLD, une facture est émise chaque mois."],
                ["Le contrat signé en ligne a-t-il une valeur légale ?", "Oui. La signature électronique est reconnue au Maroc (loi 43-20). Vous recevez un lien permanent vers votre contrat, imprimable en PDF."],
                ["Puis-je sortir du Maroc avec le véhicule ?", "Non, sauf autorisation écrite préalable de l'agence."],
              ]}
            />
          </div>
        </div>
        <aside className="lg:col-span-5">
          <div className="relative overflow-hidden bg-ink p-10 text-paper">
            <Image src="/brand/mark-light.png" alt="" width={1248} height={1133} className="pointer-events-none absolute -right-10 -bottom-10 w-56 opacity-[0.07]" />
            <p className="eyebrow text-sun">L&apos;agence</p>
            <p className="display-soft mt-6 text-3xl">{s.name}</p>
            <ul className="mt-8 space-y-5 text-paper/75">
              <li className="flex gap-4"><MapPin className="mt-0.5 shrink-0 text-sun" size={18} /> {s.address}, {s.city}</li>
              <li className="flex gap-4"><Phone className="mt-0.5 shrink-0 text-sun" size={18} /> <a className="num hover:text-sun" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></li>
            </ul>
            <div className="mt-10 flex flex-wrap gap-3">
              <a href={agencyWaLink(s, "Bonjour Prestige Rent Road, je souhaite un renseignement.")} target="_blank" rel="noreferrer" className="btn bg-[#25D366] text-ink hover:bg-[#1fbe5a]">
                <WhatsAppIcon size={16} /> WhatsApp
              </a>
              <a href={`https://maps.google.com/?q=${encodeURIComponent(`${s.address} ${s.city}`)}`} target="_blank" rel="noreferrer" className="btn btn-ghost text-paper">
                <span>Itinéraire</span>
              </a>
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}

/** Agency's own photo or short muted loop; the photo doubles as poster and as the mobile fallback. */
function HeroMedia({ video, photo }: { video: string; photo: string }) {
  const poster = photo ? `/api/photos/${photo}` : undefined;
  return (
    <div className="relative z-10 ml-auto aspect-[16/10] w-full max-w-[720px] overflow-hidden bg-ink-2">
      {video ? (
        <video
          src={video}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full object-cover"
          aria-label="Prestige Rent Road en vidéo"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="Voiture Prestige Rent Road" className="h-full w-full object-cover" />
      )}
      <span className="absolute bottom-0 left-0 h-1.5 w-1/3 bg-sun" />
    </div>
  );
}

function SectionHead({ index, eyebrow, title, dark = false }: { index: string; eyebrow: string; title: React.ReactNode; dark?: boolean }) {
  return (
    <div>
      <p className={`eyebrow flex items-center gap-3 ${dark ? "text-sun" : "text-mute"}`}>
        <span className={dark ? "text-paper/40" : "text-ink"}>{index}</span>
        <span className="h-px w-8 bg-current opacity-40" />
        {eyebrow}
      </p>
      <h2 className="display mt-6 text-4xl md:text-6xl">{title}</h2>
    </div>
  );
}

function ClientMarquee({ logos }: { logos: { name: string; src: string }[] }) {
  if (!logos.length) {
    return (
      <div className="mx-auto mt-14 max-w-[1360px] px-6 md:px-10"><div className="grid grid-cols-2 gap-px bg-ink/10 ring-1 ring-ink/10 md:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex h-28 items-center justify-center bg-paper text-xs uppercase tracking-[0.25em] text-ink/25">
            Logo client
          </div>
        ))}
      </div></div>
    );
  }
  // A handful of references read better as a still grid than as a looping strip.
  if (logos.length < 6) {
    return (
      <div className="mx-auto mt-14 max-w-[1360px] px-6 md:px-10">
        <div
          className="grid grid-cols-2 gap-px bg-ink/10 ring-1 ring-ink/10 md:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
          style={{ "--cols": Math.min(logos.length + 1, 4) } as React.CSSProperties}
        >
          {logos.map((l) => (
            <div key={l.src} className="group flex h-44 items-center justify-center bg-paper p-8" title={l.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.src} alt={l.name} className="max-h-24 max-w-[70%] object-contain opacity-80 mix-blend-multiply grayscale transition group-hover:opacity-100 group-hover:grayscale-0" />
            </div>
          ))}
          <a href="#contact" className="group flex h-44 flex-col items-start justify-end bg-ink p-6 text-paper transition hover:bg-sun hover:text-ink">
            <span className="eyebrow text-sun group-hover:text-ink">Entreprises</span>
            <span className="mt-2 text-lg font-semibold leading-snug">Flotte, LLD ou chauffeur pour vos équipes — parlons-en.</span>
          </a>
        </div>
      </div>
    );
  }
  const row = [...logos, ...logos].slice(0, Math.max(logos.length, 12));
  return (
    <div className="relative mt-14 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max items-center [animation:marquee_40s_linear_infinite] hover:[animation-play-state:paused]">
        {[...row, ...row].map((l, i) => (
          <div key={i} className="flex h-28 w-56 shrink-0 items-center justify-center px-8" title={l.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.src} alt={l.name} className="max-h-14 max-w-full object-contain opacity-60 mix-blend-multiply grayscale transition hover:opacity-100 hover:grayscale-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Ring360() {
  const angles = ["Avant", "Av. droit", "Droit", "Ar. droit", "Arrière", "Ar. gauche", "Gauche", "Av. gauche"];
  return (
    <svg viewBox="-50 0 620 520" className="w-full max-w-[600px]" aria-label="État des lieux à 360°">
      <circle cx="260" cy="260" r="210" fill="none" stroke="#2a2a2e" strokeWidth="1" />
      <circle cx="260" cy="260" r="210" fill="none" stroke="#ffc914" strokeWidth="2" strokeDasharray="18 12" opacity="0.6">
        <animateTransform attributeName="transform" type="rotate" from="0 260 260" to="360 260 260" dur="60s" repeatCount="indefinite" />
      </circle>
      <circle cx="260" cy="260" r="150" fill="none" stroke="#2a2a2e" strokeWidth="1" />
      {/* top view car */}
      <g transform="translate(260 260)">
        <rect x="-52" y="-112" width="104" height="224" rx="40" fill="#141416" stroke="#f3f1ec" strokeWidth="2" />
        <path d="M-40 -52 Q0 -70 40 -52 L34 -20 Q0 -28 -34 -20 Z" fill="#26262b" stroke="#f3f1ec" strokeWidth="1.5" />
        <path d="M-36 50 Q0 58 36 50 L40 78 Q0 90 -40 78 Z" fill="#26262b" stroke="#f3f1ec" strokeWidth="1.5" />
        <rect x="-34" y="-18" width="68" height="66" rx="6" fill="none" stroke="#f3f1ec" strokeWidth="1" opacity="0.4" />
        <rect x="-44" y="-110" width="20" height="6" rx="2" fill="#ffc914" />
        <rect x="24" y="-110" width="20" height="6" rx="2" fill="#ffc914" />
      </g>
      {angles.map((a, i) => {
        const t = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const x = 260 + Math.cos(t) * 210;
        const y = 260 + Math.sin(t) * 210;
        const lx = 260 + Math.cos(t) * 150;
        const ly = 260 + Math.sin(t) * 150;
        return (
          <g key={a}>
            <line x1={x} y1={y} x2={lx} y2={ly} stroke="#ffc914" strokeWidth="1" opacity="0.35" />
            <circle cx={x} cy={y} r="22" fill="#ffc914" />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0b0b0c">
              {i + 1}
            </text>
            <text
              x={260 + Math.cos(t) * 250}
              y={260 + Math.sin(t) * 250 + 4}
              textAnchor="middle"
              fontSize="11"
              letterSpacing="2"
              fill="#8a877f"
              style={{ textTransform: "uppercase" }}
            >
              {a}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
