/* eslint-disable @next/next/no-img-element */
import { DamageSheet } from "./DamageDiagram";
import { DAMAGE_TYPES } from "@/lib/damage";
import { CarVisual } from "./CarArt";
import { contractTerms } from "@/lib/terms";
import { date, num } from "@/lib/format";
import { FORMULAS, PAYMENT_METHODS } from "@/lib/defaults";
import type { CompanySettings, Driver, Formula, Inspection } from "@/lib/types";

export interface ContractData {
  ref: string;
  formula: Formula;
  car: { brand: string; model: string; plate: string; body: string; photo_id: string | null };
  start_at: string;
  end_at: string;
  months: number;
  pickup_location: string;
  return_location: string;
  quantity: number;
  unit: string;
  total: number;
  deposit: number;
  breakdown: string;
  driver: Partial<Driver>;
  second?: Partial<Driver> | null;
  payment_method: string;
  signature?: string | null;
  signed_at?: string | null;
  signer_name?: string;
  checkout?: Pick<Inspection, "damages" | "fuel" | "km" | "notes"> | null;
  checkin?: Pick<Inspection, "damages" | "fuel" | "km" | "washed" | "notes" | "condition"> | null;
}

function Row({ fr, ar, children, strong = false }: { fr: string; ar: string; children?: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex min-h-[21px] items-center gap-2 border-b border-dotted border-ink/25 px-2 py-[1px] text-[10px] leading-tight last:border-b-0">
      <span className="w-[33%] shrink-0 text-ink/80">{fr}</span>
      <span className={`flex-1 text-center ${strong ? "font-bold" : "font-semibold"}`}>{children}</span>
      <span dir="rtl" className="ar w-[25%] shrink-0 text-left text-[9px] text-ink/80">
        {ar}
      </span>
    </div>
  );
}

function DriverBlock({ d, title }: { d?: Partial<Driver> | null; title: [string, string] }) {
  const v = (x?: string) => x || "";
  const dt = (x?: string) => (x ? date(x) : "");
  return (
    <div>
      <div className="flex items-center justify-between border-b border-ink/40 bg-ink/[0.04] px-2 py-1 text-[10.5px] font-bold">
        <span>{title[0]}</span>
        <span className="ar" dir="rtl">{title[1]}</span>
      </div>
      <Row fr="Nom" ar="النسب">{v(d?.last_name).toUpperCase()}</Row>
      <Row fr="Prénom" ar="الاسم">{v(d?.first_name)}</Row>
      <Row fr="Date de naissance" ar="تاريخ الازدياد">{dt(d?.birth_date)}</Row>
      <Row fr="Adresse" ar="العنوان">{v(d?.address)}</Row>
      <Row fr="Passeport ou C.I.N" ar="جواز السفر أو ب.ت.و">{v(d?.id_number).toUpperCase()}</Row>
      <Row fr="Délivré le" ar="سلم بتاريخ">{dt(d?.id_issued)}</Row>
      <Row fr="Permis de conduire N°" ar="رخصة السياقة رقم">{v(d?.license_number).toUpperCase()}</Row>
      <Row fr="Délivré le" ar="سلم بتاريخ">{dt(d?.license_issued)}</Row>
      <Row fr="Tél" ar="الهاتف">{v(d?.phone)}</Row>
    </div>
  );
}

export function AgencyStamp({ s }: { s: CompanySettings }) {
  return (
    <div className="inline-block -rotate-6 border-[2.5px] border-[#2b4aa8] px-4 py-2 text-center text-[#2b4aa8] opacity-85" style={{ fontFamily: "var(--font-display)" }}>
      <p className="text-[13px] font-extrabold tracking-wide uppercase" style={{ fontStretch: "120%" }}>{s.name}</p>
      <p className="text-[8px] italic">Location de voitures</p>
      <p className="mt-0.5 text-[7px]">{s.address} {s.city}</p>
      <p className="text-[8px] font-bold">Tél : {s.phone}</p>
    </div>
  );
}

