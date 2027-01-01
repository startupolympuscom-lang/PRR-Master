import "server-only";
import { insert, one, query, uid, update } from "./db";
import { DEFAULT_SETTINGS } from "./defaults";
import { addMonths } from "./pricing";
import { monthLabel } from "./format";
import type {
  Booking,
  Car,
  Client,
  CompanySettings,
  Driver,
  Inspection,
  InspectionPhase,
  Invoice,
  InvoiceLine,
  Payment,
} from "./types";

const now = () => new Date().toISOString();

/* ───────────── settings ───────────── */

export async function getSettings(): Promise<CompanySettings> {
  const row = await one<{ value: CompanySettings }>(`SELECT value FROM settings WHERE key = 'company'`);
  return { ...DEFAULT_SETTINGS, ...(row?.value ?? {}) };
}

export async function saveSettings(s: CompanySettings) {
  await query(
    `INSERT INTO settings (key, value) VALUES ('company', $1::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify(s)],
  );
}

/* ───────────── photos ───────────── */

export async function savePhoto(dataUrl: string) {
  const m = /^data:([\w/+.-]+);base64,(.+)$/.exec(dataUrl);
  if (!m) throw new Error("Image invalide");
  if (m[2].length > 12_000_000) throw new Error("Image trop lourde");
  const id = uid("ph_");
  await insert("photos", { id, mime: m[1], data: m[2], created_at: now() });
  return id;
}

export async function getPhoto(id: string) {
  return one<{ mime: string; data: string }>(`SELECT mime, data FROM photos WHERE id = $1`, [id]);
}

export async function deletePhoto(id: string | null | undefined) {
  if (id) await query(`DELETE FROM photos WHERE id = $1`, [id]);
}

/* ───────────── cars ───────────── */

export async function listCars(opts: { publicOnly?: boolean } = {}) {
  return query<Car>(
    `SELECT * FROM cars ${opts.publicOnly ? "WHERE is_public = true AND status <> 'retired'" : ""} ORDER BY price_day ASC, brand ASC`,
  );
}

export async function getCar(id: string) {
  return one<Car>(`SELECT * FROM cars WHERE id = $1`, [id]);
}

export async function saveCar(car: Partial<Car> & { id?: string }) {
  if (car.id) {
    const { id, ...patch } = car;
    delete (patch as Partial<Car>).created_at;
    await update("cars", id, patch as Record<string, unknown>);
    return id;
  }
  const id = uid("car_");
  await insert("cars", { ...car, id, created_at: now() });
  return id;
}

export async function deleteCar(id: string) {
  const used = await one<{ n: number }>(`SELECT count(*)::int AS n FROM bookings WHERE car_id = $1`, [id]);
  if (Number(used?.n) > 0) {
    await update("cars", id, { status: "retired", is_public: false });
    return "retired";
  }
  const car = await getCar(id);
  await deletePhoto(car?.photo_id);
  await query(`DELETE FROM cars WHERE id = $1`, [id]);
  return "deleted";
}

/** Cars that are busy (confirmed/active bookings) on the requested window. */
export async function busyCarIds(start: string, end: string) {
  const rows = await query<{ car_id: string }>(
    `SELECT DISTINCT car_id FROM bookings WHERE status IN ('confirmed','active') AND start_at < $2 AND end_at > $1`,
    [start, end],
  );
  return new Set(rows.map((r) => r.car_id));
}

/* ───────────── clients ───────────── */

export async function listClients() {
  return query<Client & { bookings: number; lld_active: number; balance: number }>(
    `SELECT c.*,
       (SELECT count(*)::int FROM bookings b WHERE b.client_id = c.id) AS bookings,
       (SELECT count(*)::int FROM bookings b WHERE b.client_id = c.id AND b.formula = 'lld' AND b.status IN ('confirmed','active')) AS lld_active,
       COALESCE((SELECT sum(i_total) FROM (
          SELECT (SELECT COALESCE(sum((l->>'qty')::float * (l->>'unit_price')::float),0) FROM jsonb_array_elements(i.lines) l) * (1 + i.vat_rate/100) AS i_total
          FROM invoices i WHERE i.client_id = c.id AND i.status = 'unpaid' AND i.due_date <= $1) x), 0) AS balance
     FROM clients c ORDER BY c.created_at DESC`,
    [new Date().toISOString().slice(0, 10)],
  );
}

export async function getClient(id: string) {
  return one<Client>(`SELECT * FROM clients WHERE id = $1`, [id]);
}

export async function upsertClient(d: Driver & { email: string; company?: string }, flags: { lld?: boolean } = {}) {
  const existing =
    (d.id_number && (await one<Client>(`SELECT * FROM clients WHERE lower(id_number) = lower($1)`, [d.id_number]))) ||
    (d.phone && (await one<Client>(`SELECT * FROM clients WHERE regexp_replace(phone,'\\D','','g') = regexp_replace($1,'\\D','','g')`, [d.phone]))) ||
    null;
  const data = {
    last_name: d.last_name,
    first_name: d.first_name,
    email: d.email,
    phone: d.phone,
    birth_date: d.birth_date,
    address: d.address,
    id_number: d.id_number,
    id_issued: d.id_issued,
    license_number: d.license_number,
    license_issued: d.license_issued,
    company: d.company ?? "",
  };
  if (existing) {
    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) if (v) patch[k] = v;
    if (flags.lld) patch.is_lld = true;
    await update("clients", existing.id, patch);
    return existing.id;
  }
  const id = uid("cl_");
  await insert("clients", { id, ...data, is_lld: !!flags.lld, notes: "", created_at: now() });
  return id;
}

export async function saveClient(id: string, patch: Partial<Client>) {
  delete patch.id;
  delete patch.created_at;
  await update("clients", id, patch as Record<string, unknown>);
}

/* ───────────── bookings ───────────── */

export type BookingRow = Booking & {
  car_brand: string;
  car_model: string;
  car_plate: string;
  car_body: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  paid: number;
  has_checkout: boolean;
  has_checkin: boolean;
};

const BOOKING_SELECT = `
  SELECT b.*, c.brand AS car_brand, c.model AS car_model, c.plate AS car_plate, c.body AS car_body,
    cl.first_name, cl.last_name, cl.phone, cl.email,
    COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.booking_id = b.id), 0) AS paid,
    EXISTS (SELECT 1 FROM inspections i WHERE i.booking_id = b.id AND i.phase = 'checkout') AS has_checkout,
    EXISTS (SELECT 1 FROM inspections i WHERE i.booking_id = b.id AND i.phase = 'checkin') AS has_checkin
  FROM bookings b
  LEFT JOIN cars c ON c.id = b.car_id
  LEFT JOIN clients cl ON cl.id = b.client_id`;

export async function listBookings(where = "", params: unknown[] = []) {
  return query<BookingRow>(`${BOOKING_SELECT} ${where} ORDER BY b.created_at DESC`, params);
}

export async function getBooking(id: string) {
  return one<BookingRow>(`${BOOKING_SELECT} WHERE b.id = $1`, [id]);
}

export async function getBookingByRef(ref: string) {
  return one<BookingRow>(`${BOOKING_SELECT} WHERE b.ref = $1`, [ref]);
}

async function nextNumber(table: string, column: string, prefix: string) {
  const year = new Date().getFullYear();
  const like = `${prefix}-${year}-%`;
  const row = await one<{ n: number }>(
    `SELECT COALESCE(max(substring(${column} from '(\\d+)$')::int), 0) AS n FROM ${table} WHERE ${column} LIKE $1`,
    [like],
  );
  return `${prefix}-${year}-${String(Number(row?.n ?? 0) + 1).padStart(4, "0")}`;
}

export async function createBooking(b: Omit<Booking, "id" | "ref" | "token" | "created_at">) {
  const id = uid("bk_");
  const token = uid("t") + uid();
  for (let attempt = 0; attempt < 5; attempt++) {
    const ref = await nextNumber("bookings", "ref", "PRR");
    try {
      await insert("bookings", { ...b, id, ref, token, created_at: now() });
      return { id, ref, token };
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  throw new Error("unreachable");
}

export async function patchBooking(id: string, patch: Partial<Booking>) {
  await update("bookings", id, patch as Record<string, unknown>);
}

/* ───────────── inspections ───────────── */

export async function getInspection(bookingId: string, phase: InspectionPhase) {
  return one<Inspection>(`SELECT * FROM inspections WHERE booking_id = $1 AND phase = $2`, [bookingId, phase]);
}

export async function saveInspection(i: Omit<Inspection, "id" | "created_at">) {
  const existing = await getInspection(i.booking_id, i.phase);
  if (existing) {
    await update("inspections", existing.id, { ...i });
    return existing.id;
  }
  const id = uid("in_");
  await insert("inspections", { ...i, id, created_at: now() });
  return id;
}

/** Last known damages on a car (from its most recent inspection), to pre-fill the next check-out. */
export async function lastKnownDamages(carId: string) {
  const row = await one<{ damages: Inspection["damages"] }>(
    `SELECT i.damages FROM inspections i JOIN bookings b ON b.id = i.booking_id
     WHERE b.car_id = $1 ORDER BY i.created_at DESC LIMIT 1`,
    [carId],
  );
  return row?.damages ?? [];
}

/* ───────────── invoices & payments ───────────── */

export function invoiceTotals(inv: Pick<Invoice, "lines" | "vat_rate">) {
  const ht = inv.lines.reduce((s, l) => s + Number(l.qty) * Number(l.unit_price), 0);
  const vat = (ht * Number(inv.vat_rate)) / 100;
  return { ht, vat, ttc: ht + vat };
}

export async function listInvoices(where = "", params: unknown[] = []) {
  const rows = await query<Invoice & { booking_ref: string | null; formula: string | null }>(
    `SELECT i.*, b.ref AS booking_ref, b.formula FROM invoices i LEFT JOIN bookings b ON b.id = i.booking_id ${where}
     ORDER BY i.issue_date DESC, i.number DESC`,
    params,
  );
  return rows.map((r) => ({ ...r, ...invoiceTotals(r) }));
}

export async function getInvoice(id: string) {
  const r = await one<Invoice>(`SELECT * FROM invoices WHERE id = $1`, [id]);
  return r ? { ...r, ...invoiceTotals(r) } : null;
}

export async function createInvoice(inv: Omit<Invoice, "id" | "number" | "token" | "created_at" | "status" | "paid_at"> & { status?: Invoice["status"] }) {
  const s = await getSettings();
  const id = uid("iv_");
  for (let attempt = 0; attempt < 5; attempt++) {
    const number = await nextNumber("invoices", "number", s.invoice_prefix || "FAC");
    try {
      await insert("invoices", { status: "unpaid", paid_at: null, ...inv, id, number, token: uid("t") + uid(), created_at: now() });
      return id;
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  throw new Error("unreachable");
}

/** Invoices created before links existed have no token yet: give them one on demand. */
export async function invoiceToken(inv: { id: string; token?: string }) {
  if (inv.token) return inv.token;
  const token = uid("t") + uid();
  await update("invoices", inv.id, { token });
  return token;
}

export async function getInvoiceByNumber(number: string) {
  const r = await one<Invoice>(`SELECT * FROM invoices WHERE number = $1`, [number]);
  return r ? { ...r, ...invoiceTotals(r) } : null;
}

export async function updateInvoice(id: string, patch: Partial<Invoice>) {
  await update("invoices", id, patch as Record<string, unknown>);
}

export async function deleteInvoice(id: string) {
  await query(`DELETE FROM payments WHERE invoice_id = $1`, [id]);
  await query(`DELETE FROM invoices WHERE id = $1`, [id]);
}

export async function listPayments(bookingId: string) {
  return query<Payment>(`SELECT * FROM payments WHERE booking_id = $1 ORDER BY date ASC, created_at ASC`, [bookingId]);
}

export async function addPayment(p: Omit<Payment, "id" | "created_at">) {
  const id = uid("pm_");
  await insert("payments", { ...p, id, created_at: now() });
  return id;
}

export async function deletePayment(id: string) {
  const p = await one<Payment>(`SELECT * FROM payments WHERE id = $1`, [id]);
  if (p?.invoice_id) await update("invoices", p.invoice_id, { status: "unpaid", paid_at: null });
  await query(`DELETE FROM payments WHERE id = $1`, [id]);
}

/** Mark an invoice paid/unpaid and keep the booking's payment ledger consistent. */
export async function setInvoicePaid(id: string, paid: boolean, opts: { date?: string; method?: string } = {}) {
  const inv = await getInvoice(id);
  if (!inv) return;
  if (!paid) {
    await query(`DELETE FROM payments WHERE invoice_id = $1`, [id]);
    await updateInvoice(id, { status: "unpaid", paid_at: null });
    return;
  }
  const date = opts.date || new Date().toISOString().slice(0, 10);
  await updateInvoice(id, { status: "paid", paid_at: date });
  if (inv.booking_id) {
    const already = await one(`SELECT 1 FROM payments WHERE invoice_id = $1`, [id]);
    if (already) return;
    const b = await getBooking(inv.booking_id);
    if (!b) return;
    const amount = inv.kind === "lld" ? inv.ttc : Math.max(0, Math.min(inv.ttc, Number(b.total) - Number(b.paid)));
    if (amount > 0)
      await addPayment({ booking_id: b.id, invoice_id: id, date, amount: Math.round(amount * 100) / 100, method: opts.method || "", note: `Facture ${inv.number}` });
  }
}

function lineFromTTC(label: string, qty: number, ttcUnit: number, vat: number): InvoiceLine {
  return { label, qty, unit_price: Math.round((ttcUnit / (1 + vat / 100)) * 100) / 100 };
}

/** One invoice for a short-term / chauffeur rental. Prices on the site are TTC. */
export async function invoiceFromBooking(bookingId: string) {
  const b = await getBooking(bookingId);
  if (!b) throw new Error("Réservation introuvable");
  const existing = await one<{ id: string }>(`SELECT id FROM invoices WHERE booking_id = $1 AND kind = 'rental'`, [bookingId]);
  if (existing) return existing.id;
  const s = await getSettings();
  const client = await getClient(b.client_id);
  const label =
    b.formula === "chauffeur"
      ? `Location avec chauffeur — ${b.car_brand} ${b.car_model}`
      : `Location courte durée — ${b.car_brand} ${b.car_model} (${b.car_plate})`;
  const issue = new Date().toISOString().slice(0, 10);
  const due = new Date(Date.now() + s.payment_terms_days * 86400000).toISOString().slice(0, 10);
  const id = await createInvoice({
    kind: "rental",
    booking_id: b.id,
    client_id: b.client_id,
    client_name: client?.company || `${client?.first_name ?? ""} ${client?.last_name ?? ""}`.trim(),
    client_address: client?.address ?? "",
    client_ice: "",
    issue_date: issue,
    due_date: due,
    period_label: `Contrat ${b.ref} · du ${b.start_at.slice(0, 10).split("-").reverse().join("/")} au ${b.end_at.slice(0, 10).split("-").reverse().join("/")}`,
    lines: [lineFromTTC(`${label}\n${b.breakdown}`, Number(b.quantity), Number(b.total) / Number(b.quantity), s.vat_rate)],
    vat_rate: s.vat_rate,
    notes: "",
  });
  if (Number(b.paid) >= Number(b.total)) await updateInvoice(id, { status: "paid", paid_at: issue });
  return id;
}

/** LLD: generate the full monthly schedule once (idempotent). */
export async function ensureLLDSchedule(bookingId: string) {
  const b = await getBooking(bookingId);
  if (!b || b.formula !== "lld") return 0;
  const have = await one<{ n: number }>(`SELECT count(*)::int AS n FROM invoices WHERE booking_id = $1 AND kind = 'lld'`, [bookingId]);
  if (Number(have?.n) > 0) return 0;
  const s = await getSettings();
  const client = await getClient(b.client_id);
  const monthly = Number(b.total) / Math.max(1, b.months);
  for (let i = 0; i < b.months; i++) {
    const start = addMonths(b.start_at, i);
    const end = addMonths(b.start_at, i + 1);
    end.setDate(end.getDate() - 1);
    const d = start.toISOString().slice(0, 10);
    await createInvoice({
      kind: "lld",
      booking_id: b.id,
      client_id: b.client_id,
      client_name: client?.company || `${client?.first_name ?? ""} ${client?.last_name ?? ""}`.trim(),
      client_address: client?.address ?? "",
      client_ice: "",
      issue_date: d,
      due_date: d,
      period_label: `Loyer LLD ${i + 1}/${b.months} · ${monthLabel(start)} · contrat ${b.ref}`,
      lines: [
        lineFromTTC(
          `Location longue durée — ${b.car_brand} ${b.car_model} (${b.car_plate})\nPériode du ${start.toLocaleDateString("fr-FR")} au ${end.toLocaleDateString("fr-FR")}`,
          1,
          monthly,
          s.vat_rate,
        ),
      ],
      vat_rate: s.vat_rate,
      notes: "",
    });
  }
  return b.months;
}

/** Record a payment received on an LLD contract: settles the oldest unpaid instalments first. */
export async function recordLLDPayment(bookingId: string, amount: number, date: string, method: string, note: string) {
  const invoices = await listInvoices(`WHERE i.booking_id = $1 AND i.kind = 'lld' AND i.status = 'unpaid'`, [bookingId]);
  invoices.sort((a, b) => a.due_date.localeCompare(b.due_date));
  let left = amount;
  const paidIds: string[] = [];
  for (const inv of invoices) {
    if (left + 0.01 < inv.ttc) break;
    await updateInvoice(inv.id, { status: "paid", paid_at: date });
    paidIds.push(inv.id);
    await addPayment({ booking_id: bookingId, invoice_id: inv.id, date, amount: Math.round(inv.ttc * 100) / 100, method, note: note || `Échéance ${inv.number}` });
    left -= inv.ttc;
  }
  if (left > 0.01) await addPayment({ booking_id: bookingId, invoice_id: null, date, amount: Math.round(left * 100) / 100, method, note: note || "Acompte (non affecté)" });
  return paidIds;
}

/* ───────────── analytics ───────────── */

export async function carRevenue() {
  const rows = await query<{ car_id: string; revenue: number; last6: number; rentals: number }>(
    `SELECT b.car_id,
       COALESCE(sum(p.amount),0) AS revenue,
       COALESCE(sum(p.amount) FILTER (WHERE p.date >= $1),0) AS last6,
       count(DISTINCT b.id)::int AS rentals
     FROM bookings b LEFT JOIN payments p ON p.booking_id = b.id
     WHERE b.status <> 'cancelled' GROUP BY b.car_id`,
    [new Date(Date.now() - 182 * 86400000).toISOString().slice(0, 10)],
  );
  return new Map(rows.map((r) => [r.car_id, { revenue: Number(r.revenue), last6: Number(r.last6), rentals: Number(r.rentals) }]));
}

export async function dashboardStats() {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + "01";
  const [counts] = await query<{ pending: number; confirmed: number; active: number; lld: number; signed_pending: number }>(
    `SELECT
      count(*) FILTER (WHERE status = 'pending')::int AS pending,
      count(*) FILTER (WHERE status = 'confirmed')::int AS confirmed,
      count(*) FILTER (WHERE status = 'active')::int AS active,
      count(*) FILTER (WHERE formula = 'lld' AND status IN ('confirmed','active'))::int AS lld,
      count(*) FILTER (WHERE signed_at IS NOT NULL AND status = 'pending')::int AS signed_pending
     FROM bookings`,
  );
  const [money] = await query<Record<string, number>>(
    `SELECT COALESCE(sum(amount) FILTER (WHERE date >= $1),0) AS month_revenue, COALESCE(sum(amount),0) AS total_revenue FROM payments`,
    [monthStart],
  );
  const overdue = await listInvoices(`WHERE i.status = 'unpaid' AND i.due_date <= $1`, [today]);
  const cars = await query<{ n: number; own: number }>(`SELECT count(*)::int AS n, count(*) FILTER (WHERE ownership='own')::int AS own FROM cars WHERE status <> 'retired'`);
  const insurance = await query<Car>(
    `SELECT * FROM cars WHERE ownership = 'own' AND insurance_due <> '' AND insurance_due <= $1 AND status <> 'retired' ORDER BY insurance_due`,
    [new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10)],
  );
  return {
    ...counts,
    month_revenue: Number(money.month_revenue),
    total_revenue: Number(money.total_revenue),
    overdue,
    overdue_total: overdue.reduce((s, i) => s + i.ttc, 0),
    cars: cars[0],
    insurance,
  };
}

/* ───────────── client logos ───────────── */

export async function listClientLogos() {
  return query<{ id: string; name: string; photo_id: string }>(`SELECT * FROM client_logos ORDER BY position, created_at`);
}

export async function addClientLogo(name: string, photoId: string) {
  await insert("client_logos", { id: uid("lg_"), name, photo_id: photoId, position: 0, created_at: now() });
}

export async function deleteClientLogo(id: string) {
  const row = await one<{ photo_id: string }>(`SELECT photo_id FROM client_logos WHERE id = $1`, [id]);
  await deletePhoto(row?.photo_id);
  await query(`DELETE FROM client_logos WHERE id = $1`, [id]);
}
