"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import {
  addClientLogo,
  addPayment,
  createBooking,
  createInvoice,
  deleteCar,
  deleteClientLogo,
  deleteInvoice,
  deletePayment,
  ensureLLDSchedule,
  getBooking,
  getBookingByRef,
  getCar,
  getSettings,
  invoiceFromBooking,
  patchBooking,
  getInvoice,
  recordLLDPayment,
  saveCar,
  saveClient,
  saveInspection,
  savePhoto,
  saveSettings,
  setInvoicePaid,
  upsertClient,
} from "@/lib/repo";
import { addMonths, quote } from "@/lib/pricing";
import type { BookingStatus, Car, CompanySettings, Damage, Driver, Formula, InspectionPhase, InvoiceLine, PaymentMethod } from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { after } from "next/server";
import { sendMail, siteUrl } from "@/lib/mail";
import { renderEmail } from "@/lib/email-layout";
import { notifyBookingConfirmed, notifyInvoice } from "@/lib/notify";

/** Run a notification after the response; failures are logged, never shown to the admin as errors. */
async function later(task: (base: string) => Promise<unknown>) {
  const base = await siteUrl();
  after(() => task(base).catch((e) => console.error("[notify]", e)));
}

/** Receipts only for payments received recently: back-filling old LLD payments must not e-mail the client. */
function isRecent(dateISO: string) {
  return Date.now() - new Date(dateISO).getTime() < 7 * 86400000;
}

/** One receipt per settled instalment, but never a flood: a large lump sum settles many months at once. */
async function receiptsFor(invoiceIds: string[]) {
  if (!invoiceIds.length || invoiceIds.length > 3) return;
  await later(async (base) => {
    for (const i of invoiceIds) await notifyInvoice(i, base, "invoice_paid");
  });
}

