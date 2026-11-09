import { base } from "./base"
import { droitOuvert } from "./droits"
import { sabotage } from "./sabotage"
import { annulerAbonnement } from "./stripe"

/**
 * Résilier chez Stripe avant de supprimer un compte (D18) : tout de suite, sans nouveau débit. Pack : pas de remboursement automatique,
 * sous réserve de l'avis juridique. Rend l'adresse du parent qui payait, pour le prévenir. Si Stripe refuse, l'erreur remonte et le
 * compte n'est pas supprimé : effacer un compte dont l'abonnement continue de débiter serait le pire des deux. Un compte remboursé dont
 * l'annulation a échoué n'a plus de droit ouvert, donc ni résiliation ni portail : ce geste reste le sien, et il annule aussi cet abonnement.
 */
export async function resilierPourSuppression(compteId: string): Promise<{ emailParent: string | null }> {
  const d = await droitOuvert(compteId)
  const { rows: rembourse } = d || sabotage("suppression_oublie_rembourse") ? { rows: [] } : await base().query<{ stripe_abonnement: string }>("SELECT stripe_abonnement FROM droits WHERE compte_id = $1 AND motif_fermeture = 'rembourse' AND stripe_abonnement IS NOT NULL ORDER BY id DESC LIMIT 1", [compteId])
  const abonnement = d?.stripe_abonnement ?? rembourse[0]?.stripe_abonnement
  if (abonnement && !sabotage("suppression_sans_resilier")) await annulerAbonnement(abonnement)
  if (d?.payeur !== "parent") return { emailParent: null }
  const { rows } = await base().query<{ email_parent: string }>("SELECT email_parent FROM liens_parent WHERE compte_id = $1 AND etat = 'paye' ORDER BY cree_le DESC LIMIT 1", [compteId])
  return { emailParent: rows[0]?.email_parent ?? null }
}
