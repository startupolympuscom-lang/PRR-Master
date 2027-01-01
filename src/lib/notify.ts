import "server-only";
import { FORMULAS, PAYMENT_METHODS } from "./defaults";
import { renderEmail, type EmailBlock } from "./email-layout";
import { date, fullName, mad } from "./format";
import { sendMail, type SendResult } from "./mail";
import { query } from "./db";
import { getBooking, getInvoice, getSettings, invoiceToken, type BookingRow } from "./repo";
import type { CompanySettings, Formula, Invoice } from "./types";
import { agencyWaLink, waLink } from "./whatsapp";

/**
 * Who gets which e-mail, and when.
 *  booking_received  → customer, right after signing online
 *  booking_alert     → agency inbox, same moment
 *  booking_confirmed → customer, when the agency confirms
 *  pickup_reminder   → customer, the evening before pickup   (daily cron)
 *  return_reminder   → customer, the evening before return   (daily cron)
 *  invoice_due       → LLD customer, on each monthly invoice date (daily cron)
 *  invoice_paid      → customer, receipt when an invoice is marked paid
 */

const carName = (b: BookingRow) => `${b.car_brand ?? ""} ${b.car_model ?? ""}`.trim();

function bookingRows(b: BookingRow): [string, string][] {
  const rows: [string, string][] = [
    ["Référence", b.ref],
    ["Formule", FORMULAS[b.formula as Formula]?.title ?? b.formula],
    ["Véhicule", carName(b)],
    ["Départ", `${date(b.start_at, true)} — ${b.pickup_location}`],
    ["Retour", `${date(b.end_at, true)} — ${b.return_location}`],
  ];
  if (b.breakdown) rows.push(["Détail", b.breakdown]);
  rows.push(["Caution", mad(b.deposit)]);
  rows.push(["Paiement", PAYMENT_METHODS[b.payment_method] ?? b.payment_method]);
  return rows;
}

function from(s: CompanySettings) {
  return s.email_from || `${s.name} <onboarding@resend.dev>`;
}

async function send(
  s: CompanySettings,
  base: string,
  m: { key: string; kind: string; to: string; subject: string; block: EmailBlock; bookingId?: string; invoiceId?: string },
): Promise<SendResult> {
  if (!s.emails_enabled) return "skipped";
  const { html, text } = renderEmail(s, base, m.block);
  return sendMail({
    key: m.key,
    kind: m.kind,
    to: m.to,
    subject: m.subject,
    html,
    text,
    from: from(s),
    replyTo: s.email || undefined,
    bookingId: m.bookingId,
    invoiceId: m.invoiceId,
  });
}

const contractUrl = (base: string, b: BookingRow) => `${base}/contrat/${b.ref}?t=${b.token}`;

/* ───── booking lifecycle ───── */

export async function notifyBookingCreated(bookingId: string, base: string) {
  const [b, s] = await Promise.all([getBooking(bookingId), getSettings()]);
  if (!b) return;
  const wa = agencyWaLink(s, `Bonjour, ma réservation ${b.ref} (${carName(b)}).`);
  await send(s, base, {
    key: `booking_received:${b.id}`,
    kind: "booking_received",
    to: b.email ?? "",
    subject: `Réservation ${b.ref} reçue — ${carName(b)}`,
    bookingId: b.id,
    block: {
      eyebrow: `Réservation ${b.ref}`,
      title: "Demande bien reçue",
      intro: `Bonjour ${b.first_name ?? ""}, merci pour votre confiance. Votre contrat est signé ; notre équipe vérifie la disponibilité et vous confirme la réservation très rapidement.`,
      rows: bookingRows(b),
      total: ["Total TTC", mad(b.total)],
      cta: { label: "Voir mon contrat", href: contractUrl(base, b) },
      secondary: { label: "WhatsApp", href: wa },
      notes: [
        "Le jour de la remise des clés : CIN ou passeport, permis de conduire original et la caution.",
        `Une question ? Répondez à cet e-mail ou appelez le ${s.phone}.`,
      ],
    },
  });

  const agencyTo = s.notify_email || s.email;
  await send(s, base, {
    key: `booking_alert:${b.id}`,
    kind: "booking_alert",
    to: agencyTo,
    subject: `🔔 Nouvelle réservation ${b.ref} — ${carName(b)} — ${fullName(b)}`,
    bookingId: b.id,
    block: {
      eyebrow: "Nouvelle réservation",
      title: `${b.ref} à confirmer`,
      intro: `${fullName(b)} (${b.phone ?? "—"}) vient de signer son contrat en ligne.`,
      rows: bookingRows(b),
      total: ["Total TTC", mad(b.total)],
      cta: { label: "Ouvrir dans l'espace agence", href: `${base}/admin/reservations/${b.id}` },
      secondary: b.phone ? { label: "WhatsApp client", href: waLink(b.phone, `Bonjour ${b.first_name ?? ""}, Prestige Rent Road au sujet de votre réservation ${b.ref}.`) } : undefined,
    },
  });
}

