import "server-only";
import { neon } from "@neondatabase/serverless";
import { SEED_CARS } from "./seed";
import { DEFAULT_SETTINGS } from "./defaults";

/**
 * Data access.
 * - DATABASE_URL set (Neon)  → @neondatabase/serverless over HTTP (works on Vercel / serverless / node).
 * - DATABASE_URL empty       → embedded Postgres (PGlite) persisted in .data/pglite, for the local demo.
 * Both speak the same SQL, so the rest of the app never knows the difference.
 */

type Params = unknown[];
type Runner = (text: string, params?: Params) => Promise<Record<string, unknown>[]>;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS photos (id text PRIMARY KEY, mime text NOT NULL, data text NOT NULL, created_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS cars (
    id text PRIMARY KEY, brand text NOT NULL, model text NOT NULL, year int NOT NULL DEFAULT 2024,
    category text NOT NULL DEFAULT '', body text NOT NULL DEFAULT 'sedan', transmission text NOT NULL DEFAULT 'Manuelle',
    fuel text NOT NULL DEFAULT 'Diesel', seats int NOT NULL DEFAULT 5, doors int NOT NULL DEFAULT 5, luggage int NOT NULL DEFAULT 2,
    color text NOT NULL DEFAULT '', plate text NOT NULL DEFAULT '', photo_id text, description text NOT NULL DEFAULT '',
    is_public boolean NOT NULL DEFAULT true, allow_lcd boolean NOT NULL DEFAULT true, allow_lld boolean NOT NULL DEFAULT true,
    allow_chauffeur boolean NOT NULL DEFAULT false, ownership text NOT NULL DEFAULT 'own', partner_name text NOT NULL DEFAULT '',
    price_day double precision NOT NULL DEFAULT 0, price_week double precision NOT NULL DEFAULT 0,
    price_month double precision NOT NULL DEFAULT 0, price_chauffeur_day double precision NOT NULL DEFAULT 0,
    deposit double precision NOT NULL DEFAULT 5000, purchase_price double precision NOT NULL DEFAULT 0,
    down_payment double precision NOT NULL DEFAULT 0, installment_amount double precision NOT NULL DEFAULT 0,
    installments_total int NOT NULL DEFAULT 0, installments_paid int NOT NULL DEFAULT 0,
    insurance_company text NOT NULL DEFAULT '', insurance_due text NOT NULL DEFAULT '', insurance_cost double precision NOT NULL DEFAULT 0,
    mileage int NOT NULL DEFAULT 0, status text NOT NULL DEFAULT 'available', created_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS clients (
    id text PRIMARY KEY, last_name text NOT NULL DEFAULT '', first_name text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '',
    phone text NOT NULL DEFAULT '', birth_date text NOT NULL DEFAULT '', address text NOT NULL DEFAULT '',
    id_number text NOT NULL DEFAULT '', id_issued text NOT NULL DEFAULT '', license_number text NOT NULL DEFAULT '',
    license_issued text NOT NULL DEFAULT '', company text NOT NULL DEFAULT '', is_lld boolean NOT NULL DEFAULT false,
    notes text NOT NULL DEFAULT '', created_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id text PRIMARY KEY, ref text UNIQUE NOT NULL, token text NOT NULL, formula text NOT NULL, car_id text NOT NULL,
    client_id text NOT NULL, second_driver jsonb, start_at text NOT NULL, end_at text NOT NULL, months int NOT NULL DEFAULT 0,
    pickup_location text NOT NULL DEFAULT '', return_location text NOT NULL DEFAULT '', unit text NOT NULL DEFAULT 'jour',
    quantity double precision NOT NULL DEFAULT 1, total double precision NOT NULL DEFAULT 0, deposit double precision NOT NULL DEFAULT 0,
    breakdown text NOT NULL DEFAULT '', payment_method text NOT NULL DEFAULT 'cash_on_delivery', status text NOT NULL DEFAULT 'pending',
    signature text, signer_name text NOT NULL DEFAULT '', signed_at text, signer_meta text NOT NULL DEFAULT '',
    return_condition text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '', created_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS inspections (
    id text PRIMARY KEY, booking_id text NOT NULL, phase text NOT NULL, photos jsonb NOT NULL DEFAULT '[]'::jsonb,
    damages jsonb NOT NULL DEFAULT '[]'::jsonb, fuel int NOT NULL DEFAULT 50, km int NOT NULL DEFAULT 0,
    washed boolean NOT NULL DEFAULT true, condition text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '', created_at text NOT NULL,
    UNIQUE (booking_id, phase))`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id text PRIMARY KEY, number text UNIQUE NOT NULL, kind text NOT NULL DEFAULT 'manual', booking_id text, client_id text,
    client_name text NOT NULL DEFAULT '', client_address text NOT NULL DEFAULT '', client_ice text NOT NULL DEFAULT '',
    issue_date text NOT NULL, due_date text NOT NULL, period_label text NOT NULL DEFAULT '', lines jsonb NOT NULL DEFAULT '[]'::jsonb,
    vat_rate double precision NOT NULL DEFAULT 20, status text NOT NULL DEFAULT 'unpaid', paid_at text, notes text NOT NULL DEFAULT '',
    created_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS payments (
    id text PRIMARY KEY, booking_id text, invoice_id text, date text NOT NULL, amount double precision NOT NULL,
    method text NOT NULL DEFAULT '', note text NOT NULL DEFAULT '', created_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS client_logos (id text PRIMARY KEY, name text NOT NULL, photo_id text NOT NULL, position int NOT NULL DEFAULT 0, created_at text NOT NULL)`,
  // Additive migrations for databases created by earlier versions.
  `ALTER TABLE cars ADD COLUMN IF NOT EXISTS gallery jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE invoices ADD COLUMN IF NOT EXISTS token text NOT NULL DEFAULT ''`,
  `CREATE TABLE IF NOT EXISTS email_log (
    id text PRIMARY KEY, key text UNIQUE NOT NULL, kind text NOT NULL, recipient text NOT NULL DEFAULT '',
    subject text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'sent', error text NOT NULL DEFAULT '',
    booking_id text, invoice_id text, created_at text NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS bookings_car_idx ON bookings(car_id)`,
  `CREATE INDEX IF NOT EXISTS bookings_client_idx ON bookings(client_id)`,
  `CREATE INDEX IF NOT EXISTS invoices_booking_idx ON invoices(booking_id)`,
  `CREATE INDEX IF NOT EXISTS payments_booking_idx ON payments(booking_id)`,
];

const g = globalThis as unknown as { __prrRunner?: Promise<Runner> };

async function createRunner(): Promise<Runner> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const sql = neon(url);
    return async (text, params = []) => (await sql.query(text, params)) as Record<string, unknown>[];
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const path = await import("node:path");
  const fs = await import("node:fs");
  // Serverless hosts (Vercel) only allow writes in /tmp: the demo data there is ephemeral.
  const base = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), ".data");
  const dir = path.join(base, "pglite");
  fs.mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.waitReady;
  return async (text, params = []) => (await db.query(text, params)).rows as Record<string, unknown>[];
}

