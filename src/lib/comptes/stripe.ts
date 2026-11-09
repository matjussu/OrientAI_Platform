import Stripe from "stripe"

/**
 * Stripe côté serveur. Le 05/11, des clés réelles ont passé quelques minutes dans le fichier de test : une clé qui n'est pas
 * de test est donc refusée ici, par le code, sauf si le paiement réel a été ouvert explicitement (CLAIRIERE_STRIPE_REEL=oui,
 * variable que seul Matteo pose, avec sa mise en service). Prix et clés viennent de la configuration, jamais du code.
 */
export class CleStripeRefusee extends Error {}

type Env = Record<string, string | undefined>

export function verifierCle(cle: string | undefined, sorte: "secrete" | "publique", env: Env = process.env): string {
  if (!cle) throw new CleStripeRefusee(`clé ${sorte} absente`)
  const test = sorte === "secrete" ? /^(sk|rk)_test_/.test(cle) : /^pk_test_/.test(cle)
  if (test) return cle
  const reelle = sorte === "secrete" ? /^(sk|rk)_live_/.test(cle) : /^pk_live_/.test(cle)
  if (reelle && env.CLAIRIERE_STRIPE_REEL === "oui") return cle
  // Le message ne recopie jamais la clé.
  throw new CleStripeRefusee(`clé ${sorte} refusée : ni de test, ni autorisée en réel`)
}

export const clePublique = (env: Env = process.env) => verifierCle(env.STRIPE_PUBLISHABLE_KEY, "publique", env)

let client: Stripe | null = null
export function stripe(env: Env = process.env): Stripe {
  const cle = verifierCle(env.STRIPE_SECRET_KEY, "secrete", env)
  if (!client) client = new Stripe(cle)
  return client
}

/** Annule tout de suite. Rejouable : un second appel rend 404 `resource_missing` (mesuré le 05/11, mode test, API 2026-10-28), plus rien ne peut alors débiter. Toute autre erreur remonte. */
export async function annulerAbonnement(id: string, env: Env = process.env): Promise<void> {
  await stripe(env).subscriptions.cancel(id).catch((e: { code?: string }) => {
    if (e.code !== "resource_missing") throw e
  })
}

export type Offre = "mois" | "pack_parcoursup" | "pack_monmaster"

/**
 * Clés de recherche des prix : le montant se règle dans Stripe, sans toucher au code (étude v2, 8.3). Suffixe 2 depuis le 07/11 :
 * Matteo a posé les prix provisoires (4,90 € par mois, pack 20 €) et Stripe a refusé de leur transférer les anciennes clés, restées
 * sur les prix archivés (9,90 € et 49 €, ses messages 14579 et 14581). Changer de prix sans changer de clé reste possible : transférer
 * la clé au nouveau prix dans Stripe, ce qui a échoué ce jour-là. Mon Master inchangé : aucun prix n'existe pour lui.
 */
export const CLES_PRIX: Record<Offre, string> = {
  mois: "clairiere_mois2",
  pack_parcoursup: "clairiere_pack_parcoursup2",
  pack_monmaster: "clairiere_pack_monmaster",
}

export async function creerSessionPaiement(o: { offre: Offre; email?: string; origine: string; metadonnees: Record<string, string> }) {
  const s = stripe()
  const prix = await s.prices.list({ lookup_keys: [CLES_PRIX[o.offre]], active: true, limit: 1 })
  if (!prix.data[0]) throw new Error(`prix introuvable : ${CLES_PRIX[o.offre]}`)
  const mois = o.offre === "mois"
  const parametres: Stripe.Checkout.SessionCreateParams = {
    ui_mode: "elements",
    // Managed Payments, actif par défaut sur ce compte, refuse `elements` (erreur Stripe mesurée le 05/11, req_6xyMzm5t6jI8Ot) : or le
    // paiement dans notre page, tel qu'il est dessiné, passe par `elements`. Coupé par décision de Matteo (14327), à reconsidérer avec l'avis juridique.
    managed_payments: { enabled: false },
    mode: mois ? "subscription" : "payment",
    // Carte seulement, dans le code et non par ce que le compte active (Matteo 14346, 14348) : Apple Pay et Google Pay passent par elle.
    // Sans ça, Klarna et d'autres s'ajoutent aux champs (mesuré le 05/11, cadre de 945 px).
    allowed_payment_method_types: ["card"],
    // Link ajoute un formulaire d'inscription sous la carte (e-mail, téléphone, nom : 400 px, mesuré le 05/11).
    wallet_options: { link: { display: "never" } },
    line_items: [{ price: prix.data[0].id, quantity: 1 }],
    locale: "fr",
    customer_email: o.email,
    return_url: `${o.origine}/paiement/merci?session_id={CHECKOUT_SESSION_ID}`,
    metadata: o.metadonnees,
    ...(mois ? { subscription_data: { metadata: o.metadonnees } } : { invoice_creation: { enabled: true }, payment_intent_data: { metadata: o.metadonnees } }),
  }
  return s.checkout.sessions.create(parametres)
}
