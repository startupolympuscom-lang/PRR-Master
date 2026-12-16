import type { Car, Formula } from "./types";

export interface Quote {
  ok: boolean;
  unit: "jour" | "mois";
  quantity: number;
  total: number;
  deposit: number;
  breakdown: string;
  perUnit: number;
  error?: string;
}

const DAY = 24 * 3600 * 1000;

export function daysBetween(startISO: string, endISO: string) {
  const ms = new Date(endISO).getTime() - new Date(startISO).getTime();
  if (!isFinite(ms) || ms <= 0) return 0;
  return Math.max(1, Math.ceil(ms / DAY - 1 / 24)); // 1h grace, every started day is due
}

export function addMonths(dateISO: string, months: number) {
  const d = new Date(dateISO);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d;
}

export function chauffeurDayPrice(car: Pick<Car, "price_chauffeur_day" | "price_day">, fee: number) {
  return car.price_chauffeur_day > 0 ? car.price_chauffeur_day : car.price_day + fee;
}

export function fromPrice(car: Car, formula: Formula, chauffeurFee = 450) {
  if (formula === "lld") return { amount: car.price_month, unit: "/ mois" };
  if (formula === "chauffeur") return { amount: chauffeurDayPrice(car, chauffeurFee), unit: "/ jour" };
  return { amount: car.price_day, unit: "/ jour" };
}

export function quote(
  car: Car,
  formula: Formula,
  opts: { start: string; end?: string; months?: number; chauffeurFee?: number },
): Quote {
  const fmt = (n: number) => n.toLocaleString("fr-FR").replace(/\u202f/g, " ");
  if (formula === "lld") {
    const months = Math.max(1, Math.round(opts.months ?? 12));
    if (!car.price_month) return { ok: false, unit: "mois", quantity: months, total: 0, deposit: 0, breakdown: "", perUnit: 0, error: "Ce véhicule n'est pas disponible en LLD." };
    return {
      ok: true,
      unit: "mois",
      quantity: months,
      perUnit: car.price_month,
      total: car.price_month * months,
      deposit: car.deposit,
      breakdown: `${fmt(car.price_month)} MAD × ${months} mois`,
    };
  }
  const days = daysBetween(opts.start, opts.end ?? opts.start);
  if (!days) return { ok: false, unit: "jour", quantity: 0, total: 0, deposit: 0, breakdown: "", perUnit: 0, error: "Choisissez des dates valides." };
  if (formula === "chauffeur") {
    const p = chauffeurDayPrice(car, opts.chauffeurFee ?? 450);
    return { ok: true, unit: "jour", quantity: days, perUnit: p, total: p * days, deposit: 0, breakdown: `${fmt(p)} MAD × ${days} j (chauffeur inclus)` };
  }
  const weeks = Math.floor(days / 7);
  const rest = days % 7;
  const weekly = car.price_week > 0 ? weeks * car.price_week + rest * car.price_day : Infinity;
  const daily = days * car.price_day;
  if (weeks > 0 && weekly < daily) {
    return {
      ok: true,
      unit: "jour",
      quantity: days,
      perUnit: Math.round(weekly / days),
      total: weekly,
      deposit: car.deposit,
      breakdown: `${weeks} sem. × ${fmt(car.price_week)} MAD${rest ? ` + ${rest} j × ${fmt(car.price_day)} MAD` : ""}`,
    };
  }
  return { ok: true, unit: "jour", quantity: days, perUnit: car.price_day, total: daily, deposit: car.deposit, breakdown: `${fmt(car.price_day)} MAD × ${days} j` };
}
