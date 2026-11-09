/**
 * Tous les e-mails de Clairière, chacun avec des arguments d'exemple (aucune vraie adresse, aucun vrai jeton).
 * Lu par `courriels-v3.test.ts` (textes figés, forme du HTML) et par la planche des rendus (ordre 2026-11-08-1420).
 * Une fonction d'e-mail ajoutée à `gabarits.ts` ou `gabarits-parent.ts` doit entrer ici : le test le vérifie par le nombre d'exports.
 */
import type { Courriel } from "../courriel"
import * as G from "../gabarits"
import * as P from "../gabarits-parent"
import { RAPPELS } from "../rappels-dates"

const A = "eleve@exemple.fr"
const LIEN = "https://clairiere.eu/parent/jeton-exemple"
const DESINSCRIPTION = "https://clairiere.eu/desinscription/jeton-exemple"

export const CATALOGUE: { nom: string; courriel: Courriel }[] = [
  { nom: "code", courriel: G.courrielCode(A, "482913") },
  { nom: "code-nouvelle-adresse", courriel: G.courrielCodeNouvelleAdresse(A, "482913") },
  { nom: "ancienne-adresse", courriel: G.courrielAncienneAdresse(A) },
  { nom: "suppression", courriel: G.courrielSuppression(A) },
  { nom: "parent-suppression", courriel: G.courrielParentSuppression(A) },
  // Nom réel de l'offre depuis la passe des textes du 08/11 (avant : « au mois » ou « pack »).
  { nom: "droit-ouvert-premium", courriel: G.courrielDroitOuvert(A, "mois") },
  { nom: "droit-ouvert-pack-parcoursup", courriel: G.courrielDroitOuvert(A, "pack_parcoursup") },
  { nom: "droit-ouvert-pack-monmaster", courriel: G.courrielDroitOuvert(A, "pack_monmaster") },
  { nom: "merci-achat-premium", courriel: G.courrielMerciAchat(A, "mois") },
  { nom: "merci-achat-pack-parcoursup", courriel: G.courrielMerciAchat(A, "pack_parcoursup") },
  { nom: "merci-achat-pack-monmaster", courriel: G.courrielMerciAchat(A, "pack_monmaster") },
  // Case au paiement cochée (ordre 2026-11-09-1455, pièce B) : la confirmation de la demande, avec sa date et son heure.
  { nom: "merci-achat-premium-case", courriel: G.courrielMerciAchat(A, "mois", { date: "9 novembre 2026", heure: "15:42" }) },
  { nom: "merci-achat-pack-parcoursup-case", courriel: G.courrielMerciAchat(A, "pack_parcoursup", { date: "9 novembre 2026", heure: "15:42" }) },
  { nom: "resiliation-date", courriel: G.courrielResiliation(A, "05/12/2026") },
  { nom: "resiliation-sans-date", courriel: G.courrielResiliation(A, null) },
  { nom: "fin-acces", courriel: G.courrielFinAcces(A, "mois") },
  { nom: "fin-acces-pack-parcoursup", courriel: G.courrielFinAcces(A, "pack_parcoursup") },
  { nom: "fin-acces-pack-monmaster", courriel: G.courrielFinAcces(A, "pack_monmaster") },
  { nom: "refus-renouvellement", courriel: G.courrielRefusRenouvellement(A) },
  { nom: "refus-renouvellement-parent-paie", courriel: G.courrielRefusRenouvellement(A, true) },
  { nom: "parent-refus", courriel: G.courrielParentRefus(A) },
  { nom: "parent-resiliation", courriel: G.courrielParentResiliation(A, "05/12/2026") },
  { nom: "parent-fin", courriel: G.courrielParentFin(A) },
  { nom: "avant-effacement", courriel: G.courrielAvantEffacement(A, "05/12/2027") },
  { nom: "accuse-retractation", courriel: G.courrielAccuseRetractation(A, { prenom: "Léa", nom: "Martin", contrat: "Premium au mois, acheté le 9 novembre 2026 (référence C-42)", email: A, date: "12 novembre 2026", heure: "18:07" }) },
  ...RAPPELS.map((r) => ({ nom: `rappel-${r.id}`, courriel: G.courrielRappel(A, r, DESINSCRIPTION) })),
  { nom: "alerte-matteo", courriel: G.courrielAlerteMatteo(A, "exemple d'alerte", "Texte d'une alerte d'exemple.") },
  { nom: "parent-lien-prenom-mois", courriel: P.courrielLienParent(A, "Léa", "mois", LIEN) },
  { nom: "parent-lien-prenom-pack-parcoursup", courriel: P.courrielLienParent(A, "Léa", "pack_parcoursup", LIEN) },
  { nom: "parent-lien-prenom-pack-monmaster", courriel: P.courrielLienParent(A, "Léa", "pack_monmaster", LIEN) },
  { nom: "parent-lien-sans-prenom", courriel: P.courrielLienParent(A, null, "mois", LIEN) },
  { nom: "parent-a-confirme", courriel: P.courrielParentAConfirme(A, "Léa", `${LIEN}?action=resilier`) },
  { nom: "parent-a-confirme-sans-prenom", courriel: P.courrielParentAConfirme(A, null, `${LIEN}?action=resilier`) },
  { nom: "parent-a-confirme-case", courriel: P.courrielParentAConfirme(A, "Léa", `${LIEN}?action=resilier`, { date: "9 novembre 2026", heure: "15:42" }) },
]

/** Nombre de fonctions d'e-mail exportées, pour que le catalogue ne prenne pas de retard. */
export const EXPORTS = { gabarits: Object.values(G).filter((v) => typeof v === "function").length, parent: Object.values(P).filter((v) => typeof v === "function").length }

/** Le texte que lit un destinataire dans le HTML : sans <head> ni <style>, sans balises, espaces réduits. Les attributs (alt, href) n'en font pas partie. */
export function texteVisible(html: string): string {
  return html
    .replace(/<head[\s\S]*?<\/head>/i, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
}
