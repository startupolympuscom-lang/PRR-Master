import { listCars, listClients } from "@/lib/repo";
import { FORMULAS, LOCATIONS, PAYMENT_METHODS, STATUS_LABELS } from "@/lib/defaults";
import { fullName } from "@/lib/format";
import { createCounterBooking } from "@/app/admin/actions";
import { PageHead, Panel } from "@/app/admin/ui";

export default async function NewBooking({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const sp = await searchParams;
  const [cars, clients] = await Promise.all([listCars(), listClients()]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-6">
      <PageHead eyebrow="Comptoir · import papier" title="Nouveau contrat" />
      <p className="max-w-2xl text-sm text-ink/60">
        Pour un client venu à l&apos;agence, ou pour reprendre un contrat LLD existant signé sur papier : choisissez une date de début passée, l&apos;échéancier
        mensuel sera généré depuis cette date, puis enregistrez les paiements déjà reçus sur la fiche.
      </p>
      <form action={createCounterBooking} className="grid gap-6 xl:grid-cols-2">
        <Panel title="Contrat">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="field">
              <span>Formule</span>
              <select name="formula" className="input" defaultValue="lld">
                {Object.entries(FORMULAS).map(([k, f]) => (
                  <option key={k} value={k}>{f.title}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Véhicule</span>
              <select name="car_id" className="input" required>
                {cars.filter((c) => c.status !== "retired").map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brand} {c.model} · {c.plate}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Début</span>
              <input name="start" type="datetime-local" className="input" required defaultValue={`${today}T10:00`} />
            </label>
            <label className="field">
              <span>Fin (LCD / chauffeur)</span>
              <input name="end" type="datetime-local" className="input" />
            </label>
            <label className="field">
              <span>Durée LLD (mois)</span>
              <input name="months" type="number" min={1} max={60} defaultValue={12} className="input" />
            </label>
            <label className="field">
              <span>Tarif négocié (MAD / mois ou forfait)</span>
              <input name="total_override" type="number" min={0} className="input" placeholder="Laisser vide = tarif du parc" />
            </label>
            <label className="field">
              <span>Lieu</span>
              <select name="pickup" className="input">
                {LOCATIONS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Paiement</span>
              <select name="payment_method" className="input" defaultValue="transfer">
                {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Statut</span>
              <select name="status" className="input" defaultValue="active">
                {["confirmed", "active", "returned"].map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </label>
            <label className="field md:col-span-2">
              <span>Notes</span>
              <textarea name="notes" className="input" />
            </label>
          </div>
        </Panel>
        <Panel title="Client">
          <label className="field">
            <span>Client existant</span>
            <select name="client_id" className="input" defaultValue={sp.client ?? ""}>
              <option value="">— Nouveau client (remplir ci-dessous) —</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {fullName(c)} {c.company ? `· ${c.company}` : ""} · {c.phone}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-6 grid gap-4 border-t border-ink/8 pt-6 md:grid-cols-2">
            {[
              ["last_name", "Nom"],
              ["first_name", "Prénom"],
              ["phone", "Téléphone"],
              ["email", "E-mail"],
              ["company", "Société"],
              ["address", "Adresse"],
              ["id_number", "CIN / passeport"],
              ["license_number", "Permis N°"],
            ].map(([k, l]) => (
              <label key={k} className="field">
                <span>{l}</span>
                <input name={k} className="input" />
              </label>
            ))}
            <label className="field">
              <span>Date de naissance</span>
              <input name="birth_date" type="date" className="input" />
            </label>
          </div>
        </Panel>
        <div className="xl:col-span-2">
          <button className="btn btn-ink">Créer le contrat</button>
        </div>
      </form>
    </div>
  );
}
