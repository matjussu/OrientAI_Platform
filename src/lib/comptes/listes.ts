/** Listes fermées de l'onboarding, relevées dans le générateur de l'atelier (`gen_inscription9.py`, lignes 565 à 574, le 05/11). */
export const CLASSES_LYCEE = ["Seconde", "Première", "Terminale"] as const
export const CLASSES_APRES = ["BTS", "BUT", "Prépa", "Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2", "Autre"] as const
export const CLASSES = [...CLASSES_LYCEE, ...CLASSES_APRES] as const
export const VOIES_SECONDE = ["Générale et technologique", "Professionnelle"] as const
export const VOIES_LYCEE = ["Générale", "Technologique", "Professionnelle"] as const
export const DOMAINES = ["Sciences et techno", "Santé", "Droit", "Économie, gestion", "Lettres, langues", "Sciences humaines", "Arts", "Autre"] as const

export function voiesDe(classe: string): readonly string[] {
  if (classe === "Seconde") return VOIES_SECONDE
  if ((CLASSES_LYCEE as readonly string[]).includes(classe)) return VOIES_LYCEE
  return DOMAINES
}
