"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck2, CarFront, FileText, LayoutDashboard, Settings, Users } from "lucide-react";
import { cx } from "@/lib/format";

const ITEMS = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/admin/reservations", label: "Réservations", icon: CalendarCheck2 },
  { href: "/admin/parc", label: "Parc", icon: CarFront },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/factures", label: "Factures", icon: FileText },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings },
];

export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
      {ITEMS.map((it) => {
        const active = it.exact ? path === it.href : path.startsWith(it.href);
        const Icon = it.icon;
        return (
          <Link
            key={it.href}
            href={it.href}
            className={cx(
              "flex shrink-0 items-center gap-3 px-3 py-2.5 text-sm transition",
              active ? "bg-sun font-semibold text-ink" : "text-paper/65 hover:bg-white/5 hover:text-paper",
            )}
          >
            <Icon size={16} />
            {it.label}
            {it.href === "/admin/reservations" && pending > 0 && (
              <span className={cx("ml-auto min-w-5 px-1.5 text-center text-[11px] font-bold", active ? "bg-ink text-sun" : "bg-sun text-ink")}>{pending}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
