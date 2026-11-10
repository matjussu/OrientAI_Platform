/**
 * Rétractation en ligne (ordre 2026-11-09-1455, pièce A). Textes lus le 09/11 dans leur version en vigueur, extraits dans
 * `_orientai-ref/pages-legales-2026-11-09/textes-officiels/code-consommation-extraits.txt` :
 * - L221-21 al. 3 et D221-5 : fonction « renoncer au contrat ici », déclaration (nom et prénom, contrat, moyen de recevoir l'accusé),
 *   « confirmer la rétractation », accusé sur support durable avec le contenu de la déclaration, sa date et son heure ;
 * - L221-24 : remboursement sous 14 jours, sur le même moyen de paiement ;
 * - L221-25 : au prorata seulement si l'élève a demandé à commencer tout de suite (`droits.demarrage_immediat_le`, posé par la pièce B),
 *   sinon « aucune somme n'est due ».
 *
 * Qui se rétracte : celui qui a payé, donc qui a conclu le contrat. L'élève depuis Mon compte, le parent payeur depuis son lien (D215-1 :
 * pas d'espace personnel imposé, même logique que la résiliation). Un droit ouvert par un code ou par Matteo n'a rien coûté : rien à rétracter.
 *
 * Ordre des gestes : la déclaration s'écrit et le droit se ferme dans une transaction, puis l'accusé part, puis l'abonnement s'annule et le
 * remboursement part. Une panne après la transaction n'annule rien : la ligne reste à finir, la tâche quotidienne la reprend
 * (`finirRetractations`), et Matteo est prévenu. Le délai légal de remboursement (14 jours) laisse la place à 13 reprises.
 */
import type { PoolClient } from "pg"
import type Stripe from "stripe"

import { alerterMatteo } from "./alertes"
import { base } from "./base"
import { chiffrer, cleDuCompte, dechiffrer } from "./chiffre"
import { envoyerCourriel } from "./courriel"
import type { Offre as OffreDroit, Payeur } from "./droits"
import { courrielAccuseRetractation } from "./gabarits"
import { NOM_OFFRE, offreDuCompte } from "./offres"
import { sabotage } from "./sabotage"
import { annulerAbonnement, stripe } from "./stripe"

const JOUR_MS = 86_400_000

// ---- Le délai ----

const PARIS = "Europe/Paris"
const jourDeParis = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(d) // AAAA-MM-JJ

/** Décalage de Paris à cet instant, en minutes (60 l'hiver, 120 l'été). */
function decalageParis(d: Date): number {
  const nom = new Intl.DateTimeFormat("en-US", { timeZone: PARIS, timeZoneName: "longOffset" }).formatToParts(d).find((p) => p.type === "timeZoneName")?.value ?? "GMT"
  const m = nom.match(/GMT([+-])(\d{2}):(\d{2})/)
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0
}

/** Minuit à Paris au début du jour donné (année, mois 1-12, jour). */
function minuitParis(a: number, m: number, j: number): Date {
  const utc = Date.UTC(a, m - 1, j)
  let t = utc - decalageParis(new Date(utc)) * 60_000
  t = utc - decalageParis(new Date(t)) * 60_000
  return new Date(t)
}

/** Dimanche de Pâques (algorithme grégorien anonyme), pour les fériés mobiles. */
function paques(a: number): [number, number] {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3)
  const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, n = (32 + 2 * f + 2 * k - i - l) % 7, o = Math.floor((b + 11 * i + 22 * n) / 451)
  return [Math.floor((i + n - 7 * o + 114) / 31), ((i + n - 7 * o + 114) % 31) + 1]
}

function ferie(a: number, m: number, j: number): boolean {
  const fixes = ["1-1", "5-1", "5-8", "7-14", "8-15", "11-1", "11-11", "12-25"]
  if (fixes.includes(`${m}-${j}`)) return true
  const [pm, pj] = paques(a)
  const p = Date.UTC(a, pm - 1, pj)
  return [1, 39, 50].some((dec) => {
    const x = new Date(p + dec * JOUR_MS)
    return x.getUTCMonth() + 1 === m && x.getUTCDate() === j
  })
}

