import { createHash, randomBytes } from "node:crypto"

import type Stripe from "stripe"

import { base } from "./base"
import { sabotage } from "./sabotage"
import { droitOuvert, fermerDroit, ouvrirDroit, programmerFin, type Droit, type Offre as OffreDroit } from "./droits"
import { CLES_PRIX, stripe, type Offre } from "./stripe"

/**
 * Stripe et les droits (étude v2, section 5.4). Le droit s'écrit par deux chemins, le retour de la page et le webhook, parfois en même
 * temps : tout passe donc par `ouvrirDroit`, idempotent par la clé `session:<id>`. Le compteur ne lit jamais Stripe, seulement `droits`.
 */
export const LYCEE = ["Seconde", "Première", "Terminale"]

export const offreDeLaClasse = (choix: OffreDroit, classe: string | null): Offre => {
  if (choix === "mois") return "mois"
  return LYCEE.includes(classe ?? "") ? "pack_parcoursup" : "pack_monmaster"
}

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
  await ouvrirDroit({
    compteId: m.compte_id,
    source: "paiement",
    offre: offre === "mois" ? "mois" : "pack",
    payeur: m.payeur === "parent" ? "parent" : "eleve",
    finLe: (await finDeCampagne(offre)) ?? undefined,
    stripeAbonnement: typeof session.subscription === "string" ? session.subscription : session.subscription?.id,
    stripeClient: typeof session.customer === "string" ? session.customer : session.customer?.id,
    cleIdempotence: `session:${session.id}`,
  })
  if (m.lien_id) await base().query("UPDATE liens_parent SET etat = 'paye' WHERE id = $1", [m.lien_id])
  return true
}

/** Fin de période d'un abonnement (API récente : elle vit sur la ligne d'abonnement, lu dans les types du SDK 23.1.0). */
const finDePeriode = (a: Stripe.Subscription) => new Date(a.items.data[0].current_period_end * 1000)

async function compteDeLAbonnement(id: string): Promise<string | null> {
  const { rows } = await base().query<{ compte_id: string }>("SELECT compte_id FROM droits WHERE stripe_abonnement = $1 ORDER BY id DESC LIMIT 1", [id])
  return rows[0]?.compte_id ?? null
}

/**
 * Un événement de Stripe, une seule fois (`evenements_stripe`). Traité avant d'être retenu : s'il échoue, la ligne n'existe pas et le
 * renvoi de Stripe le rejoue. Tout ce qui écrit ici est idempotent, donc deux livraisons simultanées ne font pas de double droit.
 */
export async function traiterEvenement(e: Stripe.Event): Promise<void> {
  const { rows } = await base().query("SELECT 1 FROM evenements_stripe WHERE id = $1", [e.id])
  if (rows.length) return
  switch (e.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await ouvrirDepuisSession(e.data.object)
      break
    case "customer.subscription.updated": {
      const a = e.data.object
      const compteId = await compteDeLAbonnement(a.id)
      if (compteId) await programmerFin({ compteId, finLe: a.cancel_at_period_end ? finDePeriode(a) : null })
      break
    }
    case "customer.subscription.deleted": {
      const compteId = await compteDeLAbonnement(e.data.object.id)
      if (compteId) await fermerDroit({ compteId, motif: "fin", cleIdempotence: e.id })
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
  await base().query("INSERT INTO evenements_stripe (id) VALUES ($1) ON CONFLICT DO NOTHING", [e.id])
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
