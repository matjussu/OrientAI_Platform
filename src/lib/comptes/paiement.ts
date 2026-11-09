import { createHash, randomBytes } from "node:crypto"

import type Stripe from "stripe"

import { alerterMatteo } from "./alertes"
import { base } from "./base"
import { envoyerCourriel, type Courriel } from "./courriel"
import { courrielFinAcces, courrielMerciAchat, courrielParentFin, courrielParentRefus, courrielParentResiliation, courrielRefusRenouvellement, courrielResiliation } from "./gabarits"
import { sabotage } from "./sabotage"
import { droitOuvert, fermerDroit, ouvrirDroitNouveau, programmerFin, type Droit, type Offre as OffreDroit } from "./droits"
import { offreDeLaClasse } from "./offres"
import { CLES_PRIX, stripe, type Offre } from "./stripe"

/**
 * Stripe et les droits (étude v2, section 5.4). Le droit s'écrit par deux chemins, le retour de la page et le webhook, parfois en même
 * temps : tout passe donc par `ouvrirDroit`, idempotent par la clé `session:<id>`. Le compteur ne lit jamais Stripe, seulement `droits`.
 */
// Déplacés dans offres.ts (les e-mails en ont besoin hors du paiement) ; gardés ici pour les appelants.
export { LYCEE, offreDeLaClasse } from "./offres"

export async function finDeCampagne(offre: Offre): Promise<Date | null> {
  if (offre === "mois") return null
  const { rows } = await base().query<{ fin_acces: Date | null }>("SELECT fin_acces FROM campagnes WHERE pack = $1", [offre])
  return rows[0]?.fin_acces ?? null
}

/** Ouvre le droit d'une session payée. Rend false si elle ne l'est pas encore : l'écran affiche « activation en cours ». */
export async function ouvrirDepuisSession(session: Stripe.Checkout.Session): Promise<boolean> {
  const m = session.metadata ?? {}
  if (!m.compte_id || !m.offre_stripe) return false
  if (!sabotage("droit_sans_paiement") && (session.status !== "complete" || !["paid", "no_payment_required"].includes(session.payment_status))) return false
  const offre = m.offre_stripe as Offre
  const payeur = m.payeur === "parent" ? "parent" : "eleve"
  const { nouveau } = await ouvrirDroitNouveau({
    compteId: m.compte_id,
    source: "paiement",
    offre: offre === "mois" ? "mois" : "pack",
    payeur,
    finLe: (await finDeCampagne(offre)) ?? undefined,
    stripeAbonnement: typeof session.subscription === "string" ? session.subscription : session.subscription?.id,
    stripeClient: typeof session.customer === "string" ? session.customer : session.customer?.id,
    cleIdempotence: `session:${session.id}`,
  })
  if (m.lien_id) await base().query("UPDATE liens_parent SET etat = 'paye' WHERE id = $1", [m.lien_id])
  // Remerciement de l'élève qui paie lui-même (Matteo 14759) : jamais pour un parent, un code ou une attribution (seul ce chemin vient d'un
  // paiement). Une fois par paiement : porté par la création du droit, que seul un appel obtient (INSERT ... ON CONFLICT DO NOTHING sur
  // `session:<id>`), que le webhook, son rejeu ou le retour de page arrive le premier. Levier : `merci_sans_garde`.
  if (payeur === "eleve" && (nouveau || sabotage("merci_sans_garde"))) {
    const { rows } = await base().query<{ email: string }>("SELECT email FROM comptes WHERE id = $1", [m.compte_id])
    if (rows[0]) await prevenir([courrielMerciAchat(rows[0].email, offre)])
  }
  return true
}

/** Fin de période d'un abonnement (API récente : elle vit sur la ligne d'abonnement, lu dans les types du SDK 23.1.0). */
const finDePeriode = (a: Stripe.Subscription) => new Date(a.items.data[0].current_period_end * 1000)

async function compteDeLAbonnement(id: string): Promise<string | null> {
  const { rows } = await base().query<{ compte_id: string }>("SELECT compte_id FROM droits WHERE stripe_abonnement = $1 ORDER BY id DESC LIMIT 1", [id])
  return rows[0]?.compte_id ?? null
}

/** L'élève, et le parent s'il paie (étude v2, 5.4 : « avertir le parent par e-mail »). Un compte parti n'a plus de ligne : personne à prévenir. */
async function destinataires(compteId: string): Promise<{ eleve: string; parent: string | null; offre: Offre } | null> {
  const { rows } = await base().query<{ email: string; payeur: string | null; offre: OffreDroit | null; classe: string | null; email_parent: string | null }>(
    `SELECT c.email,
            (SELECT d.payeur FROM droits d WHERE d.compte_id = c.id ORDER BY d.id DESC LIMIT 1) AS payeur,
            (SELECT d.offre FROM droits d WHERE d.compte_id = c.id ORDER BY d.id DESC LIMIT 1) AS offre,
            (SELECT p.classe FROM profils p WHERE p.compte_id = c.id) AS classe,
            (SELECT l.email_parent FROM liens_parent l WHERE l.compte_id = c.id AND l.etat = 'paye' ORDER BY l.cree_le DESC LIMIT 1) AS email_parent
     FROM comptes c WHERE c.id = $1`,
    [compteId],
  )
  if (!rows[0]) return null
  return { eleve: rows[0].email, parent: rows[0].payeur === "parent" ? rows[0].email_parent : null, offre: offreDeLaClasse(rows[0].offre ?? "mois", rows[0].classe) }
}

