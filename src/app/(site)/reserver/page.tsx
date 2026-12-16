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
      <section className="bg-ink pt-32 pb-10 text-paper">
        <div className="mx-auto max-w-[1360px] px-6 md:px-10">
          <p className="eyebrow text-sun">Réservation en ligne</p>
          <h1 className="display mt-5 text-4xl md:text-6xl">
            Louer une voiture<span className="text-sun">.</span>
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
