export type Formula = "lcd" | "lld" | "chauffeur";
export type Ownership = "own" | "partner";
export type BookingStatus = "pending" | "confirmed" | "active" | "returned" | "cancelled";
export type PaymentMethod = "cash_on_delivery" | "card_on_delivery" | "transfer" | "cheque";
export type InspectionPhase = "checkout" | "checkin";

export interface Car {
  id: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  body: string; // sedan | hatch | suv | van | premium
  transmission: string;
  fuel: string;
  seats: number;
  doors: number;
  luggage: number;
  color: string;
  plate: string;
  photo_id: string | null;
  /** Extra public photos, in display order (the cover stays photo_id). */
  gallery: string[];
  description: string;
  is_public: boolean;
  allow_lcd: boolean;
  allow_lld: boolean;
  allow_chauffeur: boolean;
  ownership: Ownership;
  partner_name: string;
  price_day: number;
  price_week: number;
  price_month: number;
  price_chauffeur_day: number;
  deposit: number;
  purchase_price: number;
  down_payment: number;
  installment_amount: number;
  installments_total: number;
  installments_paid: number;
  insurance_company: string;
  insurance_due: string;
  insurance_cost: number;
  mileage: number;
  status: string; // available | maintenance
  created_at: string;
}

export interface Driver {
  last_name: string;
  first_name: string;
  birth_date: string;
  address: string;
  id_number: string;
  id_issued: string;
  license_number: string;
  license_issued: string;
  phone: string;
}

export interface Client extends Driver {
  id: string;
  email: string;
  company: string;
  is_lld: boolean;
  notes: string;
  created_at: string;
}

export interface Booking {
  id: string;
  ref: string;
  token: string;
  formula: Formula;
  car_id: string;
  client_id: string;
  second_driver: Driver | null;
  start_at: string;
  end_at: string;
  months: number;
  pickup_location: string;
  return_location: string;
  unit: string;
  quantity: number;
  total: number;
  deposit: number;
  breakdown: string;
  payment_method: PaymentMethod;
  status: BookingStatus;
  signature: string | null;
  signer_name: string;
  signed_at: string | null;
  signer_meta: string;
  return_condition: "" | "ok" | "damaged";
  notes: string;
  created_at: string;
}

export interface Damage {
  id: string;
  view: "top" | "front" | "side";
  x: number;
  y: number;
  type: "R" | "B" | "C";
  note: string;
}

export interface Inspection {
  id: string;
  booking_id: string;
  phase: InspectionPhase;
  photos: { angle: string; photo_id: string }[];
  damages: Damage[];
  fuel: number;
  km: number;
  washed: boolean;
  condition: "" | "ok" | "damaged";
  notes: string;
  created_at: string;
}

export interface InvoiceLine {
  label: string;
  qty: number;
  unit_price: number; // HT
}

export interface Invoice {
  id: string;
  number: string;
  /** Secret for the customer's read-only invoice link. */
  token: string;
  kind: "rental" | "lld" | "manual";
  booking_id: string | null;
  client_id: string | null;
  client_name: string;
  client_address: string;
  client_ice: string;
  issue_date: string;
  due_date: string;
  period_label: string;
  lines: InvoiceLine[];
  vat_rate: number;
  status: "paid" | "unpaid";
  paid_at: string | null;
  notes: string;
  created_at: string;
}

export interface Payment {
  id: string;
  booking_id: string | null;
  invoice_id: string | null;
  date: string;
  amount: number;
  method: string;
  note: string;
  created_at: string;
}

export interface CompanySettings {
  name: string;
  legal_name: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  phone2: string;
  email: string;
  website: string;
  ice: string;
  rc: string;
  if_number: string;
  patente: string;
  cnss: string;
  capital: string;
  bank_name: string;
  rib: string;
  iban: string;
  vat_rate: number;
  invoice_prefix: string;
  invoice_footer: string;
  payment_terms_days: number;
  default_deposit: number;
  km_per_day: number;
  extra_km_price: number;
  fuel_level_price: number;
  late_hour_price: number;
  chauffeur_day_fee: number;
  /** International format without +, e.g. 212661424198. Empty → derived from phone. */
  whatsapp: string;
  /** Sender for automatic emails, e.g. "Prestige Rent Road <reservations@prestigerentroad.ma>". */
  email_from: string;
  /** Inbox that receives new-booking alerts. Empty → email. */
  notify_email: string;
  emails_enabled: boolean;
  hero_photo_id: string;
  hero_video_url: string;
  /** Opening hours, one line each, shown in the header and footer. */
  hours: string;
}