const dateParis = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })

/** Le droit passe avant l'e-mail : une panne d'envoi ne fait pas rejouer l'événement. Elle se dit à Matteo, sans adresse. */
async function prevenir(courriels: Courriel[]): Promise<void> {
  for (const m of courriels) {
    try {
      await envoyerCourriel(m)
    } catch (e) {
      console.error(JSON.stringify({ level: "error", webhook: m.genre, erreur: (e as Error).message.slice(0, 160) }))
      await alerterMatteo("courriel-paiement", `E-mail de paiement non envoyé : ${m.genre}. Le droit, lui, est à jour.`)
    }
  }
}

async function courrielsDuRefus(compteId: string): Promise<Courriel[]> {
  const d = await destinataires(compteId)
  if (!d) return []
  return [courrielRefusRenouvellement(d.eleve, Boolean(d.parent)), ...(d.parent ? [courrielParentRefus(d.parent)] : [])]
}

async function courrielsDeLaResiliation(compteId: string, fin: Date): Promise<Courriel[]> {
  const d = await destinataires(compteId)
  if (!d) return []
  return [courrielResiliation(d.eleve, dateParis(fin)), ...(d.parent ? [courrielParentResiliation(d.parent, dateParis(fin))] : [])]
}

async function courrielsDeLaFin(compteId: string): Promise<Courriel[]> {
  const d = await destinataires(compteId)
  if (!d) return []
  return [courrielFinAcces(d.eleve, d.offre), ...(d.parent ? [courrielParentFin(d.parent)] : [])]
}

/**
 * Un événement de Stripe, une seule fois (`evenements_stripe`). Traité avant d'être retenu : s'il échoue, la ligne n'existe pas et le
 * renvoi de Stripe le rejoue. Tout ce qui écrit ici est idempotent, donc deux livraisons simultanées ne font pas de double droit.
 */
export async function traiterEvenement(e: Stripe.Event): Promise<void> {
  const { rows } = await base().query("SELECT 1 FROM evenements_stripe WHERE id = $1", [e.id])
  if (rows.length) return
  // Deux livraisons simultanées peuvent passer ce contrôle : l'e-mail attend de savoir laquelle a retenu l'événement.
  let apresRetenue: Courriel[] = []
  // La fin d'accès a déjà sa garde : seul celui qui ferme le droit prévient, webhook ou tâche quotidienne.
  let tout_de_suite: Courriel[] = []
  switch (e.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await ouvrirDepuisSession(e.data.object)
      break
    case "customer.subscription.updated": {
      const a = e.data.object
      const compteId = await compteDeLAbonnement(a.id)
      if (!compteId) break
      await programmerFin({ compteId, finLe: a.cancel_at_period_end ? finDePeriode(a) : null })
      // Forme lue sur un vrai événement en mode test, le 05/11 : cet événement arrive pour tout changement, et seule la bascule vaut résiliation. `resilier()` et le portail passent tous deux par ici.
      if (a.cancel_at_period_end && e.data.previous_attributes?.cancel_at_period_end === false) apresRetenue = await courrielsDeLaResiliation(compteId, finDePeriode(a))
      break
    }
    case "customer.subscription.deleted": {
      const compteId = await compteDeLAbonnement(e.data.object.id)
      if (compteId && ((await fermerDroit({ compteId, motif: "fin", cleIdempotence: e.id })) || sabotage("courriels_paiement_sans_garde"))) tout_de_suite = await courrielsDeLaFin(compteId)
      break
    }
    case "invoice.payment_failed": {
      // Un renouvellement, pas un premier paiement, que l'écran dit déjà. Une fois par facture : Stripe relance plusieurs fois (`attempt_count`). L'abonnement se lit dans `parent` : la facture n'a plus de champ `subscription` (mesuré le 05/11, API 2026-10-28).
      const f = e.data.object
      const abonnement = f.parent?.subscription_details?.subscription
      const id = typeof abonnement === "string" ? abonnement : abonnement?.id
      if (f.billing_reason !== "subscription_cycle" || f.attempt_count !== 1 || !id) break
      const compteId = await compteDeLAbonnement(id)
      if (compteId) apresRetenue = await courrielsDuRefus(compteId)
      break
    }
    case "charge.refunded":
    case "charge.dispute.created": {
      const compteId = await compteDeLaCharge(e.data.object)
      if (compteId) await fermerDroit({ compteId, motif: e.type === "charge.refunded" ? "rembourse" : "litige", cleIdempotence: e.id })
      break
    }
    default:
  }
  const { rows: retenu } = await base().query("INSERT INTO evenements_stripe (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id", [e.id])
  await prevenir(tout_de_suite)
  if (retenu.length || sabotage("courriels_paiement_sans_garde")) await prevenir(apresRetenue)
}

