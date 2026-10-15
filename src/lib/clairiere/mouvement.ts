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

export function mouvementReduit(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}
