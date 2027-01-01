import Link from "next/link";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "@fontsource/ibm-plex-sans-condensed/500.css";
import "@fontsource/ibm-plex-sans-condensed/600.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import { Logo } from "@/components/Logo";
import { getSettings } from "@/lib/repo";
import { agencyWaLink } from "@/lib/whatsapp";
import { SiteHeader } from "./SiteHeader";
import { WhatsAppFloat } from "./WhatsAppFloat";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const hours = s.hours.split("\n").map((l) => l.trim()).filter(Boolean);
  const wa = agencyWaLink(s, "Bonjour Prestige Rent Road, je souhaite louer une voiture.");
  const legal = [
    s.ice && ["ICE", s.ice],
    s.rc && ["RC", s.rc],
    s.if_number && ["IF", s.if_number],
    s.patente && ["Patente", s.patente],
  ].filter(Boolean) as [string, string][];

  return (
    <div className="site min-h-screen">
      <SiteHeader phone={s.phone} whatsapp={wa} address={`${s.address}, ${s.city}`} hours={hours[0] ?? ""} />
      <main>{children}</main>
      <WhatsAppFloat href={wa} />

      {/* Footer set like the agency's letterhead */}
      <footer className="border-t-[3px] border-ink bg-paper-2 text-ink">
        <div className="mx-auto max-w-[1280px] px-6 py-14 md:px-10">
          <div className="flex flex-col justify-between gap-6 border-b border-ink/15 pb-10 md:flex-row md:items-end">
            <Logo tone="dark" className="h-10 w-auto" />
            <p dir="rtl" className="text-xl text-ink/70 md:text-2xl">
              كراء السيارات · مكناس
            </p>
          </div>
          <div className="grid gap-10 pt-10 text-[15px] sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="label text-ink/50">Agence</p>
              <p className="mt-3 leading-relaxed">
                {s.address}
                <br />
                {s.city}, Maroc
              </p>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(`${s.address} ${s.city}`)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-sm underline underline-offset-4"
              >
                Itinéraire
              </a>
            </div>
            <div>
              <p className="label text-ink/50">Contact</p>
              <ul className="mt-3 space-y-1.5">
                <li>
                  <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="num hover:underline">
                    {s.phone}
                  </a>
                </li>
                {s.phone2 && <li className="num">{s.phone2}</li>}
                <li>
                  <a href={wa} target="_blank" rel="noreferrer" className="hover:underline">
                    WhatsApp
                  </a>
                </li>
                <li>
                  <a href={`mailto:${s.email}`} className="hover:underline">
                    {s.email}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="label text-ink/50">Horaires</p>
              <ul className="mt-3 space-y-1.5">
                {hours.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label text-ink/50">Louer</p>
              <ul className="mt-3 space-y-1.5">
                <li><Link href="/reserver?formule=lcd" className="hover:underline">À la journée ou à la semaine</Link></li>
                <li><Link href="/reserver?formule=lld" className="hover:underline">Au mois (longue durée)</Link></li>
                <li><Link href="/reserver?formule=chauffeur" className="hover:underline">Avec chauffeur</Link></li>
                <li><Link href="/flotte" className="hover:underline">Toutes les voitures</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col justify-between gap-3 border-t border-ink/15 pt-5 text-xs text-ink/55 md:flex-row">
            <p>
              {s.legal_name}
              {legal.map(([k, v]) => (
                <span key={k}>
                  {" "}
                  · {k} {v}
                </span>
              ))}
            </p>
            <p className="flex gap-5">
              <span>© {new Date().getFullYear()}</span>
              <Link href="/admin" className="hover:text-ink">
                Espace agence
              </Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