async function guard() {
  const c = await cookies();
  if (!(await verifySession(c.get(SESSION_COOKIE)?.value))) throw new Error("Non autorisé");
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => {
  const v = Number(String(f.get(k) ?? "").replace(/\s/g, "").replace(",", "."));
  return isFinite(v) ? v : 0;
};
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";

export async function logout() {
  const c = await cookies();
  c.delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/* ───── photos ───── */

export async function uploadPhoto(dataUrl: string) {
  await guard();
  return savePhoto(dataUrl);
}

/* ───── bookings ───── */

export async function setBookingStatus(id: string, status: BookingStatus) {
  await guard();
  await patchBooking(id, { status });
  if (status === "confirmed" || status === "active") await ensureLLDSchedule(id);
  if (status === "confirmed") await later((base) => notifyBookingConfirmed(id, base));
  revalidatePath("/admin", "layout");
}

export async function recordPayment(bookingId: string, form: FormData) {
  await guard();
  const b = await getBooking(bookingId);
  if (!b) return;
  const amount = n(form, "amount");
  if (amount <= 0) return;
  const date = str(form, "date") || new Date().toISOString().slice(0, 10);
  const method = str(form, "method");
  const note = str(form, "note");
  if (b.formula === "lld") {
    await ensureLLDSchedule(bookingId);
    const paidIds = await recordLLDPayment(bookingId, amount, date, method, note);
    if (isRecent(date)) await receiptsFor(paidIds);
  } else {
    await addPayment({ booking_id: bookingId, invoice_id: null, date, amount, method, note });
  }
  revalidatePath("/admin", "layout");
}

export async function markFullyPaid(bookingId: string) {
  await guard();
  const b = await getBooking(bookingId);
  if (!b) return;
  const left = Number(b.total) - Number(b.paid);
  if (left > 0) {
    if (b.formula === "lld") await receiptsFor(await recordLLDPayment(bookingId, left, new Date().toISOString().slice(0, 10), b.payment_method, "Solde"));
    else await addPayment({ booking_id: bookingId, invoice_id: null, date: new Date().toISOString().slice(0, 10), amount: left, method: b.payment_method, note: "Solde" });
  }
  revalidatePath("/admin", "layout");
}

export async function removePayment(id: string) {
  await guard();
  await deletePayment(id);
  revalidatePath("/admin", "layout");
}

export async function saveBookingNotes(id: string, form: FormData) {
  await guard();
  await patchBooking(id, { notes: str(form, "notes"), payment_method: str(form, "payment_method") as PaymentMethod });
  revalidatePath("/admin", "layout");
}

/** Contract created at the counter (or an existing LLD client imported from paper). */
export async function createCounterBooking(form: FormData) {
  await guard();
  const formula = str(form, "formula") as Formula;
  const car = await getCar(str(form, "car_id"));
  if (!car) throw new Error("Véhicule introuvable");
  const s = await getSettings();
  const start = new Date(str(form, "start"));
  const months = Math.max(1, Math.round(n(form, "months") || 12));
  const end = formula === "lld" ? addMonths(start.toISOString(), months) : new Date(str(form, "end"));
  const q = quote(car, formula, { start: start.toISOString(), end: end.toISOString(), months, chauffeurFee: s.chauffeur_day_fee });
  const total = n(form, "total_override") > 0 ? n(form, "total_override") * (formula === "lld" ? months : 1) : q.total;
  const driver: Driver = {
    last_name: str(form, "last_name"),
    first_name: str(form, "first_name"),
    birth_date: str(form, "birth_date"),
    address: str(form, "address"),
    id_number: str(form, "id_number"),
    id_issued: str(form, "id_issued"),
    license_number: str(form, "license_number"),
    license_issued: str(form, "license_issued"),
    phone: str(form, "phone"),
  };
  const clientId = str(form, "client_id") || (await upsertClient({ ...driver, email: str(form, "email"), company: str(form, "company") }, { lld: formula === "lld" }));
  if (formula === "lld") await saveClient(clientId, { is_lld: true });
  const { ref } = await createBooking({
    formula,
    car_id: car.id,
    client_id: clientId,
    second_driver: null,
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    months: formula === "lld" ? months : 0,
    pickup_location: str(form, "pickup") || "Agence",
    return_location: str(form, "pickup") || "Agence",
    unit: q.unit,
    quantity: q.quantity,
    total,
    deposit: q.deposit,
    breakdown: n(form, "total_override") > 0 ? `${n(form, "total_override")} MAD × ${formula === "lld" ? `${months} mois` : "forfait"}` : q.breakdown,
    payment_method: (str(form, "payment_method") || "cash_on_delivery") as PaymentMethod,
    status: (str(form, "status") || "confirmed") as BookingStatus,
    signature: null,
    signer_name: "",
    signed_at: null,
    signer_meta: "",
    return_condition: "",
    notes: str(form, "notes"),
  });
  const b = await getBookingByRef(ref);
  if (b && b.status !== "pending") await ensureLLDSchedule(b.id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/reservations/${b!.id}`);
}

/* ───── inspections ───── */

export async function saveInspectionAction(input: {
  booking_id: string;
  phase: InspectionPhase;
  photos: { angle: string; photo_id: string }[];
  damages: Damage[];
  fuel: number;
  km: number;
  washed: boolean;
  condition: "" | "ok" | "damaged";
  notes: string;
  finalize: boolean;
}) {
  await guard();
  const b = await getBooking(input.booking_id);
  if (!b) throw new Error("Réservation introuvable");
  const { finalize, ...rest } = input;
  await saveInspection({ ...rest, fuel: Math.round(rest.fuel), km: Math.round(rest.km) });
  if (finalize) {
    if (input.phase === "checkout") {
      await patchBooking(b.id, { status: "active" });
      await ensureLLDSchedule(b.id);
    } else {
      await patchBooking(b.id, { status: "returned", return_condition: input.condition });
    }
    if (input.km) await saveCar({ id: b.car_id, mileage: Math.round(input.km) });
  }
  revalidatePath("/admin", "layout");
}

/* ───── fleet ───── */

function parseIds(raw: string): string[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string" && /^ph_[a-z0-9]+$/.test(x)).slice(0, 24) : [];
  } catch {
    return [];
  }
}

export async function saveCarAction(form: FormData) {
  await guard();
  const id = str(form, "id") || undefined;
  const photo = str(form, "photo_id");
  const car: Partial<Car> = {
    id,
    brand: str(form, "brand"),
    model: str(form, "model"),
    year: n(form, "year") || new Date().getFullYear(),
    category: str(form, "category"),
    body: str(form, "body") || "sedan",
    transmission: str(form, "transmission"),
    fuel: str(form, "fuel"),
    seats: n(form, "seats") || 5,
    doors: n(form, "doors") || 5,
    luggage: n(form, "luggage") || 2,
    color: str(form, "color"),
    plate: str(form, "plate"),
    photo_id: photo || null,
    gallery: parseIds(str(form, "gallery")),
    description: str(form, "description"),
    is_public: bool(form, "is_public"),
    allow_lcd: bool(form, "allow_lcd"),
    allow_lld: bool(form, "allow_lld"),
    allow_chauffeur: bool(form, "allow_chauffeur"),
    ownership: str(form, "ownership") === "partner" ? "partner" : "own",
    partner_name: str(form, "partner_name"),
    price_day: n(form, "price_day"),
    price_week: n(form, "price_week"),
    price_month: n(form, "price_month"),
    price_chauffeur_day: n(form, "price_chauffeur_day"),
    deposit: n(form, "deposit"),
    purchase_price: n(form, "purchase_price"),
    down_payment: n(form, "down_payment"),
    installment_amount: n(form, "installment_amount"),
    installments_total: Math.round(n(form, "installments_total")),
    installments_paid: Math.round(n(form, "installments_paid")),
    insurance_company: str(form, "insurance_company"),
    insurance_due: str(form, "insurance_due"),
    insurance_cost: n(form, "insurance_cost"),
    mileage: Math.round(n(form, "mileage")),
    status: str(form, "status") || "available",
  };
  const saved = await saveCar(car);
  revalidatePath("/", "layout");
  redirect(`/admin/parc/${saved}?ok=1`);
}

export async function deleteCarAction(id: string) {
  await guard();
  await deleteCar(id);
  revalidatePath("/", "layout");
  redirect("/admin/parc");
}

export async function payInstallment(carId: string, delta: number) {
  await guard();
  const car = await getCar(carId);
  if (!car) return;
  const next = Math.min(car.installments_total, Math.max(0, car.installments_paid + delta));
  await saveCar({ id: carId, installments_paid: next });
  revalidatePath("/admin", "layout");
}

/* ───── clients ───── */

export async function saveClientAction(id: string, form: FormData) {
  await guard();
  await saveClient(id, {
    last_name: str(form, "last_name"),
    first_name: str(form, "first_name"),
    email: str(form, "email"),
    phone: str(form, "phone"),
    birth_date: str(form, "birth_date"),
    address: str(form, "address"),
    id_number: str(form, "id_number"),
    id_issued: str(form, "id_issued"),
    license_number: str(form, "license_number"),
    license_issued: str(form, "license_issued"),
    company: str(form, "company"),
    is_lld: bool(form, "is_lld"),
    notes: str(form, "notes"),
  });
  revalidatePath("/admin", "layout");
}

/* ───── invoices ───── */

export async function invoiceFromBookingAction(bookingId: string) {
  await guard();
  const b = await getBooking(bookingId);
  if (b?.formula === "lld") {
    await ensureLLDSchedule(bookingId);
    revalidatePath("/admin", "layout");
    redirect(`/admin/reservations/${bookingId}#echeancier`);
  }
  const id = await invoiceFromBooking(bookingId);
  revalidatePath("/admin", "layout");
  redirect(`/admin/factures/${id}`);
}

export async function createManualInvoice(form: FormData) {
  await guard();
  const s = await getSettings();
  const labels = form.getAll("label").map(String);
  const qtys = form.getAll("qty").map((v) => Number(v) || 0);
  const prices = form.getAll("unit_price").map((v) => Number(String(v).replace(",", ".")) || 0);
  const lines: InvoiceLine[] = labels.map((label, i) => ({ label, qty: qtys[i], unit_price: prices[i] })).filter((l) => l.label && l.qty);
  const id = await createInvoice({
    kind: "manual",
    booking_id: str(form, "booking_id") || null,
    client_id: str(form, "client_id") || null,
    client_name: str(form, "client_name"),
    client_address: str(form, "client_address"),
    client_ice: str(form, "client_ice"),
    issue_date: str(form, "issue_date") || new Date().toISOString().slice(0, 10),
    due_date: str(form, "due_date") || new Date(Date.now() + s.payment_terms_days * 86400000).toISOString().slice(0, 10),
    period_label: str(form, "period_label"),
    lines,
    vat_rate: form.has("vat_rate") ? n(form, "vat_rate") : s.vat_rate,
    notes: str(form, "notes"),
  });
  revalidatePath("/admin", "layout");
  redirect(`/admin/factures/${id}`);
}

export async function setInvoicePaidAction(id: string, paid: boolean, method = "") {
  await guard();
  await setInvoicePaid(id, paid, { method });
  if (paid) await later((base) => notifyInvoice(id, base, "invoice_paid"));
  revalidatePath("/admin", "layout");
}

/** Manual "send to client" from the invoice page: always sends a fresh copy. */
export async function emailInvoiceAction(id: string) {
  await guard();
  const inv = await getInvoice(id);
  if (!inv) return;
  const base = await siteUrl();
  await notifyInvoice(id, base, inv.status === "paid" ? "invoice_paid" : "invoice_due", { force: true });
  revalidatePath(`/admin/factures/${id}`);
}

export async function deleteInvoiceAction(id: string) {
  await guard();
  await deleteInvoice(id);
  revalidatePath("/admin", "layout");
  redirect("/admin/factures");
}

/* ───── settings ───── */

export async function saveSettingsAction(form: FormData) {
  await guard();
  const current = await getSettings();
  const next = { ...current } as Record<string, unknown>;
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof CompanySettings)[]) {
    if (!form.has(k)) continue;
    const kind = typeof DEFAULT_SETTINGS[k];
    // Checkboxes are paired with a hidden "0" input so an unchecked box is still submitted.
    next[k] = kind === "number" ? n(form, k) : kind === "boolean" ? form.getAll(k).includes("1") : str(form, k);
  }
  await saveSettings(next as unknown as CompanySettings);
  revalidatePath("/", "layout");
  redirect(str(form, "_scope") === "invoices" ? "/admin/factures/parametres?ok=1" : "/admin/parametres?ok=1");
}

export async function sendTestEmailAction() {
  await guard();
  const s = await getSettings();
  const to = s.notify_email || s.email;
  const base = await siteUrl();
  const { html, text } = renderEmail(s, base, {
    eyebrow: "Test",
    title: "Les e-mails fonctionnent",
    intro: "Si vous lisez ce message, l'envoi automatique est correctement configuré. Voici à quoi ressemblent les e-mails reçus par vos clients.",
    rows: [
      ["Expéditeur", s.email_from],
      ["Destinataire", to],
    ],
    cta: { label: "Ouvrir le site", href: base },
  });
  const r = await sendMail({ key: `test:${Date.now()}`, kind: "test", to, subject: "Test — e-mails Prestige Rent Road", html, text, from: s.email_from });
  redirect(`/admin/parametres?mail=${r}#emails`);
}

export async function addClientLogoAction(name: string, dataUrl: string) {
  await guard();
  const photo = await savePhoto(dataUrl);
  await addClientLogo(name || "Client", photo);
  revalidatePath("/", "layout");
}

export async function deleteClientLogoAction(id: string) {
  await guard();
  await deleteClientLogo(id);
  revalidatePath("/", "layout");
}