/**
 * Fin du délai : il court « à compter du jour de la conclusion du contrat » (L221-18 1°), et L221-19 en fixe le calcul (texte lu par
 * Jarvis le 09/11 sur codes.droit.org, édition du jour) : 1° le jour de la conclusion ne compte pas ; 2° le délai court du début de la
 * première heure du premier jour jusqu'à la fin de la dernière heure du dernier jour ; 3° « Si ce délai expire un samedi, un dimanche
 * ou un jour férié ou chômé, il est prorogé jusqu'au premier jour ouvrable suivant. » Heure de Paris. Fériés : les onze de la
 * métropole, lundi de Pentecôte compris ; ceux d'Alsace-Moselle et d'outre-mer ne sont pas comptés (un jour de moins au pire, à revoir
 * si des élèves de ces régions s'inscrivent).
 */
export function finDuDelai(achat: Date): Date {
  const [a, m, j] = jourDeParis(achat).split("-").map(Number)
  const dernier = new Date(Date.UTC(a, m - 1, j + 14))
  while ([0, 6].includes(dernier.getUTCDay()) || ferie(dernier.getUTCFullYear(), dernier.getUTCMonth() + 1, dernier.getUTCDate())) dernier.setUTCDate(dernier.getUTCDate() + 1)
  return minuitParis(dernier.getUTCFullYear(), dernier.getUTCMonth() + 1, dernier.getUTCDate() + 1)
}

// ---- Le montant ----

/**
 * Ce qui revient à l'élève, en centimes. Sans demande expresse de commencer tout de suite : tout (L221-25 al. 3). Avec : le prix moins la
 * part fournie jusqu'à la déclaration, « proportionné au prix total » (L221-25 al. 2), en jours écoulés entiers (décision de Jarvis dans
 * l'ordre : « au prorata des jours » ; un jour entamé n'est pas compté, l'arrondi va toujours à l'élève). Période : le mois payé pour
 * Premium, de l'achat à la fin de l'accès pour un pack.
 */
export function montantARembourser(p: { paye: number; achat: Date; finPeriode: Date; declaration: Date; demarrageImmediat: boolean }): number {
  if (!p.demarrageImmediat && !sabotage("retractation_prorata_sans_case")) return p.paye
  const total = Math.max(1, Math.round((p.finPeriode.getTime() - p.achat.getTime()) / JOUR_MS))
  const ecoules = Math.min(total, Math.max(0, Math.floor((p.declaration.getTime() - p.achat.getTime()) / JOUR_MS)))
  const du = Math.floor((p.paye * ecoules) / total)
  return p.paye - du
}

/** Le mois payé finit le même jour du mois suivant ; un 31 janvier tombe sur le 3 mars, comme le ferait `setUTCMonth`. Arrondi sans effet sur un mois de 28 à 31 jours. */
const unMoisApres = (d: Date) => {
  const x = new Date(d)
  x.setUTCMonth(x.getUTCMonth() + 1)
  return x
}

// ---- Le contrat visé ----

interface LigneDroit {
  id: string
  compte_id: string
  offre: OffreDroit
  payeur: Payeur
  source: string
  debut_le: Date
  fin_le: Date | null
  ferme_le: Date | null
  stripe_abonnement: string | null
  cle_idempotence: string
  demarrage_immediat_le: Date | null
}

export interface Contrat {
  reference: string
  offre: OffreDroit
  libelle: string
  achete_le: string
  jusqu_au: string
  /** La demande de commencer tout de suite (pièce B) : l'écran dit alors que la part écoulée reste due. */
  demarrage_immediat: boolean
  /** Premium : fin du premier mois payé, pour « Garder mon abonnement jusqu'au [date] ». Pendant le délai, c'est toujours le premier mois. */
  fin_mois_paye: string | null
}

