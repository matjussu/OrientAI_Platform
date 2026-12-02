/**
 * Le nom réel d'une offre, pour les e-mails (passe des textes du 08/11, Matteo 14757 et 14759 ; ordre 2026-11-08-1420).
 * La table `droits` ne garde que « mois » ou « pack » : le pack se déduit de la classe, comme le front (`Machine.tsx`, `offre_nom` :
 * lycée = Pack Parcoursup, sinon Pack Mon Master) et comme `offreDeLaClasse` l'a toujours fait pour Stripe.
 */
import { regleDe } from "@/lib/clairiere/regle-classe"

import { base } from "./base"
import type { Offre as OffreDroit } from "./droits"
import type { Offre } from "./stripe"

/** Le pack se lit dans la règle par classe (regle-classe.ts, ordre 2026-12-02-0910, C8). Classe inconnue : après le bac, comme avant. */
export const offreDeLaClasse = (choix: OffreDroit, classe: string | null): Offre => {
  if (choix === "mois") return "mois"
  return regleDe(classe)?.pack ?? "pack_monmaster"
}

export const NOM_OFFRE: Record<Offre, string> = { mois: "Premium", pack_parcoursup: "Pack Parcoursup", pack_monmaster: "Pack Mon Master" }

/** « Votre accès Premium », « Votre Pack Parcoursup » : un pack n'est pas un accès au mois (Matteo 14757). */
export const votreOffre = (o: Offre) => (o === "mois" ? `Votre accès ${NOM_OFFRE.mois}` : `Votre ${NOM_OFFRE[o]}`)

/** « à un abonnement Premium », « au Pack Parcoursup » : un pack n'est pas un abonnement (Matteo 14763). */
export const souscrireA = (o: Offre) => (o === "mois" ? `à un abonnement ${NOM_OFFRE.mois}` : `au ${NOM_OFFRE[o]}`)

/** L'offre réelle d'un droit ouvert par Matteo (console, outil) : sa classe tranche le pack. Un compte sans profil compte comme après le bac. */
export async function offreDuCompte(compteId: string, choix: OffreDroit): Promise<Offre> {
  if (choix === "mois") return "mois"
  const { rows } = await base().query<{ classe: string | null }>("SELECT classe FROM profils WHERE compte_id = $1", [compteId])
  return offreDeLaClasse(choix, rows[0]?.classe ?? null)
}