export async function notifyBookingConfirmed(bookingId: string, base: string) {
  const [b, s] = await Promise.all([getBooking(bookingId), getSettings()]);
  if (!b) return;
  await send(s, base, {
    key: `booking_confirmed:${b.id}`,
    kind: "booking_confirmed",
    to: b.email ?? "",
    subject: `C'est confirmé : ${carName(b)} le ${date(b.start_at)} (${b.ref})`,
    bookingId: b.id,
    block: {
      eyebrow: `Réservation ${b.ref}`,
      title: "Réservation confirmée",
      intro: `Bonne nouvelle ${b.first_name ?? ""} : votre ${carName(b)} vous attend. Nous vous remettrons les clés le ${date(b.start_at, true)} — ${b.pickup_location}.`,
      rows: bookingRows(b),
      total: ["Total TTC", mad(b.total)],
      cta: { label: "Voir mon contrat", href: contractUrl(base, b) },
      secondary: { label: "WhatsApp", href: agencyWaLink(s, `Bonjour, réservation ${b.ref}.`) },
      notes: [
        "À prévoir : CIN ou passeport, permis original, et la caution.",
        "Nous photographions le véhicule à 360° devant vous avant le départ : vous recevez une copie de l'état des lieux.",
      ],
    },
  });
}

/* ───── invoices ───── */

async function invoiceRecipient(inv: Invoice) {
  if (!inv.client_id) return "";
  const rows = await query<{ email: string }>(`SELECT email FROM clients WHERE id = $1`, [inv.client_id]);
  return rows[0]?.email ?? "";
}

export async function notifyInvoice(
  invoiceId: string,
  base: string,
  kind: "invoice_due" | "invoice_paid",
  opts: { force?: boolean } = {},
): Promise<SendResult> {
  const [inv, s] = await Promise.all([getInvoice(invoiceId), getSettings()]);
  if (!inv) return "skipped";
  const to = await invoiceRecipient(inv);
  if (!to) return "skipped";
  const token = await invoiceToken(inv);
  const url = `${base}/facture/${inv.number}?t=${token}`;
  const paid = kind === "invoice_paid";
  return send(s, base, {
    key: opts.force ? `${kind}:${inv.id}:${Date.now()}` : `${kind}:${inv.id}`,
    kind,
    to,
    subject: paid ? `Reçu — facture ${inv.number} réglée` : `Facture ${inv.number}${inv.period_label ? ` — ${inv.period_label}` : ""}`,
    invoiceId: inv.id,
    bookingId: inv.booking_id ?? undefined,
    block: {
      eyebrow: `Facture ${inv.number}`,
      title: paid ? "Paiement reçu, merci" : "Votre facture",
      intro: paid
        ? `Nous confirmons la bonne réception de votre règlement de ${mad(inv.ttc, { decimals: true })}. Votre facture acquittée est disponible ci-dessous.`
        : `Veuillez trouver votre facture${inv.period_label ? ` pour ${inv.period_label}` : ""}. Échéance le ${date(inv.due_date)}.`,
      rows: [
        ["Facture", inv.number],
        ["Date", date(inv.issue_date)],
        ...(inv.period_label ? ([["Période", inv.period_label]] as [string, string][]) : []),
        ["Montant HT", mad(inv.ht, { decimals: true })],
        [`TVA ${inv.vat_rate} %`, mad(inv.vat, { decimals: true })],
      ],
      total: [paid ? "Réglé" : "À payer TTC", mad(inv.ttc, { decimals: true })],
      cta: { label: paid ? "Facture acquittée" : "Voir la facture", href: url },
      notes: paid ? [] : [s.rib ? `Virement : ${s.bank_name} — RIB ${s.rib}` : "", "Merci d'indiquer le numéro de facture dans le libellé."].filter(Boolean),
    },
  });
}