const dateLongue = (d: Date) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: PARIS }).format(d)
const heureParis = (d: Date) => new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: PARIS }).format(d)

/**
 * Le dernier achat payé de ce compte par ce payeur, encore dans son délai, sans déclaration. Null : pas de choix « être remboursé ».
 * Le délai court une seule fois, depuis l'achat (L221-18 1° : « à compter du jour de la conclusion du contrat ») : un renouvellement
 * mensuel n'ouvre pas de droit nouveau, il ne fait que facturer le même (`droits.debut_le` ne bouge pas, voir paiement.ts).
 */
async function droitRetractable(compteId: string, par: Payeur, maintenant: Date, lecteur: Pick<PoolClient, "query"> = base(), verrou = false): Promise<LigneDroit | null> {
  const { rows } = await lecteur.query<LigneDroit>(
    `SELECT d.* FROM droits d
     WHERE d.compte_id = $1 AND d.source = 'paiement' AND (d.payeur = $2 OR $4) AND d.ferme_le IS NULL AND d.debut_le > $3::timestamptz - interval '30 days'
       AND NOT EXISTS (SELECT 1 FROM retractations r WHERE r.droit_id = d.id)
     ORDER BY d.id DESC LIMIT 1${verrou ? " FOR UPDATE" : ""}`,
    [compteId, par, maintenant, sabotage("retractation_autre_compte")],
  )
  const d = rows[0]
  if (!d) return null
  if (maintenant >= finDuDelai(new Date(d.debut_le)) && !sabotage("retractation_hors_delai")) return null
  return d
}

async function decrireContrat(d: LigneDroit): Promise<Contrat> {
  const offre = await offreDuCompte(d.compte_id, d.offre)
  const achat = new Date(d.debut_le)
  const nom = offre === "mois" ? `${NOM_OFFRE.mois} au mois` : NOM_OFFRE[offre]
  return {
    reference: `C-${d.id}`,
    offre: d.offre,
    libelle: `${nom}, acheté le ${dateLongue(achat)}`,
    achete_le: achat.toISOString(),
    jusqu_au: finDuDelai(achat).toISOString(),
    demarrage_immediat: Boolean(d.demarrage_immediat_le),
    fin_mois_paye: d.offre === "mois" ? unMoisApres(achat).toISOString() : null,
  }
}

export async function contratRetractable(compteId: string, par: Payeur, maintenant = new Date()): Promise<Contrat | null> {
  const d = await droitRetractable(compteId, par, maintenant)
  return d ? decrireContrat(d) : null
}

/** La dernière déclaration de ce compte, pour que l'écran dise « reçue » au lieu de rouvrir le bouton. */
export async function derniereDeclaration(compteId: string, par: Payeur): Promise<{ declaree_le: string } | null> {
  const { rows } = await base().query<{ declaree_le: Date }>("SELECT declaree_le FROM retractations WHERE compte_id = $1 AND par = $2 AND declaree_le > now() - interval '30 days' ORDER BY id DESC LIMIT 1", [compteId, par])
  return rows[0] ? { declaree_le: new Date(rows[0].declaree_le).toISOString() } : null
}

// ---- La déclaration ----

export interface Declaration {
  prenom: string
  nom: string
  email: string
  /** « Pourquoi partez-vous ? », facultatif (Matteo 14894) : chiffré avec la déclaration, jamais dans l'accusé ni dans la console. */
  raison?: string
}

export type ResultatRetractation =
  | { ok: true; declaree_le: string; accuse: boolean; rembourse: boolean }
  | { ok: false; code: "AUCUN_CONTRAT" | "VALIDATION_ERROR" }

