import { siteUrl } from "@/lib/mail";
import { runDailyNotifications } from "@/lib/notify";

export const dynamic = "force-dynamic";

/**
 * Called once a day by Vercel Cron (see vercel.json): J-1 pickup / return reminders and monthly LLD invoices.
 * When CRON_SECRET is set, Vercel sends it as a Bearer token and other callers are refused.
 * Safe to call twice: every e-mail is sent at most once.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const result = await runDailyNotifications(await siteUrl());
  return Response.json({ ok: true, ...result });
}
