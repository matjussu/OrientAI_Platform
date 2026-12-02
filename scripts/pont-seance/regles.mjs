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

/**
 * Verrou « aucune saisie » du geste `lire-session-paiement` (ordre 2026-12-02-2000) : sur /paiement, le pont ne saisit dans
 * aucun champ et ne clique sur rien. Toute action Playwright d'écriture (clavier, souris, clic, saisie, case) lève une erreur,
 * sur la page, sur son cadre principal et ses cadres (donc aussi ceux de Stripe), et sur tout locator : les méthodes sont
 * remplacées sur les prototypes, qui ne servent qu'à ce geste (un processus par geste). Lire (evaluate, screenshot,
 * waitFor...) reste permis. Levier `PONT_SABOTAGE=garde_saisie` : le verrou ne pose rien, et regles.test.mjs doit rougir.
 * Limite : un `page.evaluate` peut toujours toucher le DOM ; le geste n'en écrit aucun qui le fasse.
 */
export const ACTIONS_INTERDITES = ["click", "dblclick", "tap", "fill", "type", "press", "pressSequentially", "check", "uncheck", "setChecked", "selectOption", "setInputFiles", "clear", "hover", "focus", "dragTo", "dragAndDrop", "dispatchEvent", "selectText"]
export function verrouillerSaisie(page) {
  if (process.env.PONT_SABOTAGE === "garde_saisie") return page
  const refus = (quoi) => () => {
    throw new Error(`saisie interdite sur ce geste : ${quoi}`)
  }
  const poser = (objet, noms, prefixe) => {
    if (!objet) return
    for (const n of noms) if (typeof objet[n] === "function") Object.defineProperty(objet, n, { value: refus(`${prefixe}.${n}`), configurable: true })
  }
  poser(page, ACTIONS_INTERDITES, "page")
  poser(page.keyboard, ["type", "press", "insertText", "down", "up"], "clavier")
  poser(page.mouse, ["click", "dblclick", "down", "up", "wheel", "move"], "souris")
  poser(page.touchscreen, ["tap"], "tactile")
  const cadre = page.mainFrame?.()
  if (cadre) poser(Object.getPrototypeOf(cadre), ACTIONS_INTERDITES, "cadre")
  const loc = page.locator?.("body")
  if (loc) poser(Object.getPrototypeOf(loc), ACTIONS_INTERDITES, "locator")
  return page
}

/** Ce qu'on peut sortir d'une réponse de Stripe : ni identifiant de session, ni secret, ni adresse. */
export function masquerStripe(t) {
  return String(t)
    .replace(/\b(cs|pi|pm|seti|cus|ppage|elements_session|price|prod|pk|sk|rk|whsec)_(live|test)_[A-Za-z0-9_]+/g, "$1_$2_[masqué]")
    .replace(/\b(cs|pi|pm|seti|cus|price|prod)_[A-Za-z0-9]{10,}/g, "$1_[masqué]")
    .replace(/_secret_[A-Za-z0-9]+/g, "_secret_[masqué]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[adresse masquée]")
}
