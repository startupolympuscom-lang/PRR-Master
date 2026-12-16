import Link from "next/link";
import { cx } from "@/lib/format";

export function InvoiceTabs({ active }: { active: "list" | "new" | "settings" }) {
  const tabs = [
    ["list", "/admin/factures", "Factures"],
    ["new", "/admin/factures/nouvelle", "Nouvelle facture"],
    ["settings", "/admin/factures/parametres", "Paramètres société"],
  ] as const;
  return (
    <div className="flex gap-6 border-b border-ink/10">
      {tabs.map(([k, href, label]) => (
        <Link key={k} href={href} className={cx("eyebrow -mb-px border-b-2 pb-3", active === k ? "border-sun text-ink" : "border-transparent text-mute hover:text-ink")}>
          {label}
        </Link>
      ))}
    </div>
  );
}
