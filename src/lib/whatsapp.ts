import type { CompanySettings } from "./types";

/** Digits only, international format (Morocco: 06… → 2126…, 00212… → 212…). */
export function intlNumber(raw: string) {
  const d = (raw || "").replace(/\D/g, "");
  if (d.startsWith("00")) return d.slice(2);
  if (d.startsWith("0")) return "212" + d.slice(1);
  return d;
}

export function waNumber(s: Pick<CompanySettings, "whatsapp" | "phone">) {
  return intlNumber(s.whatsapp || s.phone);
}

/** Click-to-chat link; opens the app on phones and WhatsApp Web on desktop. */
export function waLink(phone: string, text?: string) {
  return `https://wa.me/${intlNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function agencyWaLink(s: Pick<CompanySettings, "whatsapp" | "phone">, text?: string) {
  return waLink(waNumber(s), text);
}
