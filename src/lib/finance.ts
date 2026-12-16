import type { Car } from "./types";

export interface CarFinance {
  acquisitionCost: number; // what the car really costs (financing included)
  totalCost: number; // acquisition + yearly insurance
  paidSoFar: number; // down payment + instalments paid
  debtLeft: number; // instalments still to pay
  installmentsLeft: number;
  revenue: number; // collected from rentals
  remaining: number; // still to recoup before break-even
  progress: number; // 0..1
  monthlyRunRate: number;
  runRateSource: "réel (6 mois)" | "estimation";
  breakEvenDate: Date | null;
  daysEquivalent: number | null;
  weeksEquivalent: number | null;
  monthsEquivalent: number | null;
  insuranceDaysLeft: number | null;
}

export function carFinance(car: Car, rev: { revenue: number; last6: number } | undefined, occupancy = 0.6): CarFinance {
  const financed = car.down_payment + car.installment_amount * car.installments_total;
  const acquisitionCost = Math.max(car.purchase_price, financed);
  const totalCost = acquisitionCost + car.insurance_cost;
  const paidSoFar = car.down_payment + car.installment_amount * car.installments_paid;
  const installmentsLeft = Math.max(0, car.installments_total - car.installments_paid);
  const debtLeft = car.installment_amount * installmentsLeft;
  const revenue = rev?.revenue ?? 0;
  const remaining = Math.max(0, totalCost - revenue);
  const real = (rev?.last6 ?? 0) / 6;
  const estimate = car.price_month > 0 ? car.price_month * 0.9 : car.price_day * 30 * occupancy;
  const monthlyRunRate = real > 0 ? real : estimate;
  const breakEvenDate =
    remaining <= 0 ? new Date() : monthlyRunRate > 0 ? new Date(Date.now() + (remaining / monthlyRunRate) * 30.44 * 86400000) : null;
  const insuranceDaysLeft = car.insurance_due ? Math.ceil((new Date(car.insurance_due).getTime() - Date.now()) / 86400000) : null;
  return {
    acquisitionCost,
    totalCost,
    paidSoFar,
    debtLeft,
    installmentsLeft,
    revenue,
    remaining,
    progress: totalCost > 0 ? Math.min(1, revenue / totalCost) : 0,
    monthlyRunRate,
    runRateSource: real > 0 ? "réel (6 mois)" : "estimation",
    breakEvenDate,
    daysEquivalent: car.price_day > 0 ? Math.ceil(remaining / car.price_day) : null,
    weeksEquivalent: car.price_week > 0 ? Math.ceil(remaining / car.price_week) : null,
    monthsEquivalent: car.price_month > 0 ? Math.ceil(remaining / car.price_month) : null,
    insuranceDaysLeft,
  };
}
