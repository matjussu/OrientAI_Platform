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

/**
 * La classe du compte vue comme le moteur la lit (CONTRAT 4.4) : table `correspondance.classes` des vecteurs, extraite par script le 15/11.
 * Sert à « Votre année, selon Claire » : ne s'affiche que si la mémoire dit autre chose que la classe du compte (PLAN-SITE 5).
 */
export const CLASSE_VERS_PROFIL: Record<string, { niveau_actuel: string | null; statut: string | null }> = {
  "Seconde": {
    "niveau_actuel": "seconde",
    "statut": "lyceen"
  },
  "Première": {
    "niveau_actuel": "premiere",
    "statut": "lyceen"
  },
  "Terminale": {
    "niveau_actuel": "terminale",
    "statut": "lyceen"
  },
  "BTS": {
    "niveau_actuel": null,
    "statut": "etudiant"
  },
  "BUT": {
    "niveau_actuel": null,
    "statut": "etudiant"
  },
  "Prépa": {
    "niveau_actuel": null,
    "statut": "etudiant"
  },
  "Licence 1": {
    "niveau_actuel": "bac+1",
    "statut": "etudiant"
  },
  "Licence 2": {
    "niveau_actuel": "bac+2",
    "statut": "etudiant"
  },
  "Licence 3": {
    "niveau_actuel": "bac+3",
    "statut": "etudiant"
  },
  "Master 1": {
    "niveau_actuel": "bac+4",
    "statut": "etudiant"
  },
  "Master 2": {
    "niveau_actuel": "bac+5",
    "statut": "etudiant"
  },
  "Autre": {
    "niveau_actuel": null,
    "statut": null
  }
}

/**
 * Comment l'élève écrit chaque rubrique dans la feuille : texte (et sa borne), liste fermée, nombre, oui ou non, lieu (retirable seulement,
 * PLAN-SITE 5). Les bornes sont celles de `memoire.ts` (schémas `SIMPLES` et `LISTES`) ; `memoire-libelles.test.ts` les confronte.
 */
export type Genre = { genre: "texte"; max: number } | { genre: "fermee" } | { genre: "nombre"; min: number; max: number; pas: number } | { genre: "booleen" } | { genre: "lieu" }
export const GENRES: Record<ChampMemoire, Genre> = {
  statut: { genre: "fermee" },
  niveau_actuel: { genre: "fermee" },
  voie_bac: { genre: "fermee" },
  specialite_bac_pro: { genre: "texte", max: 80 },
  specialites: { genre: "fermee" },
  moyenne: { genre: "nombre", min: 0, max: 20, pas: 0.25 },
  moyenne_detail: { genre: "texte", max: 80 },
  commune: { genre: "texte", max: 80 },
  mobilite_km: { genre: "nombre", min: 0, max: 300, pas: 1 },
  pret_a_partir: { genre: "booleen" },
  zone_visee: { genre: "lieu" },
  budget: { genre: "fermee" },
  alternance: { genre: "fermee" },
  interets: { genre: "texte", max: 60 },
  a_eviter: { genre: "texte", max: 60 },
  projet: { genre: "texte", max: 120 },
  voeux: { genre: "texte", max: 120 },
}
