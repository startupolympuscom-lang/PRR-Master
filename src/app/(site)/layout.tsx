import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/Logo";
import { getSettings } from "@/lib/repo";
import { SiteHeader } from "./SiteHeader";
import { WhatsAppFloat } from "./WhatsAppFloat";
import { agencyWaLink } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <>
      <SiteHeader phone={s.phone} />
      <main>{children}</main>
      <WhatsAppFloat href={agencyWaLink(s, "Bonjour Prestige Rent Road, je souhaite louer une voiture.")} />
      <footer className="relative overflow-hidden bg-ink text-paper">
        <Image src="/brand/halftone-wave.png" alt="" width={1254} height={1254} className="pointer-events-none absolute -right-40 -bottom-56 w-[640px] opacity-[0.12]" />
        <div className="relative mx-auto max-w-[1360px] px-6 pt-20 pb-10 md:px-10">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <Logo className="h-12 w-auto" />
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-paper/60">
                Agence de location de voitures à Meknès. Courte durée, longue durée et chauffeur privé — avec un contrat signé en ligne et un état des lieux photo à 360°.
              </p>
            </div>
            <div className="md:col-span-2">
              <p className="eyebrow text-sun">Louer</p>
              <ul className="mt-5 space-y-3 text-sm text-paper/70">
                <li><Link href="/reserver?formule=lcd" className="hover:text-sun">Courte durée</Link></li>
                <li><Link href="/reserver?formule=lld" className="hover:text-sun">Longue durée</Link></li>
                <li><Link href="/reserver?formule=chauffeur" className="hover:text-sun">Avec chauffeur</Link></li>
                <li><Link href="/flotte" className="hover:text-sun">La flotte</Link></li>
              </ul>
            </div>
            <div className="md:col-span-3">
              <p className="eyebrow text-sun">Agence</p>
              <ul className="mt-5 space-y-3 text-sm text-paper/70">
                <li>{s.address}</li>
                <li>{s.city}, Maroc</li>
                <li><a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:text-sun">{s.phone}</a></li>
                <li><a href={`mailto:${s.email}`} className="hover:text-sun">{s.email}</a></li>
              </ul>
            </div>
            <div className="md:col-span-2">
              <p className="eyebrow text-sun">Horaires</p>
              <ul className="mt-5 space-y-3 text-sm text-paper/70">
                <li>Lun — Sam · 8h30 — 20h</li>
                <li>Dimanche · sur rendez-vous</li>
                <li>Livraison 7j/7</li>
              </ul>
            </div>
          </div>
          <div className="lane mt-16 opacity-60" />
          <div className="mt-6 flex flex-col justify-between gap-3 text-xs text-paper/40 md:flex-row">
            <p>© {new Date().getFullYear()} {s.legal_name}. Tous droits réservés.</p>
            <p className="flex gap-5">
              {s.ice && <span>ICE {s.ice}</span>}
              {s.rc && <span>RC {s.rc}</span>}
              <Link href="/admin" className="hover:text-sun">Espace agence</Link>
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
