export function mad(n: number | null | undefined, opts: { decimals?: boolean } = {}) {
  const v = Number(n ?? 0);
  const s = v.toLocaleString("fr-FR", {
    minimumFractionDigits: opts.decimals ? 2 : 0,
    maximumFractionDigits: opts.decimals ? 2 : 0,
  });
  return `${s.replace(/\u202f|\u00a0/g, " ")} MAD`;
}

export function num(n: number | null | undefined, decimals = 0) {
  return Number(n ?? 0)
    .toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    .replace(/\u202f|\u00a0/g, " ");
}

export function date(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const s = d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Casablanca" });
  if (!withTime) return s;
  const t = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });
  return `${s} · ${t}`;
}

export function longDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Casablanca" });
}

export function monthLabel(d: Date) {
  return d.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Casablanca" });
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function fullName(c: { first_name?: string; last_name?: string } | null | undefined) {
  if (!c) return "—";
  return `${c.first_name ?? ""} ${(c.last_name ?? "").toUpperCase()}`.trim() || "—";
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
