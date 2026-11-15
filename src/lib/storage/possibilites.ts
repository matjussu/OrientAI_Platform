/**
 * « Mes possibilités » : les formations que l'élève enregistre, dans ce navigateur seulement (pas de compte, choix de
 * Matteo 11080). OrientIA docs/panneau/CONTRAT-panneau.md, section 5.5.
 *
 * Clé à part de l'historique des conversations : purger l'un ne perd pas l'autre. Chaque formation garde un
 * instantané (nom, établissement, type, domaine, taux, places) pour que la frise s'affiche sans réseau ; la route des
 * fiches le rafraîchit et l'emporte toujours.
 *
 * Fonctions pures sur un `Stockage` injectable (tests) ; aucune n'écrit dans la console, même quand le navigateur
 * bloque le stockage (0 erreur console exigée par la vérification).
 */
import { z } from "zod"

import type { Fiche } from "@/lib/api/fiches-schemas"
import { DomainesSchema, type FormationBloc } from "@/lib/api/forme-schemas"

export const CLE = "orientai_possibilites_v1"
export const CLE_ILLISIBLE = "orientai_possibilites_v1_illisible"
export const PLAFOND = 200

const ValeurSessionSchema = z.object({ valeur: z.union([z.number(), z.string()]), session: z.string().nullable() })

export const InstantaneSchema = z.object({
  nom: z.string(),
  specialite: z.string().nullable().optional(),
  etablissement: z.string().nullable().optional(),
  commune: z.string().nullable().optional(),
  espace: z.string(),
  apprentissage: z.boolean().optional(),
  lien: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  type_libelle: z.string().nullable().optional(),
  domaine: z.string().nullable().optional(),
  // Domaines (marche M2) : facultatif, une formation enregistrée avant n'en a pas et garde `domaine`.
  domaines: DomainesSchema.nullable().optional(),
  taux_acces: ValeurSessionSchema.nullable().optional(),
  places: ValeurSessionSchema.extend({ libelle: z.string().optional() }).nullable().optional(),
  // F1 (lot Dauphine) : année lue sur le site d'une université, pour placer une fiche `univ:` sur la frise.
  annee: z.string().nullable().optional(),
})

export const ItemSchema = z.object({
  id: z.string(),
  ajoute_le: z.string(),
  maj_le: z.string(),
  instantane: InstantaneSchema,
  disparue_le: z.string().optional(),
  /** Liste du compte (lot 2 de la mémoire) : `claire` porte la mention « Ajoutée par Claire ». Absente sur un appareil sans compte. */
  origine: z.enum(["eleve", "claire"]).optional(),
})

export const PossibilitesSchema = z.object({ version: z.literal(1), items: z.array(ItemSchema).max(PLAFOND) })

export type Instantane = z.infer<typeof InstantaneSchema>
export type Item = z.infer<typeof ItemSchema>
export type Possibilites = z.infer<typeof PossibilitesSchema>

/** Sous-ensemble de `Storage` utilisé ici ; `null` = stockage indisponible (accès qui lève). */
export interface Stockage {
  getItem(cle: string): string | null
  setItem(cle: string, valeur: string): void
}

export type EtatLecture = "ok" | "vide" | "illisible" | "bloque"

export interface Lecture {
  donnees: Possibilites
  etat: EtatLecture
}

const VIDE: Possibilites = { version: 1, items: [] }

export function stockageNavigateur(): Stockage | null {
  try {
    if (typeof window === "undefined") return null
    const s = window.localStorage
    s.getItem(CLE)                       // un navigateur qui bloque le stockage lève ici
    return s
  } catch {
    return null
  }
}

export function lire(stockage: Stockage | null): Lecture {
  if (!stockage) return { donnees: VIDE, etat: "bloque" }
  let brut: string | null
  try {
    brut = stockage.getItem(CLE)
  } catch {
    return { donnees: VIDE, etat: "bloque" }
  }
  if (brut === null) return { donnees: VIDE, etat: "vide" }
  try {
    const parsed = PossibilitesSchema.safeParse(JSON.parse(brut))
    return parsed.success ? { donnees: parsed.data, etat: "ok" } : { donnees: VIDE, etat: "illisible" }
  } catch {
    return { donnees: VIDE, etat: "illisible" }
  }
}

