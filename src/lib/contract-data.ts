import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "./auth";
import { getBookingByRef, getCar, getClient, getInspection } from "./repo";
import type { ContractData } from "@/components/ContractDocument";

export async function isAdmin() {
  const c = await cookies();
  return !!(await verifySession(c.get(SESSION_COOKIE)?.value));
}

/** Loads a booking for public display: requires the private token, or an admin session. */
export async function loadContract(ref: string, token: string | undefined) {
  const b = await getBookingByRef(ref);
  if (!b) return null;
  if (b.token !== token && !(await isAdmin())) return null;
  const [car, client, checkout, checkin] = await Promise.all([
    getCar(b.car_id),
    getClient(b.client_id),
    getInspection(b.id, "checkout"),
    getInspection(b.id, "checkin"),
  ]);
  const data: ContractData = {
    ref: b.ref,
    formula: b.formula,
    car: { brand: car?.brand ?? "", model: car?.model ?? "", plate: car?.plate ?? "", body: car?.body ?? "sedan", photo_id: car?.photo_id ?? null },
    start_at: b.start_at,
    end_at: b.end_at,
    months: b.months,
    pickup_location: b.pickup_location,
    return_location: b.return_location,
    quantity: Number(b.quantity),
    unit: b.unit,
    total: Number(b.total),
    deposit: Number(b.deposit),
    breakdown: b.breakdown,
    driver: client ?? {},
    second: b.second_driver,
    payment_method: b.payment_method,
    signature: b.signature,
    signed_at: b.signed_at,
    signer_name: b.signer_name,
    checkout,
    checkin,
  };
  return { booking: b, car, client, data };
}
