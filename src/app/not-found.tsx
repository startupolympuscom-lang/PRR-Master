import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-ink text-paper">
      <div className="px-6 py-6 md:px-10">
        <Logo className="h-10 w-auto" />
      </div>
      <div className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-center px-6 pb-24 md:px-10">
        <p className="eyebrow text-sun">Erreur 404</p>
        <h1 className="display mt-4 text-5xl md:text-7xl">
          Mauvaise route<span className="text-sun">.</span>
        </h1>
        <p className="mt-6 max-w-md text-paper/60">Cette page n&apos;existe pas ou a été déplacée.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-sun">Retour à l&apos;accueil</Link>
          <Link href="/reserver" className="btn btn-ghost">Louer une voiture</Link>
        </div>
      </div>
    </main>
  );
}
