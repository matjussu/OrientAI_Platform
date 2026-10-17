/**
 * Charte du mouvement de Clairière (prototype, onglet « Charte du mouvement » :
 * docs/refonte-clairiere/prototype/prototype-clairiere.html, jetons `--d-*`, `--c-*` et `--cascade` de :root).
 * Valeurs recopiées ; mouvement.test.ts les compare au prototype et échoue si l'une diffère.
 *
 * Principes de la charte : un appui répond en 100 ms, un menu ou une feuille en 240 à 320 ms, un changement d'écran
 * jusqu'à 420 ms ; ce qui sort repart plus vite qu'il n'est entré (sortie = entrée x 0,75). En mouvement réduit : les
 * déplacements sont retirés, les fondus gardés.
 */
export const DUREES = { instant: 100, court: 160, moyen: 240, ample: 320, scene: 420 } as const
export const COURBES = {
  sortie: "cubic-bezier(0.23,1,0.32,1)",
  tiroir: "cubic-bezier(0.32,0.72,0,1)",
  deplacement: "cubic-bezier(0.77,0,0.175,1)",
  doux: "ease",
} as const
export const CASCADE = 40
export const FACTEUR_SORTIE = 0.75
/** Jeton --d-relais de mouvement.css (jeton du site, voir le commentaire là-bas) ; mouvement.test.ts compare les deux. */
export const RELAIS = 80

/**
 * Rythme de Claire (ordre Jarvis 2026-10-17-1610, retour de Matteo du 16/10 : « saccadé ou trop rapide »). Jetons du
 * site, pas de la charte chiffrée (son tableau ne donne que « 240 ms par étape » pour l'entrée d'une étape).
 * - pasEtape : temps minimum d'une étape à l'écran avant la suivante. Valeur du prototype (reflechir(), `pas=1500*L`,
 *   l. 1395). Le moteur envoie chaque étape avec sa fin et les outils d'un même appel du modèle d'un bloc (un outil dure
 *   0 à 48 ms : traces du moteur v2f du 01/10, relevé du 17/10, docs/refonte-clairiere/fluidite/README.md section 12) ;
 *   sans ce pas, deux étapes arrivaient dans la même image et la première n'était jamais vue en cours.
 * - pasEtapePresse : le même pas quand la réponse est déjà arrivée et qu'il reste des étapes à montrer : « 240 ms par
 *   étape », valeur du tableau de la charte (l. 995). Pire cas mesuré le 17/10 (quatre étapes et la réponse dans la
 *   même seconde, rythme.mesure.mjs CADENCE="3000:1,2,3,4;3100:fin") : réponse posée 2,1 s après main avec un pas
 *   pressé de 480 ms, chiffre avec 240 ms dans docs/refonte-clairiere/fluidite/README.md section 12. En prod, la
 *   réponse suit les derniers outils d'au moins un appel du modèle (durée non mesurée).
 * - respiration : toutes les étapes cochées, le symbole part vers Vérifié, avant que les étapes se replient. Choix
 *   (une entrée d'étape) ; le prototype repliait dans la même image que la dernière coche (l. 1406-1407).
 */
export const RYTHME = { pasEtape: 1500, pasEtapePresse: DUREES.moyen, respiration: DUREES.moyen } as const

export function mouvementReduit(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Facteur --lent de mouvement.css (1 par défaut ; 4 pour filmer), pour les minuteries écrites en TypeScript. */
export function lent(): number {
  if (typeof document === "undefined") return 1
  return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--lent")) || 1
}
