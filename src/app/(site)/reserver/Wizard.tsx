"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, CalendarRange, Car as CarIcon, Check, Lock, UserRound, PenLine } from "lucide-react";
import { CarVisual } from "@/components/CarArt";
import { CarSpecs } from "@/components/CarCard";
import { ContractDocument } from "@/components/ContractDocument";
import { ScaledDoc } from "@/components/ScaledDoc";
import { SignaturePad } from "@/components/SignaturePad";
import { FORMULAS, LOCATIONS, PAYMENT_METHODS } from "@/lib/defaults";
import { cx, date, num } from "@/lib/format";
import { addMonths, fromPrice, quote } from "@/lib/pricing";
import type { Car, CompanySettings, Driver, Formula, PaymentMethod } from "@/lib/types";
import { submitBooking } from "./actions";

const EMPTY_DRIVER: Driver = {
  last_name: "",
  first_name: "",
  birth_date: "",
  address: "",
  id_number: "",
  id_issued: "",
  license_number: "",
  license_issued: "",
  phone: "",
};

function localInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function toISO(v: string) {
  const d = new Date(v);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

const STEPS = [
  { label: "Formule", icon: Building2 },
  { label: "Dates", icon: CalendarRange },
  { label: "Véhicule", icon: CarIcon },
  { label: "Conducteur", icon: UserRound },
  { label: "Contrat", icon: PenLine },
];

export function Wizard({
  cars,
  settings,
  busy,
  initial,
}: {
  cars: Car[];
  settings: CompanySettings;
  busy: { car_id: string; start_at: string; end_at: string }[];
  initial: { formula?: string; car?: string; start?: string; end?: string; months?: number; place?: string };
}) {
  const router = useRouter();
  const initialFormula = (["lcd", "lld", "chauffeur"].includes(initial.formula ?? "") ? initial.formula : null) as Formula | null;
  const tomorrow = new Date(Date.now() + 86400000);
  tomorrow.setHours(10, 0, 0, 0);

  const [step, setStep] = useState(initialFormula ? (initial.car ? 1 : 1) : 0);
  const [formula, setFormula] = useState<Formula>(initialFormula ?? "lcd");
  const [start, setStart] = useState(initial.start ?? localInput(tomorrow));
  const [end, setEnd] = useState(initial.end ?? localInput(new Date(tomorrow.getTime() + 3 * 86400000)));
  const [months, setMonths] = useState(initial.months ?? 12);
  const [pickup, setPickup] = useState(initial.place ?? LOCATIONS[0]);
  const [dropoff, setDropoff] = useState(initial.place ?? LOCATIONS[0]);
  const [carId, setCarId] = useState<string | null>(initial.car ?? null);
  const [driver, setDriver] = useState<Driver>(EMPTY_DRIVER);
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [withSecond, setWithSecond] = useState(false);
  const [second, setSecond] = useState<Driver>(EMPTY_DRIVER);
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cash_on_delivery");
  const [signature, setSignature] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const startISO = useMemo(() => toISO(start), [start]);
  const endISO = useMemo(
    () => (formula === "lld" ? addMonths(startISO, months).toISOString() : toISO(end)),
    [formula, startISO, end, months],
  );

  const eligible = cars.filter((c) =>
    formula === "lcd" ? c.allow_lcd && c.price_day > 0 : formula === "lld" ? c.allow_lld && c.price_month > 0 : c.allow_chauffeur,
  );
  const isBusy = (id: string) => busy.some((b) => b.car_id === id && b.start_at < endISO && b.end_at > startISO);
  const car = cars.find((c) => c.id === carId) ?? null;
  const q = car ? quote(car, formula, { start: startISO, end: endISO, months, chauffeurFee: settings.chauffeur_day_fee }) : null;

  const datesValid = formula === "lld" ? !!start : new Date(end) > new Date(start) && new Date(start).getTime() > Date.now() - 3600_000;
  const driverValid =
    driver.last_name && driver.first_name && driver.phone && driver.id_number && /^\S+@\S+\.\S+$/.test(email) && (formula === "chauffeur" || driver.license_number);

  const canNext = [true, datesValid, !!car && !!q?.ok && !isBusy(car.id), !!driverValid, !!signature && accepted][step];

  function next() {
    setError(null);
    if (step === 2 && car && !eligible.some((c) => c.id === car.id)) return setError("Ce véhicule n'est pas proposé dans cette formule.");
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 280, behavior: "smooth" });
  }

  function submit() {
    if (!car || !signature) return;
    setError(null);
    startTransition(async () => {
      const r = await submitBooking({
        formula,
        car_id: car.id,
        start: startISO,
        end: endISO,
        months,
        pickup_location: pickup,
        return_location: formula === "lld" ? pickup : dropoff,
        driver,
        email,
        company,
        second: withSecond ? second : null,
        payment_method: payment,
        notes,
        signature,
        signer_name: `${driver.first_name} ${driver.last_name}`,
        accepted,
      });
      if (r.ok) router.push(`/reservation/${r.ref}?t=${r.token}`);
      else setError(r.error);
    });
  }

  if (!mounted) return <div className="mx-auto min-h-[70vh] max-w-[1360px] px-6 md:px-10" />;

  return (
    <div className="mx-auto max-w-[1360px] px-6 pb-28 md:px-10">
      {/* stepper */}
      <ol className="-mt-px grid grid-cols-5 border-b border-ink/10">
        {STEPS.map((st, i) => {
          const Icon = st.icon;
          const done = i < step;
          return (
            <li key={st.label}>
              <button
                disabled={i > step}
                onClick={() => setStep(i)}
                className={cx("flex w-full items-center gap-3 py-5 text-left transition", i === step ? "text-ink" : done ? "text-ink/60 hover:text-ink" : "text-ink/25")}
              >
                <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center", i === step ? "bg-sun" : done ? "bg-ink text-sun" : "ring-1 ring-ink/15")}>
                  {done ? <Check size={16} /> : <Icon size={16} />}
                </span>
                <span className="eyebrow hidden md:block">{st.label}</span>
              </button>
              <div className={cx("h-[3px] transition-all duration-500", i <= step ? "bg-sun" : "bg-transparent")} />
            </li>
          );
        })}
      </ol>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {step === 0 && (
            <Step title="Quelle formule ?" sub="Choisissez le type de location. Vous pourrez revenir en arrière à tout moment.">
              <div className="grid gap-4 md:grid-cols-3">
                {(Object.keys(FORMULAS) as Formula[]).map((f, i) => (
                  <button
                    key={f}
                    onClick={() => {
                      setFormula(f);
                      setCarId(null);
                    }}
                    className={cx(
                      "group relative flex min-h-64 flex-col p-7 text-left transition duration-300",
                      formula === f ? "bg-ink text-paper" : "bg-bone ring-1 ring-ink/10 hover:ring-ink/40",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cx("display text-5xl", formula === f ? "text-sun" : "text-ink/10")}>0{i + 1}</span>
                      <span className={cx("flex h-7 w-7 items-center justify-center", formula === f ? "bg-sun text-ink" : "ring-1 ring-ink/20")}>
                        {formula === f && <Check size={15} />}
                      </span>
                    </div>
                    <span className="eyebrow mt-auto pt-10 opacity-60">{FORMULAS[f].code}</span>
                    <span className="display-soft mt-2 text-xl">{FORMULAS[f].title}</span>
                    <span className={cx("mt-2 text-sm", formula === f ? "text-paper/60" : "text-ink/55")}>{FORMULAS[f].line}</span>
                  </button>
                ))}
              </div>
            </Step>
          )}

          {step === 1 && (
            <Step
              title={formula === "lld" ? "Début et durée du contrat" : formula === "chauffeur" ? "Votre mise à disposition" : "Quand et où ?"}
              sub={formula === "lld" ? "Le loyer est facturé chaque mois, à date anniversaire." : "Toute journée de 24 h commencée est due."}
            >
              <div className="grid gap-5 md:grid-cols-2">
                <label className="field">
                  <span>{formula === "chauffeur" ? "Lieu de prise en charge" : "Lieu de livraison"}</span>
                  <select className="input" value={pickup} onChange={(e) => setPickup(e.target.value)}>
                    {LOCATIONS.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
                {formula !== "lld" ? (
                  <label className="field">
                    <span>{formula === "chauffeur" ? "Lieu de dépose" : "Lieu de retour"}</span>
                    <select className="input" value={dropoff} onChange={(e) => setDropoff(e.target.value)}>
                      {LOCATIONS.map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <div />
                )}
                <label className="field">
                  <span>{formula === "lld" ? "Date de début" : "Départ"}</span>
                  <input type="datetime-local" className="input" value={start} onChange={(e) => setStart(e.target.value)} />
                </label>
                {formula === "lld" ? (
                  <div className="field">
                    <span>Durée · {months} mois</span>
                    <input type="range" min={3} max={36} step={1} value={months} onChange={(e) => setMonths(Number(e.target.value))} className="mt-4 accent-[#0b0b0c]" />
                    <div className="mt-1 flex justify-between text-xs text-mute">
                      {[3, 12, 24, 36].map((m) => (
                        <button key={m} type="button" onClick={() => setMonths(m)} className={cx(months === m && "font-bold text-ink")}>
                          {m} mois
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <label className="field">
                    <span>Retour</span>
                    <input type="datetime-local" className="input" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
                  </label>
                )}
                {formula === "chauffeur" && (
                  <label className="field md:col-span-2">
                    <span>Programme (vol, adresses, étapes…)</span>
                    <textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex. Arrivée vol AT 205 à 14h10, transfert vers l'hôtel puis dîner à Fès." />
                  </label>
                )}
              </div>
              {!datesValid && <p className="mt-4 text-sm text-bad">La date de retour doit être postérieure au départ.</p>}
            </Step>
          )}

          {step === 2 && (
            <Step title="Choisissez votre véhicule" sub={`${eligible.length} véhicules proposés en ${FORMULAS[formula].title.toLowerCase()}.`}>
              <div className="grid gap-4 md:grid-cols-2">
                {eligible.map((c) => {
                  const unavailable = isBusy(c.id);
                  const cq = quote(c, formula, { start: startISO, end: endISO, months, chauffeurFee: settings.chauffeur_day_fee });
                  const p = fromPrice(c, formula, settings.chauffeur_day_fee);
                  const sel = carId === c.id;
                  return (
                    <button
                      key={c.id}
                      disabled={unavailable}
                      onClick={() => setCarId(c.id)}
                      className={cx(
                        "relative flex flex-col text-left transition",
                        sel ? "bg-bone ring-2 ring-ink" : "bg-bone ring-1 ring-ink/10 hover:ring-ink/40",
                        unavailable && "opacity-40",
                      )}
                    >
                      {sel && (
                        <span className="absolute top-4 right-4 z-10 flex h-7 w-7 items-center justify-center bg-sun">
                          <Check size={15} />
                        </span>
                      )}
                      <div className="px-5 pt-5">
                        <p className="eyebrow text-mute">{c.category}</p>
                        <p className="display-soft mt-1 text-lg">
                          {c.brand} <span className="text-ink/50">{c.model}</span>
                        </p>
                      </div>
                      <div className="aspect-[2/1]">
                        <CarVisual photoId={c.photo_id} body={c.body} alt={`${c.brand} ${c.model}`} />
                      </div>
                      <div className="border-t border-ink/8 px-5 py-4">
                        <CarSpecs car={c} />
                        <div className="mt-3 flex items-end justify-between">
                          <span className="text-xs text-mute">
                            {unavailable ? "Indisponible sur ces dates" : `${num(p.amount)} MAD ${p.unit}`}
                          </span>
                          {!unavailable && cq.ok && (
                            <span className="num">
                              <span className="display-soft text-xl">{num(cq.total)}</span> <span className="text-xs font-semibold text-mute">MAD</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Step>
          )}

          {step === 3 && (
            <Step title="Conducteur" sub="Ces informations figurent sur votre contrat. Elles doivent correspondre à vos documents officiels.">
              <DriverForm value={driver} onChange={setDriver} needLicense={formula !== "chauffeur"} />
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <label className="field">
                  <span>E-mail *</span>
                  <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className="field">
                  <span>Société (facultatif)</span>
                  <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder={formula === "lld" ? "Raison sociale pour la facturation" : ""} />
                </label>
              </div>
              {formula !== "chauffeur" && (
                <div className="mt-10 border-t border-ink/10 pt-8">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" checked={withSecond} onChange={(e) => setWithSecond(e.target.checked)} className="h-5 w-5 accent-[#0b0b0c]" />
                    <span className="display-soft">Ajouter un conducteur additionnel</span>
                  </label>
                  {withSecond && (
                    <div className="mt-6">
                      <DriverForm value={second} onChange={setSecond} needLicense />
                    </div>
                  )}
                </div>
              )}
              {formula !== "chauffeur" && (
                <label className="field mt-8">
                  <span>Remarques (facultatif)</span>
                  <textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Siège bébé, numéro de vol, heure d'arrivée…" />
                </label>
              )}
            </Step>
          )}

          {step === 4 && car && q && (
            <Step title="Votre contrat" sub="Relisez le contrat, choisissez votre mode de paiement et signez. Un lien permanent vers le contrat signé vous sera remis.">
              <div className="bg-paper-2 p-3 md:p-6">
                <ScaledDoc>
                  <ContractDocument
                    s={settings}
                    c={{
                      ref: "PROVISOIRE",
                      formula,
                      car,
                      start_at: startISO,
                      end_at: endISO,
                      months,
                      pickup_location: pickup,
                      return_location: formula === "lld" ? pickup : dropoff,
                      quantity: q.quantity,
                      unit: q.unit,
                      total: q.total,
                      deposit: q.deposit,
                      breakdown: q.breakdown,
                      driver,
                      second: withSecond ? second : null,
                      payment_method: payment,
                      signature,
                      signed_at: signature ? new Date().toISOString() : null,
                      signer_name: `${driver.first_name} ${driver.last_name}`,
                    }}
                  />
                </ScaledDoc>
              </div>

              <div className="mt-10">
                <p className="eyebrow text-mute">Mode de paiement</p>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {(["cash_on_delivery", "card_on_delivery", "transfer"] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => setPayment(m)}
                      className={cx("flex items-center gap-3 p-4 text-left text-sm transition", payment === m ? "bg-ink text-paper" : "bg-bone ring-1 ring-ink/10 hover:ring-ink/40")}
                    >
                      <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", payment === m ? "bg-sun" : "ring-1 ring-ink/30")}>
                        {payment === m && <span className="h-2 w-2 rounded-full bg-ink" />}
                      </span>
                      {PAYMENT_METHODS[m]}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-mute">
                  {payment === "transfer"
                    ? "Les coordonnées bancaires vous seront communiquées avec la confirmation."
                    : "Vous réglez au moment de la remise des clés. Aucune carte n'est demandée en ligne."}
                </p>
              </div>

              <div className="mt-10">
                <p className="eyebrow text-mute">Signature du locataire</p>
                <div className="mt-4">
                  <SignaturePad onChange={setSignature} />
                </div>
                <label className="mt-5 flex cursor-pointer gap-3 text-sm">
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#0b0b0c]" />
                  <span>
                    Je, <b>{driver.first_name} {driver.last_name}</b>, certifie l&apos;exactitude des informations, déclare avoir lu et accepté les conditions
                    générales de location (verso) et les tarifs ci-dessus, et reconnais la valeur de ma signature électronique.
                  </span>
                </label>
              </div>
            </Step>
          )}

          {error && <p className="mt-6 bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}

          <div className="mt-12 flex items-center justify-between border-t border-ink/10 pt-8">
            <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="btn btn-ghost btn-sm disabled:invisible">
              <ArrowLeft size={14} /> <span>Retour</span>
            </button>
            {step < 4 ? (
              <button onClick={next} disabled={!canNext} className="btn btn-ink">
                Continuer <ArrowRight size={16} />
              </button>
            ) : (
              <button onClick={submit} disabled={!canNext || pending} className="btn btn-sun">
                <Lock size={15} /> {pending ? "Envoi…" : "Signer et envoyer"}
              </button>
            )}
          </div>
        </div>

        {/* summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="bg-ink text-paper">
            <div className="px-6 pt-6">
              <p className="eyebrow text-sun">Récapitulatif</p>
              <p className="display-soft mt-3 text-lg">{FORMULAS[formula].title}</p>
            </div>
            {car ? (
              <>
                <div className="aspect-[2/1]">
                  <CarVisual photoId={car.photo_id} body={car.body} alt="" tone="dark" />
                </div>
                <p className="px-6 font-semibold">
                  {car.brand} {car.model}
                </p>
              </>
            ) : (
              <p className="px-6 py-8 text-sm text-paper/40">Aucun véhicule sélectionné</p>
            )}
            <dl className="mt-5 space-y-3 border-t border-white/8 px-6 py-5 text-sm">
              <SumRow k="Départ" v={step >= 1 || initial.start ? date(startISO, true) : "—"} />
              <SumRow k={formula === "lld" ? "Fin" : "Retour"} v={step >= 1 || initial.start ? date(endISO, true) : "—"} />
              <SumRow k="Livraison" v={pickup} />
              {q?.ok && <SumRow k="Tarif" v={q.breakdown} />}
              {q?.ok && q.deposit > 0 && <SumRow k="Caution" v={`${num(q.deposit)} MAD`} />}
            </dl>
            <div className="flex items-end justify-between border-t border-white/8 px-6 py-5">
              <span className="text-sm text-paper/50">{formula === "lld" ? "Total du contrat" : "Total TTC"}</span>
              <span className="num">
                <span className="display text-3xl text-sun">{q?.ok ? num(q.total) : "—"}</span> <span className="text-xs text-paper/50">MAD</span>
              </span>
            </div>
            {formula === "lld" && q?.ok && (
              <p className="border-t border-white/8 px-6 py-4 text-xs text-paper/50">
                Soit {num(q.perUnit)} MAD / mois pendant {q.quantity} mois. Une facture est émise automatiquement chaque mois.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function SumRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-paper/45">{k}</dt>
      <dd className="text-right">{v}</dd>
    </div>
  );
}

function Step({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="reveal">
      <h2 className="display text-3xl md:text-4xl">{title}</h2>
      {sub && <p className="mt-3 max-w-xl text-ink/55">{sub}</p>}
      <div className="mt-10">{children}</div>
    </div>
  );
}

export function DriverForm({ value, onChange, needLicense }: { value: Driver; onChange: (d: Driver) => void; needLicense: boolean }) {
  const f = (k: keyof Driver, label: string, type = "text", required = false) => (
    <label className="field">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <input type={type} className="input" value={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.value })} />
    </label>
  );
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {f("last_name", "Nom", "text", true)}
      {f("first_name", "Prénom", "text", true)}
      {f("phone", "Téléphone", "tel", true)}
      {f("birth_date", "Date de naissance", "date")}
      <div className="md:col-span-2">{f("address", "Adresse")}</div>
      {f("id_number", "CIN ou passeport", "text", true)}
      {f("id_issued", "Délivré le", "date")}
      {f("license_number", "Permis de conduire N°", "text", needLicense)}
      {f("license_issued", "Délivré le", "date")}
    </div>
  );
}
