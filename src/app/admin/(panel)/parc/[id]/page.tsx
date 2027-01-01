import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Minus, Plus, Trash2 } from "lucide-react";
import { CarArt } from "@/components/CarArt";
import { GalleryField } from "@/components/GalleryField";
import { PhotoField } from "@/components/PhotoField";
import { carRevenue, getCar, listBookings } from "@/lib/repo";
import { carFinance } from "@/lib/finance";
import { date, fullName, mad, num } from "@/lib/format";
import { FORMULAS } from "@/lib/defaults";
import type { Car } from "@/lib/types";
import { deleteCarAction, payInstallment, saveCarAction } from "@/app/admin/actions";
import { Panel, Progress, StatusBadge } from "@/app/admin/ui";

const BLANK: Car = {
  id: "", brand: "", model: "", year: new Date().getFullYear(), category: "Citadine", body: "sedan", transmission: "Manuelle", fuel: "Diesel",
  seats: 5, doors: 5, luggage: 2, color: "", plate: "", photo_id: null, gallery: [], description: "", is_public: true, allow_lcd: true, allow_lld: true,
  allow_chauffeur: false, ownership: "own", partner_name: "", price_day: 0, price_week: 0, price_month: 0, price_chauffeur_day: 0, deposit: 5000,
  purchase_price: 0, down_payment: 0, installment_amount: 0, installments_total: 0, installments_paid: 0, insurance_company: "", insurance_due: "",
  insurance_cost: 0, mileage: 0, status: "available", created_at: "",
};

