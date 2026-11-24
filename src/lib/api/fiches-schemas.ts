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

/** Lot Dauphine, F1 (OrientIA docs/universites/dauphine/lot/CONCEPTION-F1.md) : une fiche lue sur le site d'une
 * université (`univ:`) a la plateforme « universite ». Avant, l'énumération fermée faisait rendre `null` à TOUT le lot
 * de la route (`fiches.ts`, safeParse) dès qu'une seule fiche portait une autre valeur. */
export const PLATEFORMES = ["parcoursup", "monmaster", "universite", "ecole"] as const
// V3b (OrientIA docs/catalogue/v3b/PLAN-construction-couche1.md, C4 ; B536) : une fiche d'école privée hors Parcoursup
// (`univ:e…`, décrite par l'Onisep et le RNCP) a la plateforme « ecole ». Ajoutée AVANT que le back l'envoie : tant qu'il
// ne l'envoie pas, rien ne change (test `ecole.test.ts`) ; après, le lot ne tombe plus à `null`.

/** Une valeur lue sur le site de l'université (bloc additif `selon_universite` du back), avec la page qui la donne. */
export const SelonUniversiteSchema = z
  .object({
    champ: z.string(),
    libelle: z.string(),
    valeur: z.union([z.string(), z.number()]).nullable(),
    nombre: z.number().nullable().optional(),
    unite: z.string().nullable().optional(),
    source: z.object({ libelle: z.string(), url: z.string().nullable() }).passthrough().nullable(),
  })
  .passthrough()

/** V3b : bloc additif `selon_ecole` d'une fiche d'école (enrichie ou neuve) : les lignes que le modèle lit (entrée et
 * durée, valeur du diplôme, prix, places, délivré par, devenir des diplômés) et les sources citées. */
export const SelonEcoleSchema = z
  .object({
    lignes: z.array(z.string()),
    sources: z.array(z.object({ libelle: z.string(), url: z.string().nullable() }).passthrough()),
  })
  .passthrough()

/** Fiche d'école, variante B (ordre 2026-11-21-1625) : bloc structuré `ecole`, contrat OrientIA
 * docs/catalogue/v3b/fiche_ecole_b/CONTRACT.md. Tolérant : tout champ peut manquer ou valoir null, le site affiche ce qu'il a. */
const n = <T extends z.ZodTypeAny>(t: T) => t.nullable().optional()
export const EcoleSchema = z
  .object({
    version: z.string(),
    mode: n(z.string()),
    titre: z.object({ type: n(z.string()), type_source: n(z.string()), libelle: z.string(), intitule: n(z.string()), precision: n(z.string()) }).passthrough(),
    reconnaissance: z.object({ vise: z.boolean(), grade: n(z.string()), rncp: n(z.string()), rncp_fin: n(z.string()) }).passthrough(),
    // Contrat version 3 (B571, 24/11) : l'école qui délivre le diplôme quand ce n'est pas celle de la fiche.
    delivre_par: n(z.object({ nom: z.string(), lieu: z.string() }).passthrough()),
    niveau: n(z.object({ entree_bac_plus: z.number(), sortie_bac_plus: z.number(), duree_ans: z.number() }).passthrough()),
    valeur: n(z.string()),
    valeur_reference: n(z.string()),
    prix: n(
      z
        .object({
          statut: n(z.string()),
          total_eur: n(z.number()),
          annees: n(z.number()),
          par_an_eur: n(z.number()),
          min_eur: n(z.number()),
          max_eur: n(z.number()),
          premiere_annee_eur: n(z.number()),
          annee_tarif: n(z.string()),
          suite: n(z.string()),
          gratuit_apprentissage: n(z.string()),
          texte: n(z.string()),
        })
        .passthrough(),
    ),
    places: n(
      z
        .object({
          portee: z.string(),
          session: z.number(),
          toute_ecole: n(z.boolean()),
          voies: z.array(
            z
              .object({
                colonne: z.string(),
                voie: n(z.string()),
                nombre: n(z.number()),
                debut_programme: n(z.number()),
                entree_bac_plus: n(z.number()),
                role: n(z.string()),
                internationale: n(z.boolean()),
                campus: n(z.string()),
              })
              .passthrough(),
          ),
        })
        .passthrough(),
    ),
    devenir: n(
      z
        .object({
          portee: n(z.string()),
          suivis: z.number(),
          parts_pct: z.object({ emploi_salarie_fr: z.number(), poursuite_etudes: z.number(), autre: z.number() }).passthrough(),
          promotion: n(z.string()),
          salaire_median_net_eur: n(z.number()),
          salaire_promotion: n(z.string()),
        })
        .passthrough(),
    ),
  })
  .passthrough()

export const FicheSchema = z
  .object({
    id: z.string(),
    espace: z.string(),
    plateforme: z.enum(PLATEFORMES),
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
    // F1 : année lue sur le site (L2, L3, M1, M2), pour placer une fiche « autre » sur la frise ; valeurs du site.
    annee: z.string().nullable().optional(),
    selon_universite: z.array(SelonUniversiteSchema).optional(),
    selon_ecole: SelonEcoleSchema.optional(),
    ecole: EcoleSchema.optional(),
    // Nom d'usage de l'université (« Dauphine »), donné par le back : le bouton « Voir sur le site de Dauphine »
    // (Matteo 13863, jamais écrit dans le front).
    site_nom: z.string().nullable().optional(),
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
export type SelonUniversite = z.infer<typeof SelonUniversiteSchema>
export type Ecole = z.infer<typeof EcoleSchema>
export type FichesReponse = z.infer<typeof FichesReponseSchema>
