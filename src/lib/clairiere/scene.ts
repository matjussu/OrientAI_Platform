/**
 * Transitions de navigation (sous-lot « mouvement », ordre 2026-10-16-0850), par l'API View Transitions et les
 * <ViewTransition> de React (drapeau experimental.viewTransition de next.config.ts, go de Matteo 12823).
 *
 * Mécanisme. La Coquille nomme la zone de contenu de chaque page (contenu-ordi, contenu-tel) : d'une page à l'autre, la
 * paire de même nom déclenche la transition ; la barre latérale reste dans la racine, qui n'est jamais animée. Mesure du
 * 16/10 (copie jetable, Chromium 149) : une <ViewTransition> en entrée ou en sortie enfouie DANS une page ne déclenche
 * rien en navigation (0 transition, onEnter jamais appelé) ; seule une paire de même nom des deux côtés le fait.
 * Interprétation NON VÉRIFIÉE dans la doc de React : la page entière est retirée et insérée, une frontière intérieure
 * n'a donc pas d'entrée ni de sortie propre.
 *
 * 1. Entre deux pages (décision Matteo 12825) : le contenu sortant s'efface, l'entrant apparaît en montant de 6 px,
 *    150 ms ; rien en mouvement réduit (lot1.css).
 * 2. Question posée à l'accueil (charte du prototype, tableau « Question envoyée : home vers conversation », l. 993 ;
 *    code l. 1353-1372) : l'accueil s'efface avec un léger flou (240 ms, sortie) pendant que la conversation apparaît
 *    (240 ms) ; le champ glisse de sa place sur l'accueil à la sienne (paire champ-*, 420 ms, déplacement) ; la bulle
 *    de la question part du champ (24 et 14 px plus loin, échelle 0,96, opacité 0,2) et monte en tête (420 ms).
 *    Mouvement réduit : fondu enchaîné, sans flou ni trajet. Trié par l'attribut `data-passage="question"` posé sur
 *    <html> au geste d'envoi et retiré à la fin de la transition : `transitionTypes` de router.push n'arrive pas aux
 *    rappels des composants (mesure du 16/10 : aucun type reçu).
 * 3. Navigateur sans l'API : aucune transition ; après une question, la conversation apparaît en fondu (html[data-repli], page-conversation.tsx).
 */

import { COURBES, DUREES } from "./mouvement"

export const DUREE_SCENE = DUREES.scene
export const COURBE_DEPLACEMENT = COURBES.deplacement

interface Arrivee {
  /** Coin du champ de l'accueil au moment de l'envoi, en pixels de la fenêtre. */
  depart: { left: number; top: number } | null
  /** Vrai quand le navigateur n'a pas l'API : la conversation joue le fondu de repli. */
  repli: boolean
  /** Vrai une fois la bulle lancée : le rappel de partage vient deux fois (contenu-ordi et contenu-tel, mesure du 16/10). */
  lancee: boolean
  t: number
}

let arrivee: Arrivee | null = null

/** Validité d'une arrivée : la conversation se monte dans la foulée de l'envoi ; au-delà, c'est une autre visite. */
const VALIDITE_MS = 2000

/** Geste d'envoi sur l'accueil (Accueil.tsx), avant la navigation : l'accueil n'existera plus quand on animera. */
export function noterEnvoi(champ: Element | null) {
  const r = champ?.getBoundingClientRect()
  const repli = typeof document.startViewTransition !== "function"
  arrivee = { depart: r ? { left: r.left, top: r.top } : null, repli, lancee: false, t: performance.now() }
  if (!repli) document.documentElement.dataset.passage = "question"
}

/** L'arrivée en cours, lue sans la consommer (les deux mises en page, ordinateur et téléphone, la lisent). */
export function arriveeEnCours(): Arrivee | null {
  if (!arrivee || performance.now() - arrivee.t > VALIDITE_MS) return null
  return arrivee
}

function mouvementReduit() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * Rappel de partage de la zone de contenu (Coquille.tsx), à chaque transition entre pages. Pour le passage d'une
 * question : la bulle vole depuis le champ de l'accueil. Rend le nettoyage, appelé par React à la fin de la
 * transition : l'attribut du passage est retiré.
 */
export function auPartageDuContenu(): () => void {
  const a = arriveeEnCours()
  if (document.documentElement.dataset.passage === "question" && a && !a.lancee && !mouvementReduit()) {
    a.lancee = true
    for (const variante of ["ordi", "tel"]) voler(`bulle-${variante}`, { dx: 24, dy: 14, echelle: 0.96, opacite: 0.2 })
  }
  return () => {
    delete document.documentElement.dataset.passage
    // La bulle nommée pour le passage (page-conversation.tsx) rend son nom ici, sur l'élément. Mesures du 16/10 (2.1
    // téléphone, compte strict) : bulle restée nommée au repos, 8 rouges sur 8 (3 142 pixels ; boîte et texte
    // inchangés) ; nom retiré ici, 16 verts sur 16. Retiré sans nouveau rendu React : un premier essai par minuterie et
    // état coïncidait avec des rouges du gardien du défilement (2 sur 6), cause non établie.
    for (const el of document.querySelectorAll<HTMLElement>("[data-vt]")) {
      el.style.viewTransitionName = ""
      el.style.viewTransitionClass = ""
      el.removeAttribute("data-vt")
    }
  }
}

/**
 * Trajet de l'image `new` d'un élément nommé `nom` (il porte aussi data-vt = nom) depuis le coin du champ de l'accueil
 * décalé de `debut`. Animation de l'API web sur le pseudo-élément, jouée pendant la transition.
 */
function voler(nom: string, debut: { dx: number; dy: number; echelle: number; opacite: number }) {
  const a = arriveeEnCours()
  const el = document.querySelector(`[data-vt="${nom}"]`)
  if (!a?.depart || !el || !el.getClientRects().length) return
  const r = el.getBoundingClientRect()
  const x = a.depart.left + debut.dx - r.left
  const y = a.depart.top + debut.dy - r.top
  document.documentElement.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${debut.echelle})`, opacity: debut.opacite },
      { transform: "none", opacity: 1 },
    ],
    { duration: DUREE_SCENE, easing: COURBE_DEPLACEMENT, pseudoElement: `::view-transition-new(${nom})` },
  )
}
