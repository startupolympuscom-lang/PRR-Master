import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getBooking, getCar, getInspection, lastKnownDamages } from "@/lib/repo";
import { fullName } from "@/lib/format";
import { InspectionEditor } from "./InspectionEditor";

export default async function InspectionPage({ params }: { params: Promise<{ id: string; phase: string }> }) {
  const { id, phase: p } = await params;
  const phase = p === "depart" ? "checkout" : p === "retour" ? "checkin" : null;
  if (!phase) notFound();
  const b = await getBooking(id);
  if (!b) notFound();
  const [car, existing, checkout] = await Promise.all([getCar(b.car_id), getInspection(id, phase), getInspection(id, "checkout")]);
  // Departure: carry over the damages known from the car's last inspection, so they are declared as pre-existing.
  const carried = phase === "checkout" ? (existing ? [] : await lastKnownDamages(b.car_id)) : [];
  return (
    <div className="space-y-6">
      <Link href={`/admin/reservations/${id}`} className="inline-flex items-center gap-2 text-sm text-mute hover:text-ink">
        <ArrowLeft size={14} /> {b.ref} · {fullName(b)}
      </Link>
      <div className="border-b border-ink/10 pb-6">
        <p className="eyebrow text-mute">
          {car?.brand} {car?.model} · {car?.plate}
        </p>
        <h1 className="display mt-2 text-3xl md:text-4xl">{phase === "checkout" ? "État des lieux — départ" : "État des lieux — retour"}</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink/60">
          {phase === "checkout"
            ? "Photographiez le véhicule sous les 8 angles avant la remise des clés et déclarez chaque dommage existant. Ce relevé figure sur le contrat."
            : "Reprenez les 8 photos et signalez uniquement les nouveaux dommages. Les dommages du départ sont affichés en gris pour comparaison."}
        </p>
      </div>
      <InspectionEditor
        bookingId={id}
        phase={phase}
        initial={
          existing ?? {
            photos: [],
            damages: carried,
            fuel: phase === "checkin" ? (checkout?.fuel ?? 50) : 50,
            km: phase === "checkin" ? (checkout?.km ?? car?.mileage ?? 0) : (car?.mileage ?? 0),
            washed: true,
            condition: "",
            notes: "",
          }
        }
        previous={phase === "checkin" ? (checkout?.damages ?? []) : []}
        previousPhotos={phase === "checkin" ? (checkout?.photos ?? []) : []}
        departureKm={checkout?.km ?? 0}
        finalized={phase === "checkout" ? b.status === "active" || b.status === "returned" : b.status === "returned"}
      />
    </div>
  );
}
