"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cx } from "@/lib/format";

const NAV = [
  { href: "/flotte", label: "La flotte" },
  { href: "/#formules", label: "Formules" },
  { href: "/#etat-des-lieux", label: "Méthode" },
  { href: "/#references", label: "Références" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader({ phone }: { phone: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled || open ? "bg-ink/92 backdrop-blur-xl border-b border-white/5" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-20 max-w-[1360px] items-center justify-between px-6 md:px-10">
        <Logo className="h-10 w-auto md:h-12" />
        <nav className="hidden items-center gap-9 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="eyebrow text-paper/70 transition hover:text-sun">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href={`tel:${phone.replace(/\s/g, "")}`} className="hidden items-center gap-2 text-sm text-paper/80 hover:text-sun md:flex">
            <Phone size={15} /> <span className="num">{phone}</span>
          </a>
          <Link href="/reserver" className="btn btn-sun btn-sm hidden sm:inline-flex md:h-11 md:px-5">
            Louer une voiture
          </Link>
          <button className="text-paper lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-white/5 px-6 pb-8 lg:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="display block border-b border-white/5 py-5 text-2xl text-paper">
              {n.label}
            </Link>
          ))}
          <Link href="/reserver" onClick={() => setOpen(false)} className="btn btn-sun mt-6 w-full">
            Louer une voiture
          </Link>
        </nav>
      )}
    </header>
  );
}