async function init(): Promise<Runner> {
  const run = await createRunner();
  for (const stmt of SCHEMA) await run(stmt);
  const existing = await run(`SELECT count(*)::int AS n FROM cars`);
  if (Number(existing[0]?.n ?? 0) === 0) {
    const now = new Date().toISOString();
    for (const car of SEED_CARS) {
      const row = { ...car, created_at: now } as Record<string, unknown>;
      const keys = Object.keys(row);
      await run(
        `INSERT INTO cars (${keys.join(",")}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(",")}) ON CONFLICT (id) DO NOTHING`,
        keys.map((k) => row[k]),
      );
    }
  }
  await run(`INSERT INTO settings (key, value) VALUES ('company', $1::jsonb) ON CONFLICT (key) DO NOTHING`, [
    JSON.stringify(DEFAULT_SETTINGS),
  ]);
  return run;
}

function runner() {
  if (!g.__prrRunner) {
    g.__prrRunner = init().catch((e) => {
      g.__prrRunner = undefined;
      throw e;
    });
  }
  return g.__prrRunner;
}

export async function query<T = Record<string, unknown>>(text: string, params: Params = []): Promise<T[]> {
  const run = await runner();
  return (await run(text, params)) as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: Params = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export function uid(prefix = "") {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return prefix + Array.from(bytes, (b) => (b % 36).toString(36)).join("");
}

function serialise(v: unknown) {
  return v !== null && typeof v === "object" ? JSON.stringify(v) : v;
}

/** Insert a plain object; object values are serialised for jsonb columns. */
export async function insert(table: string, row: Record<string, unknown>) {
  const keys = Object.keys(row);
  await query(
    `INSERT INTO ${table} (${keys.join(",")}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(",")})`,
    keys.map((k) => serialise(row[k])),
  );
}

export async function update(table: string, id: string, patch: Record<string, unknown>) {
  const keys = Object.keys(patch);
  if (!keys.length) return;
  await query(`UPDATE ${table} SET ${keys.map((k, i) => `${k} = $${i + 1}`).join(", ")} WHERE id = $${keys.length + 1}`, [
    ...keys.map((k) => serialise(patch[k])),
    id,
  ]);
}
