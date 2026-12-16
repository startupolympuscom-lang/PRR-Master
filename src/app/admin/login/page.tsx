import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCredentials, createSession, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";

export const metadata = { title: "Espace agence", robots: { index: false } };

async function login(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin");
  const creds = adminCredentials();
  if (email !== creds.email || password !== creds.password) {
    await new Promise((r) => setTimeout(r, 600));
    redirect(`/admin/login?error=1&next=${encodeURIComponent(next)}`);
  }
  const c = await cookies();
  c.set(SESSION_COOKIE, await createSession(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const sp = await searchParams;
  const demo = !process.env.ADMIN_PASSWORD;
  return (
    <div className="grid min-h-screen bg-ink text-paper lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <Image src="/brand/halftone-wave.png" alt="" width={1254} height={1254} className="absolute -bottom-40 -left-40 w-[900px] max-w-none opacity-40" />
        <Image src="/brand/logo-stacked-light.png" alt="Prestige Rent Road" width={1207} height={1239} className="absolute top-1/2 left-1/2 w-72 -translate-x-1/2 -translate-y-1/2" />
      </div>
      <div className="flex items-center justify-center px-6">
        <form action={login} className="w-full max-w-sm">
          <Image src="/brand/mark-light.png" alt="" width={1248} height={1133} className="h-12 w-auto lg:hidden" />
          <p className="eyebrow mt-8 text-sun">Espace agence</p>
          <h1 className="display mt-4 text-4xl">Connexion</h1>
          <input type="hidden" name="next" value={sp.next ?? "/admin"} />
          <div className="mt-10 space-y-5">
            <label className="field">
              <span>E-mail</span>
              <input name="email" type="email" required autoComplete="username" className="input input-dark" defaultValue={demo ? "admin@prestigerentroad.ma" : ""} />
            </label>
            <label className="field">
              <span>Mot de passe</span>
              <input name="password" type="password" required autoComplete="current-password" className="input input-dark" />
            </label>
          </div>
          {sp.error && <p className="mt-5 text-sm text-[#ff8a7a]">Identifiants incorrects.</p>}
          <button className="btn btn-sun mt-8 w-full">Se connecter</button>
          {demo && (
            <p className="mt-6 text-xs text-paper/40">
              Démo : admin@prestigerentroad.ma / prestige2026 — définissez ADMIN_EMAIL et ADMIN_PASSWORD en production.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
