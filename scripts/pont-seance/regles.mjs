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

/**
 * L'élément touché : libellé exact, sinon qui commence pareil, sinon qui contient. `candidats` dit combien de même rang.
 * Un suffixe « #N » vise le N-ième de ces candidats (deux cartes au même nom, constaté au témoin du 01/12).
 */
export function choisirElement(elements, demande) {
  const m = /^(.*?)\s*#(\d+)$/.exec(demande.trim())
  const vise = sansAccents(m ? m[1] : demande)
  const rang = m ? Number(m[2]) : 1
  if (!vise || rang < 1) return null
  for (const regle of [(l) => l === vise, (l) => l.startsWith(vise), (l) => l.includes(vise)]) {
    const trouves = elements.filter((e) => regle(sansAccents(e.libelle)))
    if (trouves.length) return trouves[rang - 1] ? { ...trouves[rang - 1], candidats: trouves.length } : null
  }
  return null
}

/** Les libellés tels que l'animateur les lit : le 2e d'un même libellé devient « libellé #2 », comme `toucher` l'attend. */
export function libellesNumerotes(elements) {
  const vus = new Map()
  return elements.map((e) => {
    const n = (vus.get(e.libelle) ?? 0) + 1
    vus.set(e.libelle, n)
    return `${e.libelle}${n > 1 ? ` #${n}` : ""}${e.desactive ? " (inactif)" : ""}`
  })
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