/* ───── daily run (cron) ───── */

const CASA = "Africa/Casablanca";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: CASA }); // YYYY-MM-DD

export async function runDailyNotifications(base: string, now = new Date()) {
  const s = await getSettings();
  const tomorrow = dayKey(new Date(now.getTime() + 86400000));
  const today = dayKey(now);
  const out = { pickup: 0, return: 0, invoices: 0 };

  const soon = await query<{ id: string; start_at: string; end_at: string; status: string }>(
    `SELECT id, start_at, end_at, status FROM bookings WHERE status IN ('confirmed','active')
       AND (start_at BETWEEN $1 AND $2 OR end_at BETWEEN $1 AND $2)`,
    [now.toISOString(), new Date(now.getTime() + 3 * 86400000).toISOString()],
  );
  for (const r of soon) {
    const b = await getBooking(r.id);
    if (!b) continue;
    if (r.status === "confirmed" && dayKey(new Date(r.start_at)) === tomorrow) {
      const res = await send(s, base, {
        key: `pickup_reminder:${b.id}`,
        kind: "pickup_reminder",
        to: b.email ?? "",
        subject: `Demain : votre ${carName(b)} — ${date(b.start_at, true)}`,
        bookingId: b.id,
        block: {
          eyebrow: `Réservation ${b.ref}`,
          title: "C'est demain",
          intro: `Votre ${carName(b)} vous attend demain, ${date(b.start_at, true)}, ${b.pickup_location}.`,
          rows: [
            ["Rendez-vous", `${date(b.start_at, true)} — ${b.pickup_location}`],
            ["Retour prévu", `${date(b.end_at, true)} — ${b.return_location}`],
            ["Caution", mad(b.deposit)],
          ],
          cta: { label: "Voir mon contrat", href: contractUrl(base, b) },
          secondary: { label: "WhatsApp", href: agencyWaLink(s, `Bonjour, réservation ${b.ref} demain.`) },
          notes: ["N'oubliez pas : CIN ou passeport, permis original et la caution."],
        },
      });
      if (res === "sent") out.pickup++;
    }
    if (r.status === "active" && b.formula !== "lld" && dayKey(new Date(r.end_at)) === tomorrow) {
      const res = await send(s, base, {
        key: `return_reminder:${b.id}`,
        kind: "return_reminder",
        to: b.email ?? "",
        subject: `Retour de votre ${carName(b)} demain — ${date(b.end_at, true)}`,
        bookingId: b.id,
        block: {
          eyebrow: `Réservation ${b.ref}`,
          title: "Retour demain",
          intro: `Nous vous attendons demain, ${date(b.end_at, true)}, ${b.return_location}. Besoin de prolonger ? Écrivez-nous dès maintenant.`,
          rows: [
            ["Retour", `${date(b.end_at, true)} — ${b.return_location}`],
            ["Carburant", "Même niveau qu'au départ"],
          ],
          cta: { label: "Prolonger sur WhatsApp", href: agencyWaLink(s, `Bonjour, je souhaite prolonger la réservation ${b.ref}.`) },
          notes: [`Selon votre contrat, tout retard non convenu est facturé ${mad(s.late_hour_price)} par heure.`],
        },
      });
      if (res === "sent") out.return++;
    }
  }

  // Monthly LLD invoices reaching their date (a 3-day window so a missed run catches up, never a backlog).
  const due = await query<{ id: string }>(
    `SELECT id FROM invoices WHERE kind = 'lld' AND status = 'unpaid' AND issue_date <= $1 AND issue_date >= $2`,
    [today, dayKey(new Date(now.getTime() - 3 * 86400000))],
  );
  for (const inv of due) {
    if ((await notifyInvoice(inv.id, base, "invoice_due")) === "sent") out.invoices++;
  }
  return out;
}
