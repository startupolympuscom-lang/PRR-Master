import { STATUS_LABELS } from "@/lib/defaults";
import { cx, num } from "@/lib/format";

export function PageHead({ eyebrow, title, children }: { eyebrow?: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-ink/10 pb-6 md:flex-row md:items-end">
      <div>
        {eyebrow && <p className="eyebrow text-mute">{eyebrow}</p>}
        <h1 className="display mt-2 text-3xl md:text-4xl">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "", id }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cx("card scroll-mt-6", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-4 border-b border-ink/8 px-5 py-3.5">
          <h2 className="eyebrow text-ink">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-sun text-ink",
  confirmed: "bg-ink text-sun",
  active: "bg-[#1f4fd1] text-white",
  returned: "bg-ok/15 text-ok",
  cancelled: "bg-ink/8 text-ink/50",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={cx("tag", STATUS_STYLE[status])}>{STATUS_LABELS[status] ?? status}</span>;
}

export function PayBadge({ total, paid, method }: { total: number; paid: number; method?: string }) {
  if (paid >= total - 0.5 && total > 0) return <span className="tag bg-ok/15 text-ok">Payé</span>;
  if (paid > 0) return <span className="tag bg-[#d97706]/15 text-[#b45309]">Partiel · {num(paid)}</span>;
  if (method === "cash_on_delivery" || method === "card_on_delivery") return <span className="tag bg-ink/6 text-ink/70">Paiera à la livraison</span>;
  if (method === "transfer") return <span className="tag bg-ink/6 text-ink/70">Virement attendu</span>;
  return <span className="tag bg-bad/10 text-bad">Non payé</span>;
}

export function Kpi({ label, value, sub, tone = "light" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "light" | "dark" | "sun" }) {
  return (
    <div className={cx("p-5", tone === "dark" ? "bg-ink text-paper" : tone === "sun" ? "bg-sun" : "card")}>
      <p className={cx("eyebrow", tone === "dark" ? "text-sun" : "text-mute", tone === "sun" && "text-ink/60")}>{label}</p>
      <p className="display mt-3 text-3xl num">{value}</p>
      {sub && <p className={cx("mt-1 text-xs", tone === "dark" ? "text-paper/50" : "text-ink/50")}>{sub}</p>}
    </div>
  );
}

export function Table({ head, children }: { head: React.ReactNode[]; children: React.ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-ink/10 text-left">
            {head.map((h, i) => (
              <th key={i} className="eyebrow px-4 py-3 font-semibold text-mute">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/6">{children}</tbody>
      </table>
    </div>
  );
}

export function Progress({ value, tone = "ink" }: { value: number; tone?: "ink" | "sun" | "ok" }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="h-1.5 w-full bg-ink/8">
      <div className={cx("h-full transition-all", tone === "ink" ? "bg-ink" : tone === "sun" ? "bg-sun" : "bg-ok")} style={{ width: `${v * 100}%` }} />
    </div>
  );
}
