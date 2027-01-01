import { Mail } from "lucide-react";
import { date } from "@/lib/format";
import type { EmailLogRow } from "@/lib/mail";
import { Panel } from "./ui";

const KIND: Record<string, string> = {
  booking_received: "Accusé de réception (client)",
  booking_alert: "Alerte agence",
  booking_confirmed: "Confirmation (client)",
  pickup_reminder: "Rappel J-1 départ",
  return_reminder: "Rappel J-1 retour",
  invoice_due: "Facture envoyée",
  invoice_paid: "Reçu de paiement",
  test: "E-mail de test",
};

export function EmailLogPanel({ rows, configured }: { rows: EmailLogRow[]; configured: boolean }) {
  return (
    <Panel title="E-mails automatiques">
      {!configured && (
        <p className="mb-3 bg-sun/20 px-3 py-2 text-xs">Envoi désactivé : la clé RESEND_API_KEY n&apos;est pas configurée sur l&apos;hébergeur.</p>
      )}
      {rows.length ? (
        <ul className="divide-y divide-ink/8 text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex items-start gap-3 py-2.5">
              <Mail size={15} className={`mt-0.5 shrink-0 ${r.status === "sent" ? "text-ok" : r.status === "failed" ? "text-bad" : "text-mute"}`} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{KIND[r.kind] ?? r.kind}</p>
                <p className="truncate text-xs text-mute">
                  {r.recipient} · {date(r.created_at, true)}
                </p>
                {r.status === "failed" && <p className="mt-1 text-xs break-words text-bad">Échec : {r.error}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-mute">Aucun e-mail envoyé pour le moment.</p>
      )}
    </Panel>
  );
}
