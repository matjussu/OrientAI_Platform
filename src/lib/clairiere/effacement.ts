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

/**
 * Signal émis AVANT de vider l'appareil : les tours en vol se coupent (tours-context.tsx) et le stockage se fige (conversations-context.tsx).
 * Sans lui, une réponse arrivée entre l'effacement et la navigation réécrivait l'historique sur l'appareil vidé (relecture du 16/11,
 * constat 6 : depuis le lot S1, un tour survit à la page qui l'a lancé).
 */
export const QUITTER_APPAREIL = "clairiere:quitter-appareil"
const signalerQuitter = () => {
  try {
    window.dispatchEvent(new Event(QUITTER_APPAREIL))
  } catch {
    // Pas de fenêtre (tests sans DOM) : rien à couper.
  }
}

export type FinDeCompte = "hors_ligne" | "efface"
const CLE_AU_REVOIR = "clairiere_au_revoir"

/**
 * Fin de session voulue : l'appareil, puis un vrai chargement. Le stockage vide ne suffit pas : les contextes vivent dans le layout racine, la barre gardait les conversations à côté de « Cet appareil ne garde
 * plus rien », et le prochain changement les réécrivait, sans marque, donc importables par le compte suivant (recette du 05/11, mesuré dans `appareil-partage.test.tsx`). L'écran de fin se retrouve par la session de l'onglet.
 */
export function quitterAppareil(fin: FinDeCompte, aller: (chemin: string) => void = (c) => window.location.assign(c)): void {
  signalerQuitter()
  effacerTout()
  try {
    window.sessionStorage.setItem(CLE_AU_REVOIR, fin)
  } catch {
    // Session bloquée : la page mène à la connexion, sans l'écran de fin.
  }
  aller("/compte")
}

/** Depuis Réglages : même raison, même chargement. */
export function viderCetAppareil(aller: (chemin: string) => void = (c) => window.location.assign(c)): void {
  signalerQuitter()
  effacerTout()
  aller("/reglages")
}

/** L'écran de fin à montrer, une seule fois : recharger la page ne le remontre pas. */
export function lireAuRevoir(): FinDeCompte | null {
  try {
    const fin = window.sessionStorage.getItem(CLE_AU_REVOIR)
    window.sessionStorage.removeItem(CLE_AU_REVOIR)
    return fin === "hors_ligne" || fin === "efface" ? fin : null
  } catch {
    return null
  }
}

/** « Vos 9 questions, vos 4 possibilités sauvegardées, votre prénom et vos réglages seront effacés. » (écran 9.2) */
/** Connecté : les questions et le prénom sont sur le compte, ils reviennent au chargement suivant. Seul ce qui ne vit que sur l'appareil se perd. */
export function phraseEffacementCompte(possibilites: number, listeSurLeCompte = false): string {
  // Ma liste sur le compte (lot 2 de la mémoire) : elle revient à la connexion suivante, comme les questions. Seuls les réglages se perdent.
  if (listeSurLeCompte) return "Vos réglages seront effacés de cet appareil. Vos questions, votre prénom et votre liste restent sur votre compte."
  const avant = possibilites > 0 ? `${possibilites === 1 ? "Votre possibilité sauvegardée" : `Vos ${possibilites} possibilités sauvegardées`} et vos réglages` : "Vos réglages"
  return `${avant} seront effacés de cet appareil. Vous ne pourrez pas les retrouver. Vos questions et votre prénom restent sur votre compte.`
}

export function phraseEffacement(questions: number, possibilites: number): string {
  const morceaux: string[] = []
  if (questions > 0) morceaux.push(questions === 1 ? "Votre question" : `Vos ${questions} questions`)
  if (possibilites > 0) morceaux.push(`${morceaux.length ? "v" : "V"}${possibilites === 1 ? "otre possibilité sauvegardée" : `os ${possibilites} possibilités sauvegardées`}`)
  morceaux.push(`${morceaux.length ? "v" : "V"}otre prénom et vos réglages seront effacés.`)
  return `${morceaux.join(", ")} Vous ne pourrez pas les retrouver.`
}
