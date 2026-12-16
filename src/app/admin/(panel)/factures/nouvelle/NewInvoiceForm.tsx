"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createManualInvoice } from "@/app/admin/actions";
import { num } from "@/lib/format";

type C = { id: string; name: string; address: string };
type B = { id: string; label: string; client_id: string };

export function NewInvoiceForm({ clients, bookings, vat, today, due }: { clients: C[]; bookings: B[]; vat: number; today: string; due: string }) {
  const [clientId, setClientId] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [rate, setRate] = useState(vat);
  const [lines, setLines] = useState([{ label: "", qty: 1, unit_price: 0 }]);
  const ht = lines.reduce((s, l) => s + l.qty * l.unit_price, 0);

  return (
    <form action={createManualInvoice} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <section className="card p-5">
          <h2 className="eyebrow">Client</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="field md:col-span-2">
              <span>Client existant</span>
              <select
                name="client_id"
                className="input"
                value={clientId}
                onChange={(e) => {
                  setClientId(e.target.value);
                  const c = clients.find((x) => x.id === e.target.value);
                  if (c) {
                    setName(c.name);
                    setAddress(c.address);
                  }
                }}
              >
                <option value="">— Saisie libre —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Nom / raison sociale</span>
              <input name="client_name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label className="field">
              <span>ICE client (entreprise)</span>
              <input name="client_ice" className="input" />
            </label>
            <label className="field md:col-span-2">
              <span>Adresse</span>
              <textarea name="client_address" className="input min-h-16" value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>
            <label className="field md:col-span-2">
              <span>Rattacher à une réservation (facultatif)</span>
              <select name="booking_id" className="input" defaultValue="">
                <option value="">—</option>
                {bookings.filter((b) => !clientId || b.client_id === clientId).map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </label>
          </div>
        </section>
        <section className="card p-5">
          <h2 className="eyebrow">Lignes (prix unitaires HT)</h2>
          <div className="mt-4 space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1fr_80px_130px_32px] gap-2">
                <input name="label" className="input h-10" placeholder="Désignation (ex. Location Dacia Logan 5 jours)" value={l.label} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                <input name="qty" type="number" step="0.01" className="input h-10" value={l.qty} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} />
                <input name="unit_price" type="number" step="0.01" className="input h-10" value={l.unit_price} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, unit_price: Number(e.target.value) } : x)))} />
                <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="text-mute hover:text-bad" disabled={lines.length === 1}>
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setLines([...lines, { label: "", qty: 1, unit_price: 0 }])} className="mt-3 flex items-center gap-2 text-sm font-semibold hover:underline">
            <Plus size={14} /> Ajouter une ligne
          </button>
        </section>
      </div>
      <aside className="space-y-6">
        <section className="card space-y-4 p-5">
          <label className="field">
            <span>Date d&apos;émission</span>
            <input name="issue_date" type="date" defaultValue={today} className="input" />
          </label>
          <label className="field">
            <span>Échéance</span>
            <input name="due_date" type="date" defaultValue={due} className="input" />
          </label>
          <label className="field">
            <span>Objet</span>
            <input name="period_label" className="input" placeholder="ex. Mise à disposition — séminaire" />
          </label>
          <label className="field">
            <span>TVA %</span>
            <input name="vat_rate" type="number" step="0.01" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="input" />
          </label>
          <label className="field">
            <span>Note</span>
            <textarea name="notes" className="input min-h-16" />
          </label>
        </section>
        <section className="bg-ink p-5 text-paper">
          <div className="flex justify-between text-sm text-paper/60"><span>Total HT</span><span className="num">{num(ht, 2)}</span></div>
          <div className="mt-1 flex justify-between text-sm text-paper/60"><span>TVA</span><span className="num">{num((ht * rate) / 100, 2)}</span></div>
          <div className="mt-3 flex items-end justify-between border-t border-white/10 pt-3">
            <span className="eyebrow text-sun">TTC</span>
            <span className="display num text-2xl">{num(ht * (1 + rate / 100), 2)}</span>
          </div>
        </section>
        <button className="btn btn-sun w-full">Créer la facture</button>
      </aside>
    </form>
  );
}
