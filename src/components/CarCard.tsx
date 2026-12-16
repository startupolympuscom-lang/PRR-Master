import Link from "next/link";
import { ArrowUpRight, Briefcase, Fuel, Settings2, Users } from "lucide-react";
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
    <Link
      href={href ?? `/reserver?formule=${formula}&vehicule=${car.id}`}
      className="group relative flex flex-col bg-bone ring-1 ring-ink/8 transition duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(11,11,12,.35)]"
    >
      <div className="flex items-start justify-between px-6 pt-6">
        <div>
          <p className="eyebrow text-mute">{car.category}</p>
          <h3 className="display-soft mt-2 text-xl leading-tight">
            {car.brand} <span className="text-ink/50">{car.model}</span>
          </h3>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-ink text-sun transition group-hover:bg-sun group-hover:text-ink">
          <ArrowUpRight size={18} />
        </span>
      </div>
      <div className="relative mt-2 aspect-[16/9] overflow-hidden">
        <div className="absolute inset-x-6 bottom-6 h-px bg-ink/10" />
        <CarVisual photoId={car.photo_id} body={car.body} alt={`${car.brand} ${car.model}`} className="transition duration-700 group-hover:scale-[1.03]" />
      </div>
      <div className="mt-auto border-t border-ink/8 px-6 py-5">
        <CarSpecs car={car} />
        <div className="mt-4 flex items-end justify-between">
          <p className="text-xs text-mute">{formula === "lld" ? "Loyer mensuel dès" : "À partir de"}</p>
          <p className="num">
            <span className="display-soft text-2xl">{num(p.amount)}</span>
            <span className="ml-1 text-xs font-semibold text-mute">MAD {p.unit}</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
