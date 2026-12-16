import { getSettings } from "@/lib/repo";
import { PageHead } from "@/app/admin/ui";
import { InvoiceTabs } from "../Tabs";
import { SettingsForm } from "../../parametres/SettingsForm";

export default async function InvoiceSettings({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const [sp, s] = await Promise.all([searchParams, getSettings()]);
  return (
    <div className="space-y-6">
      <PageHead eyebrow="Facturation" title="Paramètres société" />
      <InvoiceTabs active="settings" />
      <p className="text-sm text-mute">Ces informations apparaissent sur chaque facture (en-tête, pied de page et règlement) ainsi que sur les contrats.</p>
      <SettingsForm s={s} ok={!!sp.ok} scope="invoices" />
    </div>
  );
}