export default async function CarEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const isNew = id === "nouveau";
  const car = isNew ? BLANK : await getCar(id);
  if (!car) notFound();
  const [rev, bookings] = isNew ? [new Map(), []] : await Promise.all([carRevenue(), listBookings(`WHERE b.car_id = $1`, [id])]);
  const r = rev.get(car.id);
  const f = carFinance(car, r);

  const T = ({ name, label, type = "text", ...rest }: { name: keyof Car; label: string; type?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="field">
      <span>{label}</span>
      <input name={name} type={type} defaultValue={String(car[name] ?? "")} className="input" {...rest} />
    </label>
  );
  const S = ({ name, label, options }: { name: keyof Car; label: string; options: [string, string][] }) => (
    <label className="field">
      <span>{label}</span>
      <select name={name} defaultValue={String(car[name] ?? "")} className="input">
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
  const C = ({ name, label }: { name: keyof Car; label: string }) => (
    <label className="flex items-center gap-3 text-sm">
      <input type="checkbox" name={name} defaultChecked={!!car[name]} className="h-5 w-5 accent-[#0b0b0c]" /> {label}
    </label>
  );

  return (
    <div className="space-y-6">
      <Link href="/admin/parc" className="inline-flex items-center gap-2 text-sm text-mute hover:text-ink">
        <ArrowLeft size={14} /> Parc
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <p className="eyebrow text-mute">{isNew ? "Nouveau véhicule" : `${car.plate} · ${car.ownership === "own" ? "En propre" : car.partner_name || "Partenaire"}`}</p>
          <h1 className="display mt-2 text-3xl md:text-4xl">{isNew ? "Ajouter au parc" : `${car.brand} ${car.model}`}</h1>
        </div>
        {sp.ok && (
          <p className="flex items-center gap-2 bg-ok/10 px-3 py-2 text-sm text-ok">
            <Check size={15} /> Enregistré
          </p>
        )}
      </div>

      {!isNew && car.ownership === "own" && (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <Panel title="Rentabilité & point mort">
            <div className="grid gap-5 md:grid-cols-4">
              <Stat k="Coût total" v={mad(f.totalCost)} s="acquisition + assurance" />
              <Stat k="Encaissé" v={mad(f.revenue)} s={`${r?.rentals ?? 0} location(s)`} />
              <Stat k="Reste à amortir" v={mad(f.remaining)} strong />
              <Stat k="Point mort" v={f.remaining <= 0 ? "Atteint ✓" : f.breakEvenDate ? f.breakEvenDate.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : "—"} s={`rythme ${f.runRateSource} : ${mad(f.monthlyRunRate)}/mois`} />
            </div>
            <div className="mt-5">
              <Progress value={f.progress} tone={f.progress >= 1 ? "ok" : "sun"} />
              <p className="mt-2 text-xs text-mute">{Math.round(f.progress * 100)}% du coût du véhicule couvert par les locations</p>
            </div>
            {f.remaining > 0 && (
              <div className="mt-6 grid gap-px bg-ink/8 md:grid-cols-3">
                <Equiv n={f.daysEquivalent} unit="jours de location" price={car.price_day} />
                <Equiv n={f.weeksEquivalent} unit="semaines de location" price={car.price_week} />
                <Equiv n={f.monthsEquivalent} unit="mois de LLD" price={car.price_month} />
              </div>
            )}
          </Panel>
          <Panel title="Financement">
            <div className="grid grid-cols-2 gap-5">
              <Stat k="Mensualités payées" v={`${car.installments_paid} / ${car.installments_total}`} s={`${f.installmentsLeft} restante(s)`} />
              <Stat k="Reste dû" v={mad(f.debtLeft)} s={`${mad(car.installment_amount)} / mois`} />
              <Stat k="Déjà versé" v={mad(f.paidSoFar)} s={`dont apport ${mad(car.down_payment)}`} />
              <Stat k="Assurance" v={car.insurance_due ? date(car.insurance_due) : "—"} s={`${car.insurance_company || "—"} · ${mad(car.insurance_cost)}`} />
            </div>
            <div className="mt-4"><Progress value={car.installments_total ? car.installments_paid / car.installments_total : 0} /></div>
            <div className="mt-5 flex gap-2">
              <form action={payInstallment.bind(null, car.id, 1)}>
                <button className="btn btn-ink btn-sm" disabled={car.installments_paid >= car.installments_total}><Plus size={14} /> Mensualité payée</button>
              </form>
              <form action={payInstallment.bind(null, car.id, -1)}>
                <button className="btn btn-ghost btn-sm" disabled={car.installments_paid <= 0}><Minus size={14} /> <span>Annuler</span></button>
              </form>
            </div>
            {f.insuranceDaysLeft !== null && f.insuranceDaysLeft < 45 && (
              <p className="mt-4 bg-bad/10 px-3 py-2 text-sm text-bad">Assurance à renouveler dans {f.insuranceDaysLeft} jour(s).</p>
            )}
          </Panel>
        </div>
      )}

      <form action={saveCarAction} className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <input type="hidden" name="id" value={car.id} />
        <div className="space-y-6">
          <Panel title="Photo (site public)">
            <PhotoField name="photo_id" initial={car.photo_id} fallback={<div className="flex h-full items-center justify-center p-8"><CarArt body={car.body} className="w-full max-w-sm" /></div>} />
            <p className="mt-2 text-xs text-mute">
              Photo principale : voiture de trois-quarts avant, fond neutre. Sans photo, une illustration de la silhouette est affichée.
            </p>
          </Panel>
          <Panel title="Galerie (page du véhicule)">
            <GalleryField name="gallery" initial={car.gallery ?? []} />
            <p className="mt-2 text-xs text-mute">Intérieur, coffre, tableau de bord, arrière… Survolez une photo pour changer l&apos;ordre.</p>
          </Panel>
          <Panel title="Visibilité & formules">
            <div className="space-y-3">
              <C name="is_public" label="Visible sur le site" />
              <C name="allow_lcd" label="Proposé en courte durée (LCD)" />
              <C name="allow_lld" label="Proposé en longue durée (LLD)" />
              <C name="allow_chauffeur" label="Proposé avec chauffeur" />
            </div>
            <div className="mt-5">
              <S name="status" label="État" options={[["available", "Actif"], ["maintenance", "En entretien (non réservable)"]]} />
            </div>
          </Panel>
          <Panel title="Propriété (interne)">
            <div className="grid gap-4 md:grid-cols-2">
              <S name="ownership" label="Le véhicule est" options={[["own", "À nous (en propre)"], ["partner", "À un partenaire"]]} />
              <T name="partner_name" label="Nom du partenaire" />
            </div>
            <p className="mt-3 text-xs text-mute">Cette information n&apos;apparaît jamais côté client.</p>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Fiche véhicule">
            <div className="grid gap-4 md:grid-cols-3">
              <T name="brand" label="Marque" required />
              <T name="model" label="Modèle" required />
              <T name="year" label="Année" type="number" />
              <T name="plate" label="Immatriculation" required />
              <T name="color" label="Couleur" />
              <T name="mileage" label="Kilométrage" type="number" />
              <S name="category" label="Catégorie" options={["Économique", "Citadine", "Berline", "SUV", "Premium", "Van", "Utilitaire"].map((x) => [x, x])} />
              <S name="body" label="Silhouette" options={[["sedan", "Berline"], ["hatch", "Citadine"], ["suv", "SUV"], ["van", "Van"]]} />
              <S name="transmission" label="Boîte" options={[["Manuelle", "Manuelle"], ["Automatique", "Automatique"]]} />
              <S name="fuel" label="Carburant" options={["Diesel", "Essence", "Hybride", "Électrique"].map((x) => [x, x])} />
              <T name="seats" label="Places" type="number" />
              <T name="luggage" label="Bagages" type="number" />
            </div>
            <label className="field mt-4">
              <span>Description</span>
              <textarea name="description" defaultValue={car.description} className="input" />
            </label>
          </Panel>
          <Panel title="Tarifs (TTC)">
            <div className="grid gap-4 md:grid-cols-3">
              <T name="price_day" label="Prix / jour" type="number" />
              <T name="price_week" label="Prix / semaine" type="number" />
              <T name="price_month" label="Prix / mois (LLD)" type="number" />
              <T name="price_chauffeur_day" label="Avec chauffeur / jour" type="number" placeholder="vide = jour + forfait" />
              <T name="deposit" label="Caution" type="number" />
            </div>
          </Panel>
          <Panel title="Achat, crédit & assurance (véhicules en propre)">
            <div className="grid gap-4 md:grid-cols-3">
              <T name="purchase_price" label="Prix d'achat" type="number" />
              <T name="down_payment" label="Apport" type="number" />
              <T name="installment_amount" label="Mensualité" type="number" />
              <T name="installments_total" label="Nombre de mensualités" type="number" />
              <T name="installments_paid" label="Mensualités payées" type="number" />
              <div />
              <T name="insurance_company" label="Assureur" />
              <T name="insurance_due" label="Échéance assurance" type="date" />
              <T name="insurance_cost" label="Coût assurance / an" type="number" />
            </div>
          </Panel>
          <div className="flex items-center justify-between">
            <button className="btn btn-ink">{isNew ? "Ajouter le véhicule" : "Enregistrer"}</button>
          </div>
        </div>
      </form>

      {!isNew && (
        <>
          <Panel title={`Historique · ${bookings.length} contrat(s)`}>
            {bookings.length === 0 ? (
              <p className="text-sm text-mute">Aucune location pour l&apos;instant.</p>
            ) : (
              <ul className="-my-2 divide-y divide-ink/6 text-sm">
                {bookings.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/reservations/${b.id}`} className="flex items-center gap-4 py-2.5 hover:underline">
                      <span className="w-28 font-semibold">{b.ref}</span>
                      <span className="tag bg-ink/6">{FORMULAS[b.formula].code}</span>
                      <span className="flex-1">{fullName(b)}</span>
                      <span className="text-xs text-mute">{date(b.start_at)} → {date(b.end_at)}</span>
                      <span className="num w-24 text-right">{num(b.paid)} / {num(b.total)}</span>
                      <StatusBadge status={b.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <form action={deleteCarAction.bind(null, car.id)}>
            <button className="flex items-center gap-2 text-sm text-bad hover:underline">
              <Trash2 size={14} /> Retirer ce véhicule du parc
            </button>
          </form>
        </>
      )}
    </div>
  );
}

function Stat({ k, v, s, strong }: { k: string; v: React.ReactNode; s?: string; strong?: boolean }) {
  return (
    <div>
      <p className="text-xs text-mute">{k}</p>
      <p className={`display-soft num mt-1 ${strong ? "text-2xl" : "text-xl"}`}>{v}</p>
      {s && <p className="mt-0.5 text-xs text-mute">{s}</p>}
    </div>
  );
}

function Equiv({ n, unit, price }: { n: number | null; unit: string; price: number }) {
  return (
    <div className="bg-bone p-4">
      <p className="display text-2xl num">{n ?? "—"}</p>
      <p className="text-xs text-mute">
        {unit} {price ? `à ${num(price)} MAD` : "(tarif non défini)"}
      </p>
    </div>
  );
}
