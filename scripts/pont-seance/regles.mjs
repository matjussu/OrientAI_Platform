/**
 * Règles pures du pont de séance : choix de l'élément touché, gestes refusés. Testées par `regles.test.mjs`.
 * Levier de sabotage `PONT_SABOTAGE=garde_paiement` : la garde ne refuse plus rien, et le test doit rougir.
 */
export const sansAccents = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[-\u2010\u2011]/g, " ")
    .replace(/\s+/g, " ")
    .trim()

/** L'élément touché : libellé exact, sinon qui commence pareil, sinon qui contient. `candidats` dit combien de même rang. */
export function choisirElement(elements, demande) {
  const vise = sansAccents(demande)
  if (!vise) return null
  for (const regle of [(l) => l === vise, (l) => l.startsWith(vise), (l) => l.includes(vise)]) {
    const trouves = elements.filter((e) => regle(sansAccents(e.libelle)))
    if (trouves.length) return { ...trouves[0], candidats: trouves.length }
  }
  return null
}

/** Gestes que l'outil refuse toujours : ils casseraient la séance ou engageraient un paiement (ordre : aucun paiement validé). */
export function gesteInterdit(libelle, chemin) {
  if (process.env.PONT_SABOTAGE === "garde_paiement") return null
  const l = sansAccents(libelle)
  if (chemin.startsWith("/paiement") && !/^(retour|annuler|fermer)\b/.test(l)) return "sur l'écran de paiement, seuls Retour, Annuler et Fermer sont permis"
  if (/deconnect/.test(l)) return "la déconnexion perdrait la session du compte de test"
  if (/supprimer (mon|le|votre) compte/.test(l)) return "la suppression du compte passe par le geste supprimer"
  return null
}
