/**
 * Ce que l'élève lit dans « Ce que Claire sait de vous » (PLAN-SITE v4, section 5.1 ; CONTRAT v1.7, section 4 : le contrat fixe les clés, pas
 * les libellés affichés). Deux tables, chacune extraite de sa source par un script, jamais tapée (règle 13, iii) :
 * - `RUBRIQUES` : les rubriques au vous, table du site, tirée de PLAN-SITE 5.1 ;
 * - `VALEURS` : le libellé de chaque code des listes fermées, table `libelles` des vecteurs du moteur (CONTRAT 8.6,
 *   docs/memoire/CONTRAT-memoire-vecteurs.json, sha f52ad939384e). Ni tu ni vous.
 * `memoire-libelles.test.ts` rougit si l'une ou l'autre perd ou gagne une clé face aux vecteurs.
 */

/** `formations_citees` n'a pas de rubrique : il ne vit que dans la reprise, jamais affiché. `code_insee` part avec `commune`, jamais affiché. */
export const RUBRIQUES = {
  "statut": "Vous êtes",
  "niveau_actuel": "Votre année",
  "voie_bac": "Votre bac",
  "specialite_bac_pro": "Votre spécialité de bac pro",
  "specialites": "Vos spécialités",
  "moyenne": "Votre moyenne",
  "moyenne_detail": "Vos notes",
  "commune": "Ville",
  "mobilite_km": "Jusqu'où vous pouvez aller",
  "pret_a_partir": "Jusqu'où vous pouvez aller",
  "zone_visee": "Jusqu'où vous pouvez aller",
  "budget": "Budget",
  "alternance": "Alternance",
  "interets": "Ce qui vous intéresse",
  "a_eviter": "Ce que vous voulez éviter",
  "projet": "Votre projet",
  "voeux": "Vos vœux"
} as const

export const VALEURS = {
  "statut": {
    "lyceen": "lycéen",
    "etudiant": "étudiant",
    "parent": "parent",
    "reorientation": "en réorientation"
  },
  "niveau_actuel": {
    "seconde": "seconde",
    "premiere": "première",
    "terminale": "terminale",
    "bac_obtenu": "bac obtenu",
    "bac+1": "1re année après le bac",
    "bac+2": "2e année après le bac",
    "bac+3": "3e année après le bac",
    "bac+4": "4e année après le bac",
    "bac+5": "5e année après le bac"
  },
  "voie_bac": {
    "generale": "bac général",
    "sti2d": "bac STI2D",
    "st2s": "bac ST2S",
    "stmg": "bac STMG",
    "stl": "bac STL",
    "std2a": "bac STD2A",
    "stav": "bac STAV",
    "sthr": "bac STHR",
    "s2tmd": "bac S2TMD",
    "professionnelle": "bac professionnel"
  },
  "specialites": {
    "mathematiques": "mathématiques",
    "physique_chimie": "physique-chimie",
    "svt": "SVT",
    "nsi": "NSI",
    "ses": "SES",
    "hggsp": "HGGSP",
    "hlp": "HLP",
    "llcer": "LLCER",
    "llca": "LLCA",
    "sciences_ingenieur": "sciences de l'ingénieur",
    "biologie_ecologie": "biologie-écologie",
    "arts": "arts",
    "eppcs": "EPPCS",
    "maths_complementaires": "maths complémentaires",
    "maths_expertes": "maths expertes"
  },
  "budget": {
    "serre": "budget serré",
    "moyen": "budget moyen",
    "indifferent": "budget sans contrainte"
  },
  "alternance": {
    "souhaitee": "alternance souhaitée",
    "indifferente": "alternance indifférente",
    "exclue": "alternance exclue"
  },
  "pret_a_partir": {
    "true": "prêt à partir loin",
    "false": "rester près de chez soi"
  }
} as const

export type ChampMemoire = keyof typeof RUBRIQUES

/** Le libellé d'une valeur d'une liste fermée ; un texte libre se rend tel quel. */
export function libelleValeur(champ: ChampMemoire, valeur: unknown): string {
  const table = (VALEURS as Record<string, Record<string, string>>)[champ]
  if (table && String(valeur) in table) return table[String(valeur)]
  return typeof valeur === "string" ? valeur : String(valeur)
}
