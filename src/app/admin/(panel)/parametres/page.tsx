import fs from "node:fs";
import path from "node:path";
import { getSettings, listClientLogos } from "@/lib/repo";
import { PageHead, Panel } from "@/app/admin/ui";
import { SettingsForm } from "./SettingsForm";
import { Mail } from "lucide-react";
import { sendTestEmailAction } from "@/app/admin/actions";
import { EmailLogPanel } from "@/app/admin/EmailLogPanel";
import { emailLogFor, mailConfigured } from "@/lib/mail";
import { LogoManager } from "./LogoManager";

const MAIL_RESULT: Record<string, [string, string]> = {
  sent: ["E-mail de test envoyé. Vérifiez la boîte de réception (et les spams).", "bg-ok/10 text-ok"],
  failed: ["L'envoi a échoué : voir le détail dans l'historique ci-dessous.", "bg-bad/10 text-bad"],
  not_configured: ["Service d'envoi non configuré : ajoutez RESEND_API_KEY chez l'hébergeur.", "bg-bad/10 text-bad"],
  skipped: ["Aucune adresse valide : renseignez l'e-mail de la société ou l'adresse d'alerte.", "bg-bad/10 text-bad"],
};

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string; mail?: string }> }) {
  const [sp, s, logos, emails] = await Promise.all([searchParams, getSettings(), listClientLogos(), emailLogFor({ limit: 15 })]);
  const mail = sp.mail ? MAIL_RESULT[sp.mail] : null;
  let files: string[] = [];
  try {
    files = fs.readdirSync(path.join(process.cwd(), "public", "clients")).filter((f) => /\.(png|jpe?g|svg|webp|avif)$/i.test(f));
  } catch {}
  return (
    <div className="space-y-6">
      <PageHead eyebrow="Configuration" title="Paramètres" />
      <SettingsForm s={s} ok={!!sp.ok} scope="all" mailReady={mailConfigured()} />
      <div id="emails" className="grid scroll-mt-6 gap-6 xl:grid-cols-2">
        <div className="space-y-3">
          {mail && <p className={`px-4 py-3 text-sm ${mail[1]}`}>{mail[0]}</p>}
          <form action={sendTestEmailAction}>
            <button className="btn btn-ghost btn-sm">
              <Mail size={14} /> <span>Envoyer un e-mail de test</span>
            </button>
          </form>
          <p className="text-xs text-mute">Destinataire : {s.notify_email || s.email}</p>
        </div>
        <EmailLogPanel rows={emails} configured={mailConfigured()} />
      </div>
      <Panel title="Références clients (section « Ils nous font confiance »)">
        <p className="mb-4 text-sm text-mute">
          Ajoutez les logos ici, ou déposez les fichiers dans le dossier <code className="bg-paper px-1">public/clients</code> du projet.
        </p>
        <LogoManager logos={logos} files={files} />
      </Panel>
    </div>
  );
}
