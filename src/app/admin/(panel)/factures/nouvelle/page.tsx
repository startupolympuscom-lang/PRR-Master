import { getSettings, listBookings, listClients } from "@/lib/repo";
import { fullName } from "@/lib/format";
import { PageHead } from "@/app/admin/ui";
import { InvoiceTabs } from "../Tabs";
import { NewInvoiceForm } from "./NewInvoiceForm";

export default async function NewInvoice() {
  const [clients, bookings, s] = await Promise.all([listClients(), listBookings(), getSettings()]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-6">
      <PageHead eyebrow="Facturation" title="Nouvelle facture" />
      <InvoiceTabs active="new" />
      <p className="text-sm text-mute">
        Les factures de location sont générées en un clic depuis chaque réservation, et les loyers LLD automatiquement chaque mois. Utilisez ce formulaire pour
        les frais annexes (dommages, carburant, kilomètres, transferts…).
      </p>
      <NewInvoiceForm
        clients={clients.map((c) => ({ id: c.id, name: c.company || fullName(c), address: c.address }))}
        bookings={bookings.map((b) => ({ id: b.id, client_id: b.client_id, label: `${b.ref} · ${fullName(b)} · ${b.car_brand} ${b.car_model}` }))}
        vat={s.vat_rate}
        today={today}
        due={new Date(Date.now() + s.payment_terms_days * 86400000).toISOString().slice(0, 10)}
      />
    </div>
  );
}
