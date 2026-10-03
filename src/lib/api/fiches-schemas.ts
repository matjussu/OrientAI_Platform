/**
 * Réponse de la route de lecture `GET /v2/fiches` du back (lot du panneau, OrientIA docs/panneau/CONTRAT-panneau.md,
 * section 3.1). Chaque chiffre a la forme des blocs du lot B (`ChiffreSchema`) : valeur, session, source.
 *
 * Schémas tolérants (`passthrough`), comme ceux du lot B : un champ ajouté par le back ne casse pas le panneau.
 */
import { z } from "zod"

import { ChiffreSchema, DomainesSchema } from "@/lib/api/forme-schemas"

export const RUBRIQUES = ["taux_acces", "places", "candidats", "mentions_admis", "bac_admis", "cout"] as const
export type Rubrique = (typeof RUBRIQUES)[number]

/** Chiffre de la route : `unite` peut être nulle dans la base (texte de coût publié par la source, mesuré sur les
 * fiches réelles, `__fixtures__/fiches_reelles.json`). Ramenée à "" pour garder la forme des blocs du lot B. */
const ChiffreFicheSchema = ChiffreSchema.extend({ unite: z.string().nullable().transform((u) => u ?? "") })

export const FicheSchema = z
  .object({
    id: z.string(),
    espace: z.string(),
    plateforme: z.enum(["parcoursup", "monmaster"]),
    nom: z.string(),
    specialite: z.string().nullable(),
    etablissement: z.string().nullable(),
    commune: z.string().nullable(),
    statut: z.string().nullable(),
    apprentissage: z.boolean(),
    type: z.string().nullable(),
    type_libelle: z.string().nullable(),
    domaine: z.string().nullable(),
    // v1.3 (domaines, marche M2) : absent quand aucun rangement n'est relu.
    domaines: DomainesSchema.optional(),
    lien: z.string().nullable(),
    rubriques: z
      .object({
        taux_acces: ChiffreFicheSchema.optional(),
        places: ChiffreFicheSchema.optional(),
        candidats: ChiffreFicheSchema.optional(),
        mentions_admis: z.array(ChiffreFicheSchema).optional(),
        bac_admis: z.array(ChiffreFicheSchema).optional(),
        cout: z.array(ChiffreFicheSchema).optional(),
      })
      .passthrough(),
    absences: z.array(z.object({ rubrique: z.string(), raison: z.string().nullable() }).passthrough()),
  })
  .passthrough()

export const FichesReponseSchema = z
  .object({
    fiches: z.array(FicheSchema),
    inconnus: z.array(z.string()),
    base_sha_fichier: z.string().nullable().optional(),
  })
  .passthrough()

export type Fiche = z.infer<typeof FicheSchema>
export type FichesReponse = z.infer<typeof FichesReponseSchema>
