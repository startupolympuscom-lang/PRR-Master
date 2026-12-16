import Image from "next/image";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { logout } from "../actions";
import { AdminNav } from "./AdminNav";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [{ n }] = await query<{ n: number }>(`SELECT count(*)::int AS n FROM bookings WHERE status = 'pending'`);
  return (
    <div className="print-reset min-h-screen bg-paper lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="no-print sticky top-0 z-20 flex flex-col bg-ink text-paper lg:h-screen">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <Link href="/admin">
            <Image src="/brand/logo-horizontal-light.png" alt="Prestige Rent Road" width={1400} height={435} className="h-9 w-auto" />
          </Link>
          <p className="eyebrow mt-3 hidden text-paper/35 lg:block">Espace agence</p>
        </div>
        <AdminNav pending={Number(n)} />
        <div className="mt-auto hidden space-y-1 border-t border-white/8 p-3 lg:block">
          <Link href="/" target="_blank" className="flex items-center gap-3 px-3 py-2 text-sm text-paper/50 hover:text-sun">
            <ExternalLink size={15} /> Voir le site
          </Link>
          <form action={logout}>
            <button className="flex w-full items-center gap-3 px-3 py-2 text-sm text-paper/50 hover:text-sun">
              <LogOut size={15} /> Déconnexion
            </button>
          </form>
        </div>
      </aside>
      <main className="print-reset min-w-0 px-5 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
