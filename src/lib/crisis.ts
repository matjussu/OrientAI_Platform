/**
 * Détection et enrichissement de la réponse de crise (détresse) OrientIA.
 *
 * Le backend court-circuite les questions en détresse psychologique grave
 * (ScopeClassifier `urgent`) et renvoie un texte pré-écrit listant les
 * numéros d'écoute nationaux. L'API n'expose pas (encore) de champ `scope`
 * structuré : la détection se fait sur le contenu, ancrée sur le 3114
 * (numéro national de prévention du suicide, présent dans toutes les
 * versions du texte de crise) + le vocabulaire de détresse.
 */

const CRISIS_ANCHOR_NUMBER = /\b3114\b/
const CRISIS_ANCHOR_WORD = /détresse/i

export function isCrisisMessage(content: string): boolean {
  return CRISIS_ANCHOR_NUMBER.test(content) && CRISIS_ANCHOR_WORD.test(content)
}

/**
 * Transforme les numéros d'écoute du markdown backend en liens `tel:`
 * cliquables (75 % des lycéens sont sur mobile : un tap doit suffire à
 * appeler). Le texte backend reste la source de vérité des numéros -
 * on ne fait que linkifier les motifs connus, sans réécrire le contenu.
 */
export function linkifyCrisisPhoneNumbers(markdown: string): string {
  return (
    markdown
      // Numéros à 10 chiffres avec espaces (SOS Amitié 09 72 39 40 50)
      .replace(
        /\*\*(0\d(?: \d{2}){4})\*\*/g,
        (_m, num: string) => `**[${num}](tel:${num.replace(/ /g, "")})**`,
      )
      // Numéros courts nationaux (3114, 3919, 3018, 30 18, 119, 15)
      .replace(
        /\*\*(\d{2} ?\d{2}|\d{3,4}|15)\*\*/g,
        (_m, num: string) => `**[${num}](tel:${num.replace(/ /g, "")})**`,
      )
  )
}
