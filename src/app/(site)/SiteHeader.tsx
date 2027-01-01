"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cx } from "@/lib/format";

const NAV = [
  { href: "/#tarifs", label: "Tarifs" },
  { href: "/flotte", label: "Voitures" },
  { href: "/#formules", label: "Longue durée & chauffeur" },
  { href: "/#contrat", label: "Le contrat" },
  { href: "/#contact", label: "Contact" },
];

/** A shop front: the practical details first (where, when, how to call), then the navigation. */
export function SiteHeader({
  phone,
  whatsapp,
  address,
  hours,
}: {
  phone: string;
  whatsapp: string;
  address: string;
  hours: string;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const tel = `tel:${phone.replace(/\s/g, "")}`;

  return (
    <header className="sticky top-0 z-50">
      <div className="hidden bg-ink text-[13px] text-paper/70 md:block">
        <div className="mx-auto flex h-9 max-w-[1280px] items-center justify-between gap-6 px-6 md:px-10">
          <p className="truncate">
            {address} <span className="px-2 text-paper/30">|</span> {hours}
          </p>
          <p className="flex shrink-0 items-center gap-5">
            <a href={tel} className="num hover:text-paper">
              Tél. {phone}
            </a>
            <a href={whatsapp} target="_blank" rel="noreferrer" className="hover:text-paper">
              WhatsApp
            </a>
          </p>
        </div>
      </div>
      <div className="border-b border-ink/12 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-6 md:h-[72px] md:px-10">
          <Logo tone="dark" className="h-8 w-auto md:h-9" />
          <nav className="hidden items-center gap-7 text-[15px] lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-ink/75 underline-offset-[6px] hover:text-ink hover:underline">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href={tel} className="btn btn-sm hidden ring-1 ring-ink/20 hover:bg-ink/5 sm:inline-flex lg:hidden">
              Appeler
            </a>
            <Link href="/reserver" className="btn btn-ink btn-sm hidden sm:inline-flex md:h-10 md:px-5">
              Réserver
            </Link>
            <button className="p-1 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="border-t border-ink/10 px-6 pb-6 lg:hidden">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={cx("block border-b border-ink/10 py-4 text-lg")}>
                {n.label}
              </Link>
            ))}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <a href={tel} className="btn ring-1 ring-ink/20">
                Appeler
              </a>
              <Link href="/reserver" className="btn btn-ink">
                Réserver
              </Link>
            </div>
            <p className="mt-4 text-sm text-ink/60">
              {address} · {hours}
            </p>
          </nav>
        )}
      </div>
    </header>
  );
}
