import type { CompanySettings } from "./types";

export const DEFAULT_SETTINGS: CompanySettings = {
  name: "Prestige Rent Road",
  legal_name: "PRESTIGE RENT ROAD SARL",
  tagline: "Car Rental Agency",
  address: "N5 BIS Bir Anzarane, Hay Saada",
  city: "Meknès",
  phone: "06 61 42 41 98",
  phone2: "",
  email: "contact@prestigerentroad.ma",
  website: "prestigerentroad.ma",
  ice: "",
  rc: "",
  if_number: "",
  patente: "",
  cnss: "",
  capital: "",
  bank_name: "",
  rib: "",
  iban: "",
  vat_rate: 20,
  invoice_prefix: "FAC",
  invoice_footer: "Merci pour votre confiance. Tout retard de paiement entraîne des pénalités conformément à la loi 32-10.",
  payment_terms_days: 15,
  default_deposit: 5000,
  km_per_day: 300,
  extra_km_price: 2,
  fuel_level_price: 150,
  late_hour_price: 100,
  chauffeur_day_fee: 450,
  whatsapp: "212661424198",
  email_from: "Prestige Rent Road <onboarding@resend.dev>",
  notify_email: "",
  emails_enabled: true,
  hero_photo_id: "",
  hero_video_url: "",
  hours: "Lun – Sam : 8h30 – 20h\nDimanche : sur rendez-vous",
};

export const FORMULAS = {
  lcd: {
    code: "LCD",
    title: "Location courte durée",
    short: "Courte durée",
    line: "De 1 jour à quelques semaines. Tarif dégressif à la semaine.",
  },
  lld: {
    code: "LLD",
    title: "Location longue durée",
    short: "Longue durée",
    line: "De 3 à 36 mois. Un loyer mensuel fixe, facturé chaque mois.",
  },
  chauffeur: {
    code: "VTC",
    title: "Location avec chauffeur",
    short: "Avec chauffeur",
    line: "Transferts, événements, voyages d'affaires. Un chauffeur dédié.",
  },
} as const;

export const PAYMENT_METHODS: Record<string, string> = {
  cash_on_delivery: "Espèces à la livraison",
  card_on_delivery: "Carte bancaire à la livraison",
  transfer: "Virement bancaire",
  cheque: "Chèque",
};

export const STATUS_LABELS: Record<string, string> = {
  pending: "Nouvelle demande",
  confirmed: "Confirmée",
  active: "En location",
  returned: "Restituée",
  cancelled: "Annulée",
};

export const LOCATIONS = [
  "Agence Meknès — Hay Saada",
  "Gare ONCF Meknès",
  "Aéroport Fès-Saïss",
  "Livraison à domicile (Meknès)",
  "Fès — centre-ville",
];

export const ANGLES = [
  { key: "front", label: "Avant" },
  { key: "front_right", label: "Avant droit" },
  { key: "right", label: "Côté droit" },
  { key: "rear_right", label: "Arrière droit" },
  { key: "rear", label: "Arrière" },
  { key: "rear_left", label: "Arrière gauche" },
  { key: "left", label: "Côté gauche" },
  { key: "front_left", label: "Avant gauche" },
];

export const EXTRA_SHOTS = [
  { key: "interior", label: "Intérieur" },
  { key: "dashboard", label: "Compteur / carburant" },
];
