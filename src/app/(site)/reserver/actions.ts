"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { siteUrl } from "@/lib/mail";
import { notifyBookingCreated } from "@/lib/notify";
import { busyCarIds, createBooking, getCar, getSettings, upsertClient } from "@/lib/repo";
import { addMonths, quote } from "@/lib/pricing";
import type { Driver, Formula, PaymentMethod } from "@/lib/types";

export interface BookingInput {
  formula: Formula;
  car_id: string;
  start: string; // ISO
  end: string; // ISO (ignored for LLD)
  months: number;
  pickup_location: string;
  return_location: string;
  driver: Driver;
  email: string;
  company: string;
  second: Driver | null;
  payment_method: PaymentMethod;
  notes: string;
  signature: string;
  signer_name: string;
  accepted: boolean;
}

const REQUIRED: (keyof Driver)[] = ["last_name", "first_name", "phone", "id_number"];

export async function submitBooking(input: BookingInput): Promise<{ ok: true; ref: string; token: string } | { ok: false; error: string }> {
  try {
    if (!input.accepted) return { ok: false, error: "Vous devez accepter les conditions générales." };
    if (!input.signature?.startsWith("data:image/png;base64,") || input.signature.length > 400_000)
      return { ok: false, error: "Signature manquante ou invalide." };
    for (const k of REQUIRED) if (!input.driver[k]?.trim()) return { ok: false, error: "Merci de compléter vos coordonnées." };
    if (input.formula !== "chauffeur" && !input.driver.license_number?.trim()) return { ok: false, error: "Le numéro de permis est obligatoire." };
    if (!/^\S+@\S+\.\S+$/.test(input.email)) return { ok: false, error: "Adresse e-mail invalide." };
    if (!["lcd", "lld", "chauffeur"].includes(input.formula)) return { ok: false, error: "Formule invalide." };

    const car = await getCar(input.car_id);
    if (!car || !car.is_public) return { ok: false, error: "Véhicule introuvable." };
    const allowed = input.formula === "lcd" ? car.allow_lcd : input.formula === "lld" ? car.allow_lld : car.allow_chauffeur;
    if (!allowed) return { ok: false, error: "Ce véhicule n'est pas proposé dans cette formule." };

    const s = await getSettings();
    const start = new Date(input.start);
    if (isNaN(start.getTime()) || start.getTime() < Date.now() - 6 * 3600_000) return { ok: false, error: "La date de départ est invalide." };
    const months = Math.min(60, Math.max(1, Math.round(input.months || 12)));
    const end = input.formula === "lld" ? addMonths(start.toISOString(), months) : new Date(input.end);
    const q = quote(car, input.formula, { start: start.toISOString(), end: end.toISOString(), months, chauffeurFee: s.chauffeur_day_fee });
    if (!q.ok) return { ok: false, error: q.error ?? "Tarif indisponible." };

    const busy = await busyCarIds(start.toISOString(), end.toISOString());
    if (busy.has(car.id)) return { ok: false, error: "Ce véhicule vient d'être réservé sur ces dates. Choisissez-en un autre." };

    const clean = (d: Driver): Driver => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v ?? "").trim().slice(0, 200)])) as unknown as Driver;
    const clientId = await upsertClient({ ...clean(input.driver), email: input.email.trim(), company: input.company.trim() }, { lld: input.formula === "lld" });

    const h = await headers();
    const meta = JSON.stringify({
      ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "",
      ua: h.get("user-agent")?.slice(0, 200) ?? "",
      at: new Date().toISOString(),
    });

    const { id, ref, token } = await createBooking({
      formula: input.formula,
      car_id: car.id,
      client_id: clientId,
      second_driver: input.second && input.second.last_name ? clean(input.second) : null,
      start_at: start.toISOString(),
      end_at: end.toISOString(),
      months: input.formula === "lld" ? months : 0,
      pickup_location: input.pickup_location.slice(0, 200),
      return_location: (input.return_location || input.pickup_location).slice(0, 200),
      unit: q.unit,
      quantity: q.quantity,
      total: q.total,
      deposit: q.deposit,
      breakdown: q.breakdown,
      payment_method: input.payment_method,
      status: "pending",
      signature: input.signature,
      signer_name: input.signer_name.slice(0, 120) || `${input.driver.first_name} ${input.driver.last_name}`,
      signed_at: new Date().toISOString(),
      signer_meta: meta,
      return_condition: "",
      notes: input.notes.slice(0, 1000),
    });
    // E-mails go out after the response, so the customer never waits on the mail provider.
    const base = await siteUrl();
    after(() => notifyBookingCreated(id, base).catch((e) => console.error("[notify] booking", e)));
    return { ok: true, ref, token };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Une erreur est survenue. Réessayez ou appelez-nous." };
  }
}