async function compteDeLaCharge(o: Stripe.Charge | Stripe.Dispute): Promise<string | null> {
  const client = "customer" in o && o.customer ? (typeof o.customer === "string" ? o.customer : o.customer.id) : null
  if (client) {
    const { rows } = await base().query<{ compte_id: string }>("SELECT compte_id FROM droits WHERE stripe_client = $1 ORDER BY id DESC LIMIT 1", [client])
    if (rows[0]) return rows[0].compte_id
  }
  const m = "metadata" in o ? o.metadata : null
  return m?.compte_id ?? null
}

export async function resilier(compteId: string): Promise<Droit | null> {
  const d = await droitOuvert(compteId)
  if (!d?.stripe_abonnement) return null
  const a = await stripe().subscriptions.update(d.stripe_abonnement, { cancel_at_period_end: true })
  await programmerFin({ compteId, finLe: finDePeriode(a) })
  return d
}

export async function reprendre(compteId: string): Promise<Droit | null> {
  const d = await droitOuvert(compteId)
  if (!d?.stripe_abonnement) return null
  await stripe().subscriptions.update(d.stripe_abonnement, { cancel_at_period_end: false })
  await programmerFin({ compteId, finLe: null })
  return d
}

// ---- Le lien au parent : jeton haché en base, jamais en clair. Durée de 7 jours supposée (étude v2, section 4). ----
export const DUREE_LIEN_MS = 7 * 24 * 3600 * 1000
export const ENVOIS_PAR_JOUR = 3

export const hacherJeton = (j: string) => createHash("sha256").update(j).digest("hex")

/**
 * L'adresse du parent sans achat (ordre 2026-11-09-1455, pièce E ; décision D7 de Matteo, 09/11) : effacée 30 jours après l'expiration
 * de son lien. Toute la ligne part : elle ne sert qu'à cette demande. Avec un achat (`paye`, `resilie`), elle reste avec l'achat (lettre
 * de confirmation, résiliation, fin d'accès). Étape de la tâche quotidienne ; rend le nombre de lignes effacées.
 */
export const RETENUE_LIEN_PARENT_JOURS = 30
export async function purgerLiensParentSansAchat(): Promise<number> {
  const { rowCount } = await base().query(
    `DELETE FROM liens_parent WHERE expire_le < now() - ($1 || ' days')::interval AND etat ${sabotage("purge_parent_achats") ? "IS NOT NULL" : "IN ('envoye', 'refuse', 'expire')"}`,
    [sabotage("purge_parent_inerte") ? "36500" : String(RETENUE_LIEN_PARENT_JOURS)],
  )
  return rowCount ?? 0
}
export const nouveauJeton = () => randomBytes(32).toString("base64url")

export type LienParent = { id: string; compte_id: string; email_parent: string; offre: string; etat: string; expire_le: Date }

export async function lireLien(jeton: string): Promise<LienParent | null> {
  const { rows } = await base().query<LienParent>("SELECT id, compte_id, email_parent, offre, etat, expire_le FROM liens_parent WHERE jeton_hache = $1", [hacherJeton(jeton)])
  return rows[0] ?? null
}

export const etatDuLien = (l: LienParent, maintenant = new Date()) => {
  if (l.etat === "paye") return "utilise"
  if (l.etat === "refuse") return "refuse"
  if (l.etat === "expire" || l.expire_le <= maintenant) return "expire"
  return "ouvert"
}

/** Vente arrêtée d'un pack dont la date manque : on ne promet pas un accès sans fin connue (Mon Master, étude v2, 8.1). */
export async function prixAffiches() {
  const s = stripe()
  const cles = Object.values(CLES_PRIX)
  const { data } = await s.prices.list({ lookup_keys: cles, active: true, limit: cles.length })
  const format = (montant: number | null, devise: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: devise, minimumFractionDigits: montant !== null && montant % 100 ? 2 : 0 }).format((montant ?? 0) / 100).replace(/ | /g, " ")
  const de = (cle: string) => {
    const p = data.find((x) => x.lookup_key === cle)
    return p ? format(p.unit_amount, p.currency) : null
  }
  return { mois: de(CLES_PRIX.mois), pack_parcoursup: de(CLES_PRIX.pack_parcoursup), pack_monmaster: de(CLES_PRIX.pack_monmaster) }
}
