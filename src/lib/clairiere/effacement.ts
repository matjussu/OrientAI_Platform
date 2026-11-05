/**
 * Effacement des données de l'appareil (Réglages, écrans 9.1 et 9.2). Absent de la prod (README de l'atelier l.40).
 *
 * Tout effacer retire toutes les clés de CLES_STOCKAGE (stockage.ts), dont le test garantit qu'elle contient chaque
 * clé que le code écrit : une clé ajoutée ailleurs sans passer par cette liste ferait rougir ce test-là, pas celui-ci.
 * Effacer l'historique ne retire que les conversations (le contexte s'en charge, conversations-context clearAll).
 */
import { CLES_STOCKAGE } from "./stockage"

/** Retire toutes les clés du site ; rend celles qui n'ont pas pu l'être (stockage bloqué). */
export function effacerTout(stockage: Storage = window.localStorage): string[] {
  const restees: string[] = []
  for (const cle of CLES_STOCKAGE) {
    try {
      stockage.removeItem(cle)
    } catch {
      restees.push(cle)
    }
  }
  // Le parcours garde dans la session le texte de la barre et l'offre choisie (parcours/routes.ts) : ils partent aussi.
  try {
    const session = window.sessionStorage
    for (const cle of Object.keys(session)) if (cle.startsWith("clairiere_")) session.removeItem(cle)
  } catch {
    // Session bloquée : elle ne survit pas à l'onglet, rien à signaler.
  }
  return restees
}

/** « Vos 9 questions, vos 4 possibilités sauvegardées, votre prénom et vos réglages seront effacés. » (écran 9.2) */
export function phraseEffacement(questions: number, possibilites: number): string {
  const morceaux: string[] = []
  if (questions > 0) morceaux.push(questions === 1 ? "Votre question" : `Vos ${questions} questions`)
  if (possibilites > 0) morceaux.push(`${morceaux.length ? "v" : "V"}${possibilites === 1 ? "otre possibilité sauvegardée" : `os ${possibilites} possibilités sauvegardées`}`)
  morceaux.push(`${morceaux.length ? "v" : "V"}otre prénom et vos réglages seront effacés.`)
  return `${morceaux.join(", ")} Vous ne pourrez pas les retrouver.`
}