const COURRIEL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function validerDeclaration(x: unknown): Declaration | null {
  const o = (x ?? {}) as Record<string, unknown>
  const champ = (k: string) => (typeof o[k] === "string" ? (o[k] as string).trim() : "")
  const raison = champ("raison").slice(0, 500)
  const d: Declaration = { prenom: champ("prenom").slice(0, 80), nom: champ("nom").slice(0, 80), email: champ("email").slice(0, 200).toLowerCase(), ...(raison ? { raison } : {}) }
  if (!d.prenom || !d.nom || !COURRIEL.test(d.email)) return null
  return d
}

const contexteDeclaration = (id: string) => `retractation:${id}`

/**
 * Enregistre la déclaration et ferme le droit, dans une transaction et sous verrou : deux confirmations simultanées n'écrivent qu'une
 * ligne (index unique sur `droit_id`). Puis accusé, annulation, remboursement, chacun rattrapable par la tâche.
 */
export async function retracter(compteId: string, par: Payeur, decl: Declaration, maintenant = new Date()): Promise<ResultatRetractation> {
  const client = await base().connect()
  let id: string
  let contrat: Contrat
  try {
    await client.query("BEGIN")
    const d = await droitRetractable(compteId, par, maintenant, client, true)
    if (!d) {
      await client.query("ROLLBACK")
      return { ok: false, code: "AUCUN_CONTRAT" }
    }
    contrat = await decrireContrat(d)
    const session = d.cle_idempotence.startsWith("session:") ? d.cle_idempotence.slice("session:".length) : null
    if (!session) throw new Error(`droit ${d.id} payé sans session Stripe`)
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO retractations (droit_id, compte_id, par, declaration_chiffree, declaree_le, offre, achete_le, session_stripe, abonnement_stripe, demarrage_immediat)
       VALUES ($1, $2, $3, '', $4, $5, $6, $7, $8, $9) RETURNING id`,
      [d.id, compteId, par, maintenant, d.offre, d.debut_le, session, d.stripe_abonnement, Boolean(d.demarrage_immediat_le)],
    )
    id = rows[0].id
    const cle = await cleDuCompte(client, compteId)
    const contenu = JSON.stringify({ ...decl, contrat: `${contrat.libelle} (référence ${contrat.reference})` })
    await client.query("UPDATE retractations SET declaration_chiffree = $2 WHERE id = $1", [id, chiffrer(contenu, cle, contexteDeclaration(id))])
    // L'accès s'arrête avec le contrat : la part due, s'il y en a une, est comptée jusqu'à cet instant (L221-25 al. 2).
    if (!sabotage("retractation_droit_reste_ouvert")) await client.query("UPDATE droits SET ferme_le = $2, motif_fermeture = 'retracte' WHERE id = $1 AND ferme_le IS NULL", [d.id, maintenant])
    await client.query("COMMIT")
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {})
    throw e
  } finally {
    client.release()
  }
  const fini = await finirUne(id)
  return { ok: true, declaree_le: maintenant.toISOString(), accuse: fini.accuse, rembourse: fini.rembourse }
}

// ---- Accusé, annulation, remboursement : rejouables ----

interface LigneRetractation {
  id: string
  compte_id: string | null
  par: Payeur
  declaration_chiffree: string
  declaree_le: Date
  offre: OffreDroit
  achete_le: Date
  session_stripe: string
  abonnement_stripe: string | null
  demarrage_immediat: boolean
  accuse_envoye_le: Date | null
  abonnement_annule_le: Date | null
  rembourse_le: Date | null
  droit_fin_le: Date | null
}

async function lireLigne(id: string): Promise<LigneRetractation | null> {
  const { rows } = await base().query<LigneRetractation>(
    "SELECT r.*, (SELECT d.fin_le FROM droits d WHERE d.id = r.droit_id) AS droit_fin_le FROM retractations r WHERE r.id = $1",
    [id],
  )
  return rows[0] ?? null
}

async function envoyerAccuse(r: LigneRetractation): Promise<void> {
  if (!r.compte_id) throw new Error("compte supprimé avant l'accusé : déclaration illisible")
  const cle = await cleDuCompte(base(), r.compte_id)
  const decl = JSON.parse(dechiffrer(r.declaration_chiffree, cle, contexteDeclaration(r.id))) as Declaration & { contrat: string }
  const le = new Date(r.declaree_le)
  // La raison de départ reste dans la déclaration chiffrée : l'accusé ne reprend que ce que D221-5 demande.
  await envoyerCourriel(courrielAccuseRetractation(decl.email, { prenom: decl.prenom, nom: decl.nom, contrat: decl.contrat, email: decl.email, date: dateLongue(le), heure: heureParis(le) }))
  await base().query("UPDATE retractations SET accuse_envoye_le = now() WHERE id = $1", [r.id])
}

/**
 * Le paiement de l'achat, lu chez Stripe depuis sa session. Formes mesurées le 09/11 en mode test (API 2026-10-28) : une facture relue
 * avec `expand: ["payments"]` porte `payments.data[0].payment.payment_intent`. Session de paiement d'un pack : `payment_intent` (types du
 * SDK 23.1.0, non joué en réel).
 * Repli : le paiement réussi du client que Checkout a créé pour cette session, créé après elle. Pourquoi : dans les événements du compte
 * de test (09/11), `invoice_payment.paid` arrive 12 s après `checkout.session.completed`. Que `payments` soit VIDE dans cet intervalle
 * n'était pas mesuré : l'échec observé à ce moment-là venait de la clé d'idempotence (voir `rembourser`). Mesure du 09/11
 * (verify/case-demarrage.verif.mjs, une seule fois) : à l'ouverture du droit, la facture avait DÉJÀ son paiement. Le repli n'a donc
 * pas de justification établie : gardé parce qu'il ne coûte qu'un appel et ne rembourse que le paiement de ce client, à réexaminer.
 * Sans l'un ni l'autre, l'erreur remonte et la tâche quotidienne réessaie.
 */
async function paiementDeLAchat(sessionId: string): Promise<Stripe.PaymentIntent> {
  const s = stripe()
  const session = await s.checkout.sessions.retrieve(sessionId)
  let pi = session.payment_intent
  if (!pi && session.invoice) {
    const f = await s.invoices.retrieve(typeof session.invoice === "string" ? session.invoice : session.invoice.id, { expand: ["payments"] })
    pi = f.payments?.data?.[0]?.payment?.payment_intent ?? null
  }
  const client = typeof session.customer === "string" ? session.customer : session.customer?.id
  if (!pi && client && !sabotage("retractation_sans_repli_client")) {
    const { data } = await s.paymentIntents.list({ customer: client, created: { gte: session.created }, limit: 10 })
    pi = data.filter((x) => x.status === "succeeded").sort((x, y) => x.created - y.created)[0] ?? null
  }
  if (!pi) throw new Error(`session ${sessionId} : aucun paiement retrouvé`)
  return typeof pi === "string" ? s.paymentIntents.retrieve(pi) : pi
}

async function rembourser(r: LigneRetractation): Promise<void> {
  if (r.abonnement_stripe && !r.abonnement_annule_le) {
    if (!sabotage("retractation_sans_annuler")) await annulerAbonnement(r.abonnement_stripe)
    await base().query("UPDATE retractations SET abonnement_annule_le = now() WHERE id = $1", [r.id])
  }
  const pi = await paiementDeLAchat(r.session_stripe)
  const paye = pi.amount_received
  // Un montant illisible ne vaut jamais « rien à rendre » : l'étape échoue et se rejoue (un NaN marquait la ligne remboursée sans rien rembourser, vu le 09/11).
  if (!Number.isInteger(paye) || paye <= 0) throw new Error(`paiement ${pi.id} : montant reçu illisible`)
  const achat = new Date(r.achete_le)
  const finPeriode = r.offre === "mois" ? unMoisApres(achat) : r.droit_fin_le ? new Date(r.droit_fin_le) : unMoisApres(achat)
  const montant = montantARembourser({ paye, achat, finPeriode, declaration: new Date(r.declaree_le), demarrageImmediat: r.demarrage_immediat })
  let refund: string | null = null
  // Clé d'idempotence par ACHAT (la session Stripe) : rejoué, Stripe rend le même remboursement (mesuré le 09/11, même id rendu), jamais un
  // second. Pas l'id de la ligne : Stripe garde ses clés 24 h pour tout le compte, et une autre base sur le même compte (préversion, base
  // restaurée, base de test) repart à 1. Mesuré le 09/11 : « Keys for idempotent requests can only be used with the same parameters », remboursement bloqué.
  if (montant > 0) refund = (await stripe().refunds.create({ payment_intent: pi.id, amount: montant, metadata: { retractation: r.id, session: r.session_stripe } }, { idempotencyKey: sabotage("retractation_double_remboursement") ? undefined : `retractation:${r.session_stripe}` })).id
  await base().query("UPDATE retractations SET montant_paye = $2, montant_rembourse = $3, remboursement_stripe = $4, rembourse_le = now(), derniere_erreur = NULL WHERE id = $1", [r.id, paye, montant, refund])
}

async function finirUne(id: string): Promise<{ accuse: boolean; rembourse: boolean }> {
  const r = await lireLigne(id)
  if (!r) return { accuse: false, rembourse: false }
  let accuse = Boolean(r.accuse_envoye_le)
  let rembourse = Boolean(r.rembourse_le)
  // Compte supprimé avant l'envoi : sa clé est partie avec lui, la déclaration ne se relit plus. Le remboursement, lui, continue.
  if (!accuse && r.compte_id) {
    try {
      await envoyerAccuse(r)
      accuse = true
    } catch (e) {
      await noterPanne(id, "accuse", e)
    }
  }
  if (!rembourse) {
    try {
      await rembourser(r)
      rembourse = true
    } catch (e) {
      await noterPanne(id, "remboursement", e)
    }
  }
  return { accuse, rembourse }
}

async function noterPanne(id: string, etape: string, e: unknown): Promise<void> {
  // 500 et non 160 : le refus de Stripe du 09/11 (clé restreinte sans droit de remboursement) était coupé avant la ressource à activer.
  const msg = (e as Error).message.slice(0, 500)
  console.error(JSON.stringify({ level: "error", retractation: id, etape, erreur: msg }))
  await base().query("UPDATE retractations SET derniere_erreur = $2 WHERE id = $1", [id, `${etape} : ${msg}`])
  if (!sabotage("retractation_panne_muette")) await alerterMatteo("retractation", `Rétractation ${id} : ${etape} en panne (${msg}). Reprise par la tâche quotidienne ; délai légal de remboursement : 14 jours après la déclaration.`)
}

/** Étape de la tâche quotidienne : reprend ce qui n'a pas abouti. `echecs` fait passer l'étape en panne, donc une alerte de plus. */
export async function finirRetractations(): Promise<{ repris: number; echecs: number }> {
  const { rows } = await base().query<{ id: string; compte_id: string | null }>("SELECT id, compte_id FROM retractations WHERE rembourse_le IS NULL OR (accuse_envoye_le IS NULL AND compte_id IS NOT NULL) ORDER BY id LIMIT 50")
  let echecs = 0
  for (const { id, compte_id } of rows) {
    const f = await finirUne(id)
    if ((!f.accuse && compte_id) || !f.rembourse) echecs++
  }
  return { repris: rows.length, echecs }
}

/** Le remboursement d'une rétractation arrive aussi par le webhook : il est déjà traité ici, le partiel n'est pas un geste commercial. */
export async function estRemboursementDeRetractation(compteId: string): Promise<boolean> {
  const { rows } = await base().query("SELECT 1 FROM retractations WHERE compte_id = $1 AND declaree_le > now() - interval '30 days' LIMIT 1", [compteId])
  return rows.length > 0
}