export function ContractDocument({ s, c }: { s: CompanySettings; c: ContractData }) {
  const lld = c.formula === "lld";
  const chauffeur = c.formula === "chauffeur";
  const terms = contractTerms(s, c.deposit);
  const duration = lld ? `${c.months} mois` : `${c.quantity} jour${c.quantity > 1 ? "s" : ""}`;
  const perUnit = c.quantity ? Math.round(c.total / c.quantity) : 0;

  return (
    <div className="doc contract print-reset text-ink">
      {/* ─────────── RECTO ─────────── */}
      <section className="print-page mx-auto w-[210mm] min-h-[297mm] bg-white p-[9mm] shadow-[0_30px_80px_-30px_rgba(0,0,0,.35)]">
        <header className="grid grid-cols-[1fr_1.3fr_1fr] items-center gap-4">
          <div className="h-[66px] overflow-hidden">
            <CarVisual photoId={c.car.photo_id} body={c.car.body} alt={`${c.car.brand} ${c.car.model}`} className="!px-0 object-contain" />
          </div>
          <div className="text-center">
            <p className="ar text-[22px] font-bold" dir="rtl">عقد كراء</p>
            <p className="display text-[21px] leading-none">Contrat de location</p>
            <p className="mt-1.5 text-[10px] font-bold tracking-wide">N° {c.ref}</p>
            <p className="mt-1 inline-block bg-ink px-2 py-0.5 text-[8.5px] font-bold tracking-[0.18em] text-[#ffc914] uppercase">
              {FORMULAS[c.formula].title}
            </p>
          </div>
          <div className="flex justify-end">
            <img src="/brand/logo-stacked-dark.png" alt={s.name} className="h-[66px] w-auto" />
          </div>
        </header>

        <div className="mt-3 flex flex-wrap justify-between gap-2 border-y border-ink/30 py-1.5 text-[10px]">
          {["Carte grise", "Assurance", "Vignette", "Visite technique", "Autorisation", "Contrat", "Roue de secours"].map((d) => (
            <span key={d} className="flex items-center gap-1.5">
              <span className="flex h-3.5 w-3.5 items-center justify-center border border-ink text-[9px] leading-none">✓</span>
              {d}
            </span>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-2 border border-ink/60">
          <div className="border-r border-ink/60">
            <Row fr="Marque / Modèle" ar="النوع" strong>{c.car.brand} {c.car.model}</Row>
            <Row fr="Imm." ar="الترقيم" strong>{c.car.plate}</Row>
            <Row fr="Lieu de livraison" ar="مكان التسليم">{c.pickup_location}</Row>
            <Row fr="Prolongation" ar="التمديد" />
          </div>
          <div>
            <Row fr="Date et H.D" ar="تاريخ وساعة التسليم" strong>{date(c.start_at, true)}</Row>
            <Row fr="Date et H.R" ar="تاريخ وساعة الرجوع" strong>{date(c.end_at, true)}</Row>
            <Row fr="Durée de location" ar="مدة الكراء" strong>{duration}</Row>
            <Row fr="Lieu de retour" ar="مكان الإرجاع">{c.return_location || c.pickup_location}</Row>
          </div>
          <div className="border-t border-r border-ink/60">
            <DriverBlock d={c.driver} title={[chauffeur ? "CLIENT / PASSAGER" : "LOCATAIRE CONDUCTEUR", "السائق الأول"]} />
          </div>
          <div className="border-t border-ink/60">
            <DriverBlock d={c.second} title={["CONDUCTEUR ADDITIONNEL", "السائق الإضافي"]} />
          </div>
          <div className="border-t border-r border-ink/60">
            <div className="flex items-center justify-between border-b border-ink/40 bg-ink/[0.04] px-2 py-1 text-[10.5px] font-bold">
              <span>CARBURANT</span>
              <span className="ar" dir="rtl">البنزين</span>
            </div>
            <Row fr="Niveau au départ" ar="مستوى البنزين" strong>{c.checkout ? `${c.checkout.fuel}%` : ""}</Row>
            {lld ? (
              <Row fr="Prix mois" ar="مبلغ الشهر" strong>{num(perUnit)} MAD × {c.months} = {num(c.total)} MAD</Row>
            ) : (
              <Row fr="Prix jour" ar="مبلغ اليوم" strong>{num(perUnit)} MAD × {c.quantity} = {num(c.total)} MAD</Row>
            )}
                        <Row fr="Caution" ar="الضمانة" strong>{c.deposit ? `${num(c.deposit)} MAD` : "—"}</Row>
            <Row fr="Total" ar="المجموع" strong>{num(c.total)} MAD</Row>
          </div>
          <div className="border-t border-ink/60">
            <Row fr="Kilométrage départ" ar="الكيلومتر عند التسليم" strong>{c.checkout?.km ? `${num(c.checkout.km)} km` : ""}</Row>
            <Row fr="Kilométrage retour" ar="الكيلومتر عند الرجوع" strong>{c.checkin?.km ? `${num(c.checkin.km)} km` : ""}</Row>
            <Row fr="Niveau au retour" ar="البنزين عند الرجوع" strong>{c.checkin ? `${c.checkin.fuel}%` : ""}</Row>
            <Row fr="Paiement" ar="طريقة الأداء" strong>{PAYMENT_METHODS[c.payment_method] ?? c.payment_method}</Row>
            <Row fr="Km inclus" ar="الكيلومترات المسموحة">{lld ? "Selon contrat" : `${s.km_per_day} km / jour`}</Row>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-[1fr_auto_1fr] border border-ink/60">
          <div className="p-2">
            <div className="flex justify-between text-[10px] font-bold">
              <span>ETAT DU VEHICULE — Retour</span>
              <span className="ar" dir="rtl">عند الرجوع</span>
            </div>
            <div className="mt-1 text-ink">
              <div className="mx-auto w-[80%]"><DamageSheet damages={c.checkin?.damages ?? []} /></div>
            </div>
          </div>
          <div className="border-x border-ink/30 px-3 py-2 text-[10px]">
            <p className="font-bold">LAVAGE</p>
            <p className="mt-1 flex items-center gap-1.5"><span className="flex h-3.5 w-3.5 items-center justify-center border border-ink text-[9px]">{c.checkin && c.checkin.washed ? "✓" : ""}</span> Oui</p>
            <p className="mt-1 flex items-center gap-1.5"><span className="flex h-3.5 w-3.5 items-center justify-center border border-ink text-[9px]">{c.checkin && !c.checkin.washed ? "✓" : ""}</span> Non</p>
            <div className="mt-3 space-y-1">
              {DAMAGE_TYPES.map((t) => (
                <p key={t.key} className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
                  {t.key} : {t.fr} <span className="ar text-[9px]">{t.ar}</span>
                </p>
              ))}
            </div>
          </div>
          <div className="p-2">
            <div className="flex justify-between text-[10px] font-bold">
              <span>ETAT DU VEHICULE — Aller</span>
              <span className="ar" dir="rtl">عند الذهاب</span>
            </div>
            <div className="mt-1 text-ink">
              <div className="mx-auto w-[80%]"><DamageSheet damages={c.checkout?.damages ?? []} /></div>
            </div>
          </div>
          <div className="col-span-3 flex gap-2 border-t border-dotted border-ink/40 px-2 py-1.5 text-[10px]">
            <span className="font-semibold">Autres <span className="ar">أشياء أخرى</span> :</span>
            <span>{[c.checkout?.notes, c.checkin?.notes].filter(Boolean).join(" · ")}</span>
          </div>
        </div>

        <div className="mt-2 border border-ink/60 px-3 py-2 text-[9.5px] leading-snug">
          <p>
            *Je soussigné ci-dessous, locataire du véhicule dont les informations citées ci-dessus, déclare avoir pris connaissance des conditions
            générales de location au verso, et avoir lu et accepté les tarifs ci-dessus.
          </p>
          <p dir="rtl" className="ar mt-1 text-[9.5px]">
            أنا الموقع أسفله بصفتي مكتريا للسيارة أعلاه، أشهد على نفسي بأنني على بينة من الشروط العامة التي اطلعت عليها كاملة، وألتزم بتطبيقها جملة وتفصيلا. كما أنني اطلعت ووافقت على مبلغ الكراء المذكور أعلاه.
          </p>
        </div>

        <div className="grid grid-cols-3 border-x border-b border-ink/60 text-center">
          <div className="flex h-[104px] flex-col items-center border-r border-ink/60 p-2">
            <p className="text-[11px] font-bold">{s.name}</p>
            <div className="mt-3">
              <AgencyStamp s={s} />
            </div>
          </div>
          <div className="flex h-[104px] flex-col items-center border-r border-ink/60 p-2">
            <p className="text-[11px] font-bold">LOCATAIRE (1)</p>
            <p className="ar text-[9px]">السائق الأول</p>
            {c.signature ? (
              <>
                <img src={c.signature} alt="Signature du locataire" className="mt-1 h-[46px] w-auto object-contain" />
                <p className="text-[7.5px] text-ink/60">
                  Signé électroniquement par {c.signer_name} · {date(c.signed_at, true)}
                </p>
              </>
            ) : (
              <p className="mt-8 text-[9px] text-ink/40">En attente de signature</p>
            )}
          </div>
          <div className="flex h-[104px] flex-col items-center p-2">
            <p className="text-[11px] font-bold">LOCATAIRE (2)</p>
            <p className="ar text-[9px]">السائق الإضافي</p>
          </div>
        </div>
        <p className="mt-2 text-center text-[9px] text-ink/70">
          {s.legal_name} · {s.address}, {s.city} · Tél : {s.phone} · {s.email}
          {s.ice ? ` · ICE ${s.ice}` : ""}
          {s.rc ? ` · RC ${s.rc}` : ""}
        </p>
      </section>

      {/* ─────────── VERSO ─────────── */}
      <section className="print-page mx-auto mt-8 w-[210mm] min-h-[297mm] bg-white p-[9mm] shadow-[0_30px_80px_-30px_rgba(0,0,0,.35)]">
        <div className="flex items-end justify-between border-b-2 border-ink pb-2">
          <div>
            <p className="text-[12px] font-extrabold tracking-wide">CONDITIONS GÉNÉRALES DE LOCATION</p>
            <p className="text-[9px] text-ink/60">Contrat N° {c.ref}</p>
          </div>
          <p className="ar text-[14px] font-bold" dir="rtl">الشروط العامة للكراء</p>
        </div>
        <div className="mt-3 space-y-[7px]">
          {terms.map((t, i) => (
            <div key={i} className="grid grid-cols-2 gap-5 text-[8.6px] leading-[1.42]">
              <p className="text-justify">
                <b>Art. {i + 1} – {t.fr[0]}.</b> {t.fr[1]}
              </p>
              <p dir="rtl" className="ar text-justify text-[8.4px] leading-[1.6]">
                <b>المادة {i + 1} – {t.ar[0]}.</b> {t.ar[1]}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-6 text-[9px]">
          <div className="flex h-16 items-start justify-between border border-ink/50 p-2">
            <span>Paraphe du locataire · <span className="ar">توقيع المكتري</span></span>
            {c.signature && <img src={c.signature} alt="" className="h-10 w-auto" />}
          </div>
          <div className="h-16 border border-ink/50 p-2">
            {s.name} · <span className="ar">الوكالة</span>
          </div>
        </div>
      </section>
    </div>
  );
}
