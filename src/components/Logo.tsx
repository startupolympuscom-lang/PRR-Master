import Image from "next/image";
import Link from "next/link";

export function Logo({ tone = "light", className = "h-9 w-auto", href = "/" }: { tone?: "light" | "dark"; className?: string; href?: string | null }) {
  const img = (
    <Image
      src={tone === "light" ? "/brand/logo-horizontal-light.png" : "/brand/logo-horizontal-dark.png"}
      alt="Prestige Rent Road"
      width={1400}
      height={tone === "light" ? 435 : 317}
      priority
      className={className}
    />
  );
  return href ? (
    <Link href={href} aria-label="Prestige Rent Road — accueil">
      {img}
    </Link>
  ) : (
    img
  );
}

export function Mark({ tone = "light", className = "h-8 w-auto" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <Image
      src={tone === "light" ? "/brand/mark-light.png" : "/brand/mark-dark.png"}
      alt=""
      width={tone === "light" ? 1248 : 1070}
      height={tone === "light" ? 1133 : 1006}
      className={className}
    />
  );
}
