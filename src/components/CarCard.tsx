import Link from "next/link";
import { Briefcase, Fuel, Settings2, Users } from "lucide-react";
import { CarVisual } from "./CarArt";
import { fromPrice } from "@/lib/pricing";
import { num } from "@/lib/format";
import type { Car, Formula } from "@/lib/types";

export function CarSpecs({ car, dark = false }: { car: Car; dark?: boolean }) {
  const c = dark ? "text-paper/60" : "text-ink/60";
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] ${c}`}>
      <li className="flex items-center gap-1.5"><Users size={14} /> {car.seats} places</li>
      <li className="flex items-center gap-1.5"><Settings2 size={14} /> {car.transmission}</li>
      <li className="flex items-center gap-1.5"><Fuel size={14} /> {car.fuel}</li>
      <li className="flex items-center gap-1.5"><Briefcase size={14} /> {car.luggage} bagages</li>
    </ul>
  );
}

export function CarCard({ car, formula = "lcd", chauffeurFee, href }: { car: Car; formula?: Formula; chauffeurFee?: number; href?: string }) {
  const p = fromPrice(car, formula, chauffeurFee);
  return (
    <Link href={href ?? `/flotte/${car.id}`} className="group flex flex-col border-t-2 border-ink pt-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-lg font-semibold group-hover:underline">
          {car.brand} {car.model}
        </h3>
        <p className="num shrink-0">
          <span className="text-lg font-semibold">{num(p.amount)}</span>
          <span className="ml-1 text-sm text-ink/55">MAD {p.unit}</span>
        </p>
      </div>
      <p className="text-sm text-ink/55">
        {car.category} · {car.year}
      </p>
      <div className="relative mt-4 aspect-[16/10] overflow-hidden bg-paper-2">
        <CarVisual photoId={car.photo_id} body={car.body} alt={`${car.brand} ${car.model}`} />
      </div>
      <div className="mt-4">
        <CarSpecs car={car} />
      </div>
    </Link>
  );
}