/**
 * Écrit. Une valeur illisible n'est jamais écrasée sans être d'abord copiée une fois sous `CLE_ILLISIBLE` (contrat
 * 5.5). Rend `false` si le stockage refuse (bloqué, quota) : l'appelant garde alors les données en mémoire.
 */
export function ecrire(stockage: Stockage | null, donnees: Possibilites, etat: EtatLecture): boolean {
  if (!stockage) return false
  try {
    if (etat === "illisible" && stockage.getItem(CLE_ILLISIBLE) === null) {
      const ancien = stockage.getItem(CLE)
      if (ancien !== null) stockage.setItem(CLE_ILLISIBLE, ancien)
    }
    stockage.setItem(CLE, JSON.stringify(donnees))
    return true
  } catch {
    return false
  }
}

function valeurDe(c: { valeur: number | string; session: string | null } | undefined) {
  return c ? { valeur: c.valeur, session: c.session } : null
}

/** Instantané depuis un bloc de la conversation (trame `formations` v1.2 ; type et domaine absents avant la v1.2). */
export function instantaneDuBloc(f: FormationBloc): Instantane {
  const taux = f.chiffres.find((c) => c.champ === "taux_acces")
  const places = f.chiffres.find((c) => c.champ === "places" || c.champ === "capacite_accueil")
  return {
    nom: f.nom, specialite: f.specialite ?? null, etablissement: f.etablissement ?? null, commune: f.commune ?? null,
    espace: f.espace, apprentissage: f.apprentissage ?? false, lien: f.lien ?? null,
    type: f.type ?? null, type_libelle: f.type_libelle ?? null, domaine: f.domaine ?? null,
    domaines: f.domaines ?? null, annee: f.annee ?? null,
    taux_acces: valeurDe(taux), places: places ? { ...valeurDe(places)!, libelle: places.libelle } : null,
  }
}

/** Instantané depuis la route des fiches : c'est la source qui l'emporte. */
export function instantaneDeLaFiche(f: Fiche): Instantane {
  const places = f.rubriques.places
  return {
    nom: f.nom, specialite: f.specialite, etablissement: f.etablissement, commune: f.commune, espace: f.espace,
    apprentissage: f.apprentissage, lien: f.lien, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine,
    domaines: f.domaines ?? null, annee: f.annee ?? null,
    taux_acces: valeurDe(f.rubriques.taux_acces), places: places ? { ...valeurDe(places)!, libelle: places.libelle } : null,
  }
}

export function contient(d: Possibilites, id: string): boolean {
  return d.items.some((i) => i.id === id)
}

/** Ajoute (en fin de liste) ou retire. `null` si le plafond est atteint : rien n'est ajouté. */
export function basculer(d: Possibilites, id: string, instantane: Instantane, maintenant: string): Possibilites | null {
  if (contient(d, id)) return { ...d, items: d.items.filter((i) => i.id !== id) }
  if (d.items.length >= PLAFOND) return null
  return { ...d, items: [...d.items, { id, ajoute_le: maintenant, maj_le: maintenant, instantane }] }
}

/** Remet un item retiré à sa place d'origine (action « Annuler » du toast). */
export function remettre(d: Possibilites, item: Item, rang: number): Possibilites {
  if (contient(d, item.id)) return d
  const items = [...d.items]
  items.splice(Math.min(rang, items.length), 0, item)
  return { ...d, items: items.slice(0, PLAFOND) }
}

/**
 * Rafraîchit les instantanés depuis la route (contrat 5.5) : la route l'emporte, sans message ; un id inconnu de la
 * base est marqué `disparue_le` et JAMAIS retiré ; un id qui revient perd sa marque. Les ids que la route n'a pas
 * traités (ni rendus ni inconnus) restent tels quels.
 */
export function rafraichir(
  d: Possibilites,
  fiches: Map<string, Fiche>,
  inconnus: Set<string>,
  maintenant: string,
): Possibilites {
  return {
    ...d,
    items: d.items.map((i) => {
      const f = fiches.get(i.id)
      if (f) return { id: i.id, ajoute_le: i.ajoute_le, maj_le: maintenant, instantane: instantaneDeLaFiche(f) }
      if (inconnus.has(i.id)) return i.disparue_le ? i : { ...i, disparue_le: maintenant }
      return i
    }),
  }
}
