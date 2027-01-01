import type { CompanySettings } from "./types";

/**
 * Branded, table-based HTML e-mail (renders in Gmail, Outlook, Apple Mail).
 * Inline styles only: e-mail clients ignore stylesheets.
 */

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const INK = "#0b0b0c";
const SUN = "#ffc914";
const PAPER = "#f3f1ec";
const BONE = "#fbfaf7";
const MUTE = "#8a877f";
const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";

export interface EmailBlock {
  /** Small yellow label above the title. */
  eyebrow: string;
  title: string;
  intro: string;
  rows?: [string, string][];
  total?: [string, string];
  cta?: { label: string; href: string };
  secondary?: { label: string; href: string };
  notes?: string[];
}

export function renderEmail(s: CompanySettings, base: string, b: EmailBlock) {
  const rows = (b.rows ?? [])
    .map(
      ([k, v]) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #e6e2da;color:${MUTE};font-size:13px;width:42%;vertical-align:top">${esc(k)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #e6e2da;color:${INK};font-size:14px;font-weight:600;text-align:right">${esc(v)}</td>
      </tr>`,
    )
    .join("");
  const total = b.total
    ? `<tr><td style="padding:16px 0 0;color:${INK};font-size:13px;text-transform:uppercase;letter-spacing:2px">${esc(b.total[0])}</td>
        <td style="padding:16px 0 0;color:${INK};font-size:22px;font-weight:800;text-align:right">${esc(b.total[1])}</td></tr>`
    : "";
  const button = (c: { label: string; href: string }, primary: boolean) =>
    `<a href="${esc(c.href)}" style="display:inline-block;margin:0 8px 10px 0;padding:14px 22px;background:${primary ? SUN : INK};color:${primary ? INK : PAPER};font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;text-decoration:none">${esc(c.label)}</a>`;
  const notes = (b.notes ?? []).map((n) => `<p style="margin:0 0 8px;color:${MUTE};font-size:13px;line-height:1.6">${esc(n)}</p>`).join("");
  const legal = [s.legal_name || s.name, s.address, s.city, s.phone, s.ice && `ICE ${s.ice}`].filter(Boolean).map(esc).join(" · ");

  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(b.title)}</title></head>
<body style="margin:0;padding:0;background:${PAPER};font-family:${FONT}">
<span style="display:none;max-height:0;overflow:hidden">${esc(b.intro)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
    <tr><td style="background:${INK};padding:26px 32px">
      <img src="${base}/brand/logo-horizontal-light.png" width="180" alt="${esc(s.name)}" style="display:block;width:180px;height:auto;border:0">
    </td></tr>
    <tr><td style="background:${SUN};height:4px;line-height:4px;font-size:0">&nbsp;</td></tr>
    <tr><td style="background:${BONE};padding:36px 32px 28px">
      <p style="margin:0 0 10px;color:#b38600;font-size:11px;font-weight:800;letter-spacing:3px;text-transform:uppercase">${esc(b.eyebrow)}</p>
      <h1 style="margin:0 0 16px;color:${INK};font-size:28px;line-height:1.15;font-weight:900;text-transform:uppercase">${esc(b.title)}</h1>
      <p style="margin:0 0 24px;color:#3a3a3e;font-size:15px;line-height:1.65">${esc(b.intro)}</p>
      ${rows || total ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px">${rows}${total}</table>` : ""}
      ${b.cta ? button(b.cta, true) : ""}${b.secondary ? button(b.secondary, false) : ""}
      ${notes ? `<div style="margin-top:18px">${notes}</div>` : ""}
    </td></tr>
    <tr><td style="background:${INK};padding:22px 32px;color:#9a978f;font-size:11px;line-height:1.7">
      ${legal}<br><a href="${base}" style="color:${SUN};text-decoration:none">${esc(base.replace(/^https?:\/\//, ""))}</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

  const text = [
    b.title.toUpperCase(),
    "",
    b.intro,
    "",
    ...(b.rows ?? []).map(([k, v]) => `${k} : ${v}`),
    ...(b.total ? [`${b.total[0]} : ${b.total[1]}`] : []),
    "",
    ...(b.cta ? [`${b.cta.label} : ${b.cta.href}`] : []),
    ...(b.secondary ? [`${b.secondary.label} : ${b.secondary.href}`] : []),
    ...(b.notes ?? []),
    "",
    "—",
    `${s.name} · ${s.address}, ${s.city} · ${s.phone}`,
  ].join("\n");

  return { html, text };
}
