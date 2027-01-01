import Link from "next/link";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans-condensed/600.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="site flex min-h-dvh flex-col">
      <div className="border-b border-ink/12 px-6 py-5 md:px-10">
        <Logo tone="dark" className="h-8 w-auto" />
      </div>
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center px-6 pb-24 md:px-10">
        <p className="label text-ink/50">Erreur 404</p>
        <h1 className="display mt-4 text-[2.6rem] md:text-[3.6rem]">Cette page n&apos;existe pas</h1>
        <p dir="rtl" className="mt-1 text-left text-xl text-ink/40">
          هذه الصفحة غير موجودة
        </p>
        <p className="mt-6 max-w-md text-ink/65">Le lien est peut-être ancien, ou la page a été déplacée.</p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/" className="btn btn-ink">
            Retour à l&apos;accueil
          </Link>
          <Link href="/flotte" className="btn ring-1 ring-ink/25 hover:bg-ink/5">
            Voir les voitures
          </Link>
        </div>
      </div>
    </main>
  );
}
