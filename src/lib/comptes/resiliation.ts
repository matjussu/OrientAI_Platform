import { base } from "./base"
import { droitOuvert } from "./droits"
import { sabotage } from "./sabotage"
import { stripe } from "./stripe"

/**
 * Résilier chez Stripe avant de supprimer un compte (D18) : tout de suite, sans nouveau débit. Pack : pas de remboursement automatique,
 * sous réserve de l'avis juridique. Rend l'adresse du parent qui payait, pour le prévenir. Si Stripe refuse, l'erreur remonte et le
 * compte n'est pas supprimé : effacer un compte dont l'abonnement continue de débiter serait le pire des deux.
 */
export async function resilierPourSuppression(compteId: string): Promise<{ emailParent: string | null }> {
  const d = await droitOuvert(compteId)
  if (!d) return { emailParent: null }
  if (d.stripe_abonnement && !sabotage("suppression_sans_resilier")) await stripe().subscriptions.cancel(d.stripe_abonnement)
  if (d.payeur !== "parent") return { emailParent: null }
  const { rows } = await base().query<{ email_parent: string }>("SELECT email_parent FROM liens_parent WHERE compte_id = $1 AND etat = 'paye' ORDER BY cree_le DESC LIMIT 1", [compteId])
  return { emailParent: rows[0]?.email_parent ?? null }
}
