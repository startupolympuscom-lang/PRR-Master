import fs from "node:fs";
import path from "node:path";
import { getSettings, listClientLogos } from "@/lib/repo";
import { PageHead, Panel } from "@/app/admin/ui";
import { SettingsForm } from "./SettingsForm";
import { LogoManager } from "./LogoManager";

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const [sp, s, logos] = await Promise.all([searchParams, getSettings(), listClientLogos()]);
  let files: string[] = [];
  try {
    files = fs.readdirSync(path.join(process.cwd(), "public", "clients")).filter((f) => /\.(png|jpe?g|svg|webp|avif)$/i.test(f));
  } catch {}
  return (
    <div className="space-y-6">
      <PageHead eyebrow="Configuration" title="Paramètres" />
      <SettingsForm s={s} ok={!!sp.ok} scope="all" />
      <Panel title="Références clients (section « Ils nous font confiance »)">
        <p className="mb-4 text-sm text-mute">
          Ajoutez les logos ici, ou déposez les fichiers dans le dossier <code className="bg-paper px-1">public/clients</code> du projet.
        </p>
        <LogoManager logos={logos} files={files} />
      </Panel>
    </div>
  );
}
