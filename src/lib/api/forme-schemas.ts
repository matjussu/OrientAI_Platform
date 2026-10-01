/**
 * Trames du lot B « forme » (contrat d'interface v1.1, OrientIA docs/forme/CONTRAT-forme-lotB.md, section 3).
 *
 * - `etape_fin` : résultat d'un outil (nombre trouvé, erreur), après la phrase `etape` du même rang `n`.
 * - `formations` : blocs construits par le code (fiche, liste, tableau), chiffres sourcés, liens officiels.
 * - `done.verification` : de quoi replier le loader en « Vérifié sur N fiches officielles ».
 *
 * Schémas tolérants (`passthrough`) : un champ ajouté par le back ne casse pas le front. Les champs que le rendu lit
 * sont typés ; une trame qui ne les a pas est sautée par le client, comme un type inconnu.
 */
import { z } from "zod"

export const ChiffreSchema = z
  .object({
    champ: z.string(),
    libelle: z.string(),
    session: z.string().nullable(),
    valeur: z.union([z.number(), z.string()]),
    unite: z.string(),
    source: z
      .object({ id: z.string(), libelle: z.string(), url: z.string().nullable() })
      .passthrough(),
  })
  .passthrough()

export const FormationBlocSchema = z
  .object({
    id: z.string(),
    espace: z.string(),
    nom: z.string(),
    specialite: z.string().nullable().optional(),
    etablissement: z.string().nullable().optional(),
    commune: z.string().nullable().optional(),
    apprentissage: z.boolean().optional(),
    lien: z.string().nullable().optional(),
    chiffres: z.array(ChiffreSchema),
  })
  .passthrough()

export const BlocSchema = z
  .object({
    plateforme: z.enum(["parcoursup", "monmaster"]),
    forme: z.enum(["fiche", "liste", "tableau"]),
    groupe_par_etablissement: z.boolean(),
    formations: z.array(FormationBlocSchema).min(1),
  })
  .passthrough()

export const FormationsSchema = z
  .object({
    blocs: z.array(BlocSchema).min(1),
    tableaux_remplaces: z.array(z.number().int().nonnegative()),
  })
  .passthrough()

export const EtapeVerifieeSchema = z
  .object({
    n: z.number().int(),
    outil: z.string(),
    texte: z.string(),
    trouve: z.number().int().nullable().optional(),
    erreur: z.string().nullable().optional(),
    texte_fin: z.string().optional(),
  })
  .passthrough()

export const VerificationSchema = z
  .object({
    etapes: z.array(EtapeVerifieeSchema),
    chiffres_verifies: z.number().int().nonnegative(),
    fiches: z.number().int().nonnegative(),
    pages_procedure: z.number().int().nonnegative(),
    ouvrir: z.boolean(),
  })
  .passthrough()

export type Chiffre = z.infer<typeof ChiffreSchema>
export type FormationBloc = z.infer<typeof FormationBlocSchema>
export type Bloc = z.infer<typeof BlocSchema>
export type Formations = z.infer<typeof FormationsSchema>
export type Verification = z.infer<typeof VerificationSchema>
