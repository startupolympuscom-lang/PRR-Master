import "server-only";
import fs from "node:fs";
import path from "node:path";
import { listClientLogos } from "./repo";

/** Logos come from two places: files dropped in /public/clients, and uploads from the admin settings. */
export async function getClientLogos() {
  const out: { name: string; src: string }[] = [];
  try {
    const dir = path.join(process.cwd(), "public", "clients");
    for (const f of fs.readdirSync(dir).sort()) {
      if (/\.(png|jpe?g|svg|webp|avif)$/i.test(f)) {
        out.push({ name: f.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), src: `/clients/${encodeURIComponent(f)}` });
      }
    }
  } catch {
    /* folder missing */
  }
  for (const l of await listClientLogos()) out.push({ name: l.name, src: `/api/photos/${l.photo_id}` });
  return out;
}
