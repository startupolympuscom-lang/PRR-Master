import "server-only";
import { headers } from "next/headers";
import { one, query, uid } from "./db";

/**
 * Transactional e-mail through Resend's HTTP API (no SDK needed).
 * Every message carries a unique `key`: the same key is never sent twice, except to retry one that failed.
 */

export function mailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

/** Public base URL, used for links and images inside e-mails. */
export async function siteUrl() {
  const env = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (host) return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  } catch {
    /* outside a request */
  }
  return "http://localhost:3000";
}

export interface OutgoingMail {
  key: string;
  kind: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  from: string;
  replyTo?: string;
  bookingId?: string | null;
  invoiceId?: string | null;
}

export type SendResult = "sent" | "skipped" | "failed" | "not_configured";

export async function sendMail(m: OutgoingMail): Promise<SendResult> {
  if (!mailConfigured()) return "not_configured";
  if (!m.to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.to)) return "skipped";

  // Claim the key: a new row, or a previous failure being retried. Anything else was already sent.
  const claimed = await one<{ id: string }>(
    `INSERT INTO email_log (id, key, kind, recipient, subject, status, booking_id, invoice_id, created_at)
     VALUES ($1, $2, $3, $4, $5, 'sending', $6, $7, $8)
     ON CONFLICT (key) DO UPDATE SET status = 'sending', error = '', created_at = EXCLUDED.created_at
       WHERE email_log.status = 'failed'
     RETURNING id`,
    [uid("em_"), m.key, m.kind, m.to, m.subject, m.bookingId ?? null, m.invoiceId ?? null, new Date().toISOString()],
  );
  if (!claimed) return "skipped";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: m.from,
        to: [m.to],
        subject: m.subject,
        html: m.html,
        text: m.text,
        reply_to: m.replyTo || undefined,
      }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
    await query(`UPDATE email_log SET status = 'sent' WHERE key = $1`, [m.key]);
    return "sent";
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error("[mail]", m.kind, error);
    await query(`UPDATE email_log SET status = 'failed', error = $2 WHERE key = $1`, [m.key, error]);
    return "failed";
  }
}

export interface EmailLogRow {
  id: string;
  key: string;
  kind: string;
  recipient: string;
  subject: string;
  status: string;
  error: string;
  created_at: string;
}

export async function emailLogFor(opts: { bookingId?: string; invoiceId?: string; limit?: number }) {
  if (opts.bookingId)
    return query<EmailLogRow>(`SELECT * FROM email_log WHERE booking_id = $1 ORDER BY created_at DESC`, [opts.bookingId]);
  if (opts.invoiceId)
    return query<EmailLogRow>(`SELECT * FROM email_log WHERE invoice_id = $1 ORDER BY created_at DESC`, [opts.invoiceId]);
  return query<EmailLogRow>(`SELECT * FROM email_log ORDER BY created_at DESC LIMIT $1`, [opts.limit ?? 50]);
}
