import { Check } from "lucide-react";
import { saveSettingsAction } from "@/app/admin/actions";
import type { CompanySettings } from "@/lib/types";
import { Panel } from "@/app/admin/ui";

type Field = [keyof CompanySettings, string, string?];

const COMPANY: Field[] = [
  ["name", "Nom commercial"],
  ["legal_name", "Raison sociale"],
  ["address", "Adresse"],
  ["city", "Ville"],
  ["phone", "Téléphone"],
  ["phone2", "Téléphone 2"],
  ["email", "E-mail"],
  ["website", "Site web"],
];
const LEGAL: Field[] = [
  ["ice", "ICE"],
  ["rc", "Registre de commerce (RC)"],
  ["if_number", "Identifiant fiscal (IF)"],
  ["patente", "Patente / Taxe professionnelle"],
  ["cnss", "CNSS"],
  ["capital", "Capital social", "ex. 100 000 MAD"],
];
const BANK: Field[] = [
  ["bank_name", "Banque"],
  ["rib", "RIB (24 chiffres)"],
  ["iban", "IBAN / SWIFT"],
];
const INVOICE: Field[] = [
  ["invoice_prefix", "Préfixe des factures", "FAC"],
  ["vat_rate", "TVA (%)"],
  ["payment_terms_days", "Délai de paiement (jours)"],
];
const RULES: Field[] = [
  ["default_deposit", "Caution par défaut (MAD)"],
  ["km_per_day", "Kilométrage inclus / jour"],
  ["extra_km_price", "Prix km supplémentaire (MAD)"],
  ["fuel_level_price", "Carburant manquant / palier (MAD)"],
  ["late_hour_price", "Retard / heure (MAD)"],
  ["chauffeur_day_fee", "Forfait chauffeur / jour (MAD)"],
];

function Fields({ s, fields }: { s: CompanySettings; fields: Field[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields.map(([k, label, ph]) => (
        <label key={k} className="field">
          <span>{label}</span>
          <input name={k} defaultValue={String(s[k] ?? "")} placeholder={ph} className="input h-10" type={typeof s[k] === "number" ? "number" : "text"} step="any" />
        </label>
      ))}
    </div>
  );
}

export function SettingsForm({ s, ok, scope }: { s: CompanySettings; ok?: boolean; scope: "invoices" | "all" }) {
  return (
    <form action={saveSettingsAction} className="space-y-6">
      {ok && (
        <p className="flex items-center gap-2 bg-ok/10 px-4 py-3 text-sm text-ok">
          <Check size={15} /> Paramètres enregistrés.
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Société">
          <Fields s={s} fields={COMPANY} />
        </Panel>
        <Panel title="Identifiants légaux (mentions obligatoires)">
          <Fields s={s} fields={LEGAL} />
        </Panel>
        <Panel title="Coordonnées bancaires">
          <Fields s={s} fields={BANK} />
        </Panel>
        <Panel title="Facturation">
          <Fields s={s} fields={INVOICE} />
          <label className="field mt-4">
            <span>Pied de facture</span>
            <textarea name="invoice_footer" defaultValue={s.invoice_footer} className="input min-h-16" />
          </label>
        </Panel>
        {scope === "all" && (
          <Panel title="Règles du contrat (conditions générales)" className="xl:col-span-2">
            <Fields s={s} fields={RULES} />
            <p className="mt-3 text-xs text-mute">Ces valeurs sont reprises automatiquement dans les articles du contrat de location.</p>
          </Panel>
        )}
      </div>
      <input type="hidden" name="_scope" value={scope} />
      <button className="btn btn-ink">Enregistrer</button>
    </form>
  );
}
