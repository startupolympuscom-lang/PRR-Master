/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Camera, CheckCircle2, FileSignature, FileText, Printer, Trash2, XCircle } from "lucide-react";
import { getBooking, getClient, getInspection, listInvoices, listPayments } from "@/lib/repo";
import { ANGLES, EXTRA_SHOTS, FORMULAS, PAYMENT_METHODS } from "@/lib/defaults";
import { date, fullName, mad, num } from "@/lib/format";
import { DamageSheet } from "@/components/DamageDiagram";
import type { Inspection } from "@/lib/types";
import { invoiceFromBookingAction, markFullyPaid, recordPayment, removePayment, saveBookingNotes, setBookingStatus, setInvoicePaidAction } from "../../../actions";
import { PageHead, Panel, PayBadge, Progress, StatusBadge } from "../../../ui";
import { EmailLogPanel } from "../../../EmailLogPanel";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { emailLogFor, mailConfigured, siteUrl } from "@/lib/mail";
import { waLink } from "@/lib/whatsapp";

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await getBooking(id);
  if (!b) notFound();
  const [client, payments, checkout, checkin, invoices, emails, base] = await Promise.all([
    getClient(b.client_id),
    listPayments(b.id),
    getInspection(b.id, "checkout"),
    getInspection(b.id, "checkin"),
    listInvoices(`WHERE i.booking_id = $1`, [b.id]),
    emailLogFor({ bookingId: b.id }),
    siteUrl(),
  ]);
  const waClient = b.phone
    ? waLink(
        b.phone,
        `Bonjour ${b.first_name}, ici Prestige Rent Road. Votre réservation ${b.ref} (${b.car_brand} ${b.car_model}, ${date(b.start_at, true)}). Votre contrat : ${base}/contrat/${b.ref}?t=${b.token}`,
      )
    : null;
  const paid = Number(b.paid);
  const total = Number(b.total);
  const meta = (() => {
    try {
      return JSON.parse(b.signer_meta || "{}");
    } catch {
      return {};
    }
  })();
  const lld = b.formula === "lld";
  const schedule = invoices.filter((i) => i.kind === "lld").sort((a, z) => a.due_date.localeCompare(z.due_date));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHead
        eyebrow={`${FORMULAS[b.formula].title} · créée le ${date(b.created_at, true)}`}
        title={
          <span className="flex flex-wrap items-center gap-4">
            {b.ref} <StatusBadge status={b.status} />
          </span>
        }
      >
        <Link href={`/contrat/${b.ref}`} className="btn btn-ghost btn-sm" target="_blank">
          <Printer size={14} /> <span>Contrat</span>
        </Link>
        {waClient && (
          <a href={waClient} target="_blank" rel="noreferrer" className="btn btn-sm bg-[#25D366] text-ink hover:bg-[#1fbe5a]">
            <WhatsAppIcon size={14} /> WhatsApp client
          </a>
        )}
        {b.status === "pending" && (
          <>
            <form action={setBookingStatus.bind(null, b.id, "confirmed")}>
              <button className="btn btn-ink btn-sm"><CheckCircle2 size={14} /> Confirmer</button>
            </form>
            <form action={setBookingStatus.bind(null, b.id, "cancelled")}>
              <button className="btn btn-sm text-bad ring-1 ring-bad/30 hover:bg-bad/5"><XCircle size={14} /> Refuser</button>
            </form>
          </>
        )}
        {(b.status === "confirmed" || b.status === "pending") && (
          <Link href={`/admin/reservations/${b.id}/etat-des-lieux/depart`} className="btn btn-sun btn-sm">
            <Camera size={14} /> État des lieux départ
          </Link>
        )}
        {b.status === "active" && (
          <Link href={`/admin/reservations/${b.id}/etat-des-lieux/retour`} className="btn btn-sun btn-sm">
            <Camera size={14} /> Retour du véhicule
          </Link>
        )}
        {b.status === "confirmed" && (
          <form action={setBookingStatus.bind(null, b.id, "cancelled")}>
            <button className="btn btn-sm text-bad ring-1 ring-bad/30 hover:bg-bad/5">Annuler</button>
          </form>
        )}
      </PageHead>

      {b.status === "returned" && (
        <div className={`flex items-center gap-3 px-5 py-4 ${b.return_condition === "damaged" ? "bg-bad/10 text-bad" : "bg-ok/10 text-ok"}`}>
          {b.return_condition === "damaged" ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
          <b>{b.return_condition === "damaged" ? "Véhicule restitué AVEC dommages" : "Véhicule restitué sans dommage"}</b>
          <span className="text-sm opacity-80">— voir la comparaison départ / retour ci-dessous.</span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Client" action={<Link href={`/admin/clients/${b.client_id}`} className="text-xs font-semibold hover:underline">Fiche</Link>}>
          <p className="display-soft text-xl">{fullName(client)}</p>
          {client?.company && <p className="text-sm text-mute">{client.company}</p>}
          <dl className="mt-4 space-y-1.5 text-sm">
            <Info k="Téléphone" v={<a href={`tel:${client?.phone}`} className="hover:underline">{client?.phone}</a>} />
            <Info k="E-mail" v={client?.email} />
            <Info k="CIN / passeport" v={client?.id_number} />
            <Info k="Permis" v={client?.license_number} />
            <Info k="Adresse" v={client?.address} />
            {b.second_driver?.last_name && <Info k="2ᵉ conducteur" v={`${b.second_driver.first_name} ${b.second_driver.last_name}`} />}
          </dl>
        </Panel>

        <Panel title="Location">
          <p className="display-soft text-xl">
            {b.car_brand} {b.car_model}
          </p>
          <p className="text-sm text-mute">{b.car_plate}</p>
          <dl className="mt-4 space-y-1.5 text-sm">
            <Info k="Départ" v={date(b.start_at, true)} />
            <Info k={lld ? "Fin" : "Retour"} v={date(b.end_at, true)} />
            <Info k="Durée" v={lld ? `${b.months} mois` : `${b.quantity} jour(s)`} />
            <Info k="Livraison" v={b.pickup_location} />
            <Info k="Retour" v={b.return_location} />
            <Info k="Tarif" v={b.breakdown} />
            <Info k="Caution" v={b.deposit ? mad(b.deposit) : "—"} />
          </dl>
        </Panel>

        <Panel title="Contrat">
          {b.signed_at ? (
            <>
              <p className="flex items-center gap-2 font-semibold text-ok">
                <FileSignature size={16} /> Signé électroniquement
              </p>
              <img src={b.signature ?? ""} alt="Signature" className="mt-3 h-20 w-auto bg-paper p-2" />
              <dl className="mt-3 space-y-1.5 text-xs">
                <Info k="Signataire" v={b.signer_name} />
                <Info k="Horodatage" v={date(b.signed_at, true)} />
                <Info k="Adresse IP" v={meta.ip || "—"} />
              </dl>
            </>
          ) : (
            <p className="text-sm text-mute">Contrat créé au comptoir — à faire signer sur papier lors de la remise des clés.</p>
          )}
          <Link href={`/contrat/${b.ref}`} target="_blank" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold hover:underline">
            <FileText size={14} /> Ouvrir / imprimer le contrat
          </Link>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Paiement" action={<PayBadge total={total} paid={paid} method={b.payment_method} />}>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-mute">Total</p>
              <p className="display-soft num text-2xl">{num(total)}</p>
            </div>
            <div>
              <p className="text-xs text-mute">Encaissé</p>
              <p className="display-soft num text-2xl text-ok">{num(paid)}</p>
            </div>
            <div>
              <p className="text-xs text-mute">Reste</p>
              <p className="display-soft num text-2xl">{num(Math.max(0, total - paid))}</p>
            </div>
          </div>
          <div className="mt-4">
            <Progress value={total ? paid / total : 0} tone="ok" />
          </div>
          <p className="mt-3 text-sm text-mute">
            Mode choisi : <b className="text-ink">{PAYMENT_METHODS[b.payment_method]}</b>
          </p>

          {payments.length > 0 && (
            <ul className="mt-5 divide-y divide-ink/6 border-y border-ink/6 text-sm">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2">
                  <span className="w-24 text-mute">{date(p.date)}</span>
                  <span className="flex-1">{p.note || "Paiement"} {p.method && <span className="text-mute">· {PAYMENT_METHODS[p.method] ?? p.method}</span>}</span>
                  <span className="num font-semibold">{mad(p.amount, { decimals: true })}</span>
                  <form action={removePayment.bind(null, p.id)}>
                    <button className="text-mute hover:text-bad" title="Supprimer"><Trash2 size={14} /></button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <form action={recordPayment.bind(null, b.id)} className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_1.2fr_auto]">
            <input name="amount" type="number" step="0.01" min="0" placeholder="Montant MAD" className="input h-10" required />
            <input name="date" type="date" defaultValue={today} className="input h-10" />
            <select name="method" className="input h-10" defaultValue={b.payment_method}>
              {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <button className="btn btn-ink btn-sm h-10">Enregistrer</button>
            <input name="note" placeholder={lld ? "Note (ex. loyers janv.–mars reçus avant le site)" : "Note (facultatif)"} className="input h-10 md:col-span-4" />
          </form>
          {lld && <p className="mt-2 text-xs text-mute">LLD : un paiement solde automatiquement les échéances les plus anciennes. Utilisez-le aussi pour saisir les paiements déjà reçus.</p>}
          {paid < total && (
            <form action={markFullyPaid.bind(null, b.id)} className="mt-4">
              <button className="text-sm font-semibold underline-offset-4 hover:underline">Marquer comme entièrement payé ({mad(total - paid)})</button>
            </form>
          )}
        </Panel>

        <Panel title="Notes & facturation">
          <form action={saveBookingNotes.bind(null, b.id)} className="space-y-3">
            <select name="payment_method" defaultValue={b.payment_method} className="input h-10">
              {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <textarea name="notes" defaultValue={b.notes} className="input" placeholder="Notes internes" />
            <button className="btn btn-ghost btn-sm"><span>Enregistrer</span></button>
          </form>
          <div className="mt-6 border-t border-ink/8 pt-5">
            {!lld && (
              <form action={invoiceFromBookingAction.bind(null, b.id)}>
                <button className="btn btn-ink btn-sm">
                  <FileText size={14} /> {invoices.length ? "Ouvrir la facture" : "Générer la facture"}
                </button>
              </form>
            )}
            {!lld &&
              invoices.map((i) => (
                <Link key={i.id} href={`/admin/factures/${i.id}`} className="mt-3 flex justify-between text-sm hover:underline">
                  <span>{i.number}</span>
                  <span>{mad(i.ttc, { decimals: true })} · {i.status === "paid" ? "payée" : "à payer"}</span>
                </Link>
              ))}
            {lld && <p className="text-sm text-mute">Les factures mensuelles sont générées automatiquement à la confirmation (voir échéancier).</p>}
          </div>
        </Panel>
      </div>

      {lld && (
        <Panel id="echeancier" title={`Échéancier LLD · ${schedule.filter((i) => i.status === "paid").length}/${schedule.length} payées`}>
          {schedule.length === 0 ? (
            <div className="flex items-center justify-between">
              <p className="text-sm text-mute">L&apos;échéancier sera créé à la confirmation du contrat.</p>
              <form action={invoiceFromBookingAction.bind(null, b.id)}>
                <button className="btn btn-ink btn-sm">Générer maintenant</button>
              </form>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {schedule.map((inv, i) => {
                const overdue = inv.status === "unpaid" && inv.due_date <= today;
                return (
                  <div key={inv.id} className={`flex items-center gap-3 p-3 ring-1 ${inv.status === "paid" ? "bg-ok/5 ring-ok/20" : overdue ? "bg-bad/5 ring-bad/25" : "ring-ink/10"}`}>
                    <span className="display w-8 text-lg text-ink/30">{String(i + 1).padStart(2, "0")}</span>
                    <Link href={`/admin/factures/${inv.id}`} className="min-w-0 flex-1 hover:underline">
                      <p className="text-sm font-semibold">{new Date(inv.due_date).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</p>
                      <p className="text-xs text-mute">{inv.number} · {mad(inv.ttc)}</p>
                    </Link>
                    <form action={setInvoicePaidAction.bind(null, inv.id, inv.status !== "paid", b.payment_method)}>
                      <button className={`tag ${inv.status === "paid" ? "bg-ok text-white" : overdue ? "bg-bad text-white" : "bg-ink/8"}`}>
                        {inv.status === "paid" ? "Payée" : overdue ? "Échue" : "À venir"}
                      </button>
                    </form>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-3 text-xs text-mute">Cliquez sur le statut pour basculer payée / non payée.</p>
        </Panel>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <InspectionPanel title="État des lieux — départ" i={checkout} href={`/admin/reservations/${b.id}/etat-des-lieux/depart`} />
        <InspectionPanel title="État des lieux — retour" i={checkin} href={b.status === "active" || checkin ? `/admin/reservations/${b.id}/etat-des-lieux/retour` : null} previous={checkout?.damages} />
      </div>
      <EmailLogPanel rows={emails} configured={mailConfigured()} />
    </div>
  );
}

function Info({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-mute">{k}</dt>
      <dd className="text-right font-medium">{v || "—"}</dd>
    </div>
  );
}

function InspectionPanel({ title, i, href, previous }: { title: string; i: Inspection | null; href: string | null; previous?: Inspection["damages"] }) {
  const shots = [...ANGLES, ...EXTRA_SHOTS];
  return (
    <Panel title={title} action={href && <Link href={href} className="text-xs font-semibold hover:underline">{i ? "Modifier" : "Commencer"}</Link>}>
      {!i ? (
        <p className="text-sm text-mute">Pas encore réalisé.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-1.5">
            {shots.map((s) => {
              const ph = i.photos.find((p) => p.angle === s.key);
              return (
                <div key={s.key} className="relative aspect-[4/3] bg-paper-2">
                  {ph ? (
                    <a href={`/api/photos/${ph.photo_id}`} target="_blank" rel="noreferrer">
                      <img src={`/api/photos/${ph.photo_id}`} alt={s.label} className="h-full w-full object-cover" />
                    </a>
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] text-mute">—</span>
                  )}
                  <span className="absolute bottom-0 left-0 bg-ink/80 px-1 text-[9px] text-paper">{s.label}</span>
                </div>
              );
            })}
          </div>
          <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
            <div className="text-ink">
              <DamageSheet damages={i.damages} previous={previous} compact={false} />
            </div>
            <dl className="space-y-1.5 text-sm">
              <Info k="Kilométrage" v={`${num(i.km)} km`} />
              <Info k="Carburant" v={`${i.fuel}%`} />
              <Info k="Dommages relevés" v={i.damages.length} />
              {i.condition && <Info k="Constat" v={i.condition === "damaged" ? "Avec dommages" : "Sans dommage"} />}
              <Info k="Réalisé le" v={date(i.created_at, true)} />
            </dl>
          </div>
          {i.damages.length > 0 && (
            <ul className="space-y-1 text-xs">
              {i.damages.map((d, n) => (
                <li key={d.id}>
                  <b>#{n + 1} {d.type === "R" ? "Rayure" : d.type === "B" ? "Bosse" : "Cassure"}</b> — {d.note || "sans précision"}
                </li>
              ))}
            </ul>
          )}
          {i.notes && <p className="text-sm text-ink/70">{i.notes}</p>}
        </div>
      )}
    </Panel>
  );
}
