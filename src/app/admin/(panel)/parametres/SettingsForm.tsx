import { Check } from "lucide-react";
import { saveSettingsAction } from "@/app/admin/actions";
import type { CompanySettings } from "@/lib/types";
import { Panel } from "@/app/admin/ui";
import { PhotoField } from "@/components/PhotoField";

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
const CONTACT: Field[] = [
  ["whatsapp", "Numéro WhatsApp", "212661424198 ou 06 61 42 41 98"],
  ["notify_email", "Alertes nouvelles réservations → e-mail", "vide = e-mail de la société"],
  ["email_from", "Expéditeur des e-mails", "Prestige Rent Road <reservations@votre-domaine.ma>"],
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

export function SettingsForm({
  s,
  ok,
  scope,
  mailReady = false,
}: {
  s: CompanySettings;
  ok?: boolean;
  scope: "invoices" | "all";
  mailReady?: boolean;
}) {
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
          {scope === "all" && (
            <label className="field mt-4">
              <span>Horaires d&apos;ouverture (une ligne par créneau)</span>
              <textarea name="hours" defaultValue={s.hours} className="input min-h-20" />
            </label>
          )}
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
          <Panel title="WhatsApp & e-mails automatiques">
            <Fields s={s} fields={CONTACT} />
            <label className="mt-4 flex items-center gap-2.5 text-sm">
              <input type="hidden" name="emails_enabled" value="0" />
              <input type="checkbox" name="emails_enabled" value="1" defaultChecked={s.emails_enabled} className="h-4 w-4 accent-ink" />
              Envoyer les e-mails automatiques (confirmation, rappels J-1, factures)
            </label>
            <p className={`mt-3 text-xs ${mailReady ? "text-ok" : "text-bad"}`}>
              {mailReady
                ? "Service d'envoi Resend configuré."
                : "Service d'envoi non configuré : ajoutez RESEND_API_KEY dans les variables d'environnement de l'hébergeur."}
            </p>
            <p className="mt-1 text-xs text-mute">
              L&apos;expéditeur doit utiliser un domaine vérifié dans Resend. Avec l&apos;adresse de test onboarding@resend.dev, Resend
              n&apos;envoie qu&apos;à l&apos;adresse du compte Resend.
            </p>
          </Panel>
        )}
        {scope === "all" && (
          <Panel title="Accueil du site (photo ou vidéo)">
            <PhotoField
              name="hero_photo_id"
              initial={s.hero_photo_id || null}
              fallback={<div className="flex h-full items-center justify-center text-sm text-mute">Illustration par défaut</div>}
            />
            <label className="field mt-4">
              <span>Vidéo d&apos;accueil (lien .mp4, optionnel)</span>
              <input name="hero_video_url" defaultValue={s.hero_video_url} placeholder="https://…/prestige.mp4" className="input h-10" />
            </label>
            <p className="mt-2 text-xs text-mute">
              Vidéo courte (10–20 s), sans son, 1920×1080, moins de 15 Mo. La photo sert d&apos;image d&apos;attente et de repli sur mobile.
            </p>
          </Panel>
        )}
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
