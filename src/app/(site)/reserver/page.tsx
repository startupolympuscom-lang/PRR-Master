import { getSettings, listCars } from "@/lib/repo";
import { query } from "@/lib/db";
import { Wizard } from "./Wizard";

export const metadata = { title: "Réserver" };

export default async function ReservePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [cars, s, busy] = await Promise.all([
    listCars({ publicOnly: true }),
    getSettings(),
    query<{ car_id: string; start_at: string; end_at: string }>(
      `SELECT car_id, start_at, end_at FROM bookings WHERE status IN ('confirmed','active') AND end_at > $1`,
      [new Date().toISOString()],
    ),
  ]);
  return (
    <>
      <section className="border-b border-ink/12">
        <div className="mx-auto max-w-[1280px] px-6 pt-10 pb-6 md:px-10 md:pt-12">
          <p className="label text-ink/55">Réservation en ligne · contrat signé à l&apos;écran</p>
          <h1 className="display mt-4 flex flex-wrap items-baseline gap-x-5 text-[2.4rem] md:text-[3.2rem]">
            Réserver une voiture
            <span dir="rtl" className="text-[1.5rem] font-medium text-ink/40 md:text-[1.9rem]">
              حجز سيارة
            </span>
          </h1>
        </div>
      </section>
      <Wizard
        cars={cars}
        settings={s}
        busy={busy}
        initial={{
          formula: sp.formule,
          car: sp.vehicule,
          start: sp.depart,
          end: sp.retour,
          months: sp.mois ? Number(sp.mois) : undefined,
          place: sp.lieu,
        }}
      />
    </>
  );
}
