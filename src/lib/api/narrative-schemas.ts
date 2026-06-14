import { z } from "zod"

/**
 * Schemas du "mode recit" structure d'OrientIA (NarrativeResponse).
 *
 * ADDITIF et OPTIONNEL : ce contrat est branche cote backend derriere un flag
 * OFF en prod. Tant qu'il n'est pas active, `MessageData.structured` reste
 * undefined et le rendu de Message.tsx ne change pas (cf StructuredAnswer).
 *
 * Source de verite du contrat : OrientIA pipeline (gate_narrative_forme).
 * markdown_full reste la SOURCE DE VERITE absolue (fallback ultime), chaque
 * bloc porte aussi son propre `markdown` de secours.
 *
 * Defensif comme SourceSchema : passthrough() pour absorber les champs futurs
 * sans declencher de CONTRACT_DRIFT.
 */

export const NarrativeFormatSchema = z.enum([
  "exploratoire",
  "comparaison",
  "trajectoire",
  "validation",
  "shortlist",
  "conseil",
])

export const BlockRoleSchema = z.enum([
  "lead",
  "options",
  "comparison_table",
  "passerelles",
  "vigilance",
  "justification",
  "closing",
  "prose",
])

export const PisteSchema = z
  .object({
    titre: z.string(),
    url: z.string().nullable().optional(),
    pourquoi: z.string().optional().default(""),
    sources: z.array(z.string()).optional().default([]),
    markdown: z.string().optional().default(""),
  })
  .passthrough()

export const ComparisonCriterionSchema = z
  .object({
    label: z.string(),
    // values : map option brute (peut contenir un lien markdown) -> valeur
    values: z.record(z.string(), z.string()),
    sources: z.array(z.string()).optional().default([]),
  })
  .passthrough()

export const ComparisonTableSchema = z
  .object({
    options: z.array(z.string()),
    criteria: z.array(ComparisonCriterionSchema),
  })
  .passthrough()

export const NarrativeBlockSchema = z
  .object({
    role: BlockRoleSchema,
    heading: z.string().nullable().optional(),
    markdown: z.string().optional().default(""),
    items: z.array(PisteSchema).optional().default([]),
    table: ComparisonTableSchema.nullable().optional(),
    sources: z.array(z.string()).optional().default([]),
  })
  .passthrough()

export const NarrativeOverlaysSchema = z
  .object({
    anchor_constraint: z.boolean().optional().default(false),
    reassure: z.boolean().optional().default(false),
  })
  .passthrough()

export const NarrativeResponseSchema = z
  .object({
    format: NarrativeFormatSchema,
    overlays: NarrativeOverlaysSchema.optional().default({
      anchor_constraint: false,
      reassure: false,
    }),
    blocks: z.array(NarrativeBlockSchema).optional().default([]),
    markdown_full: z.string(),
    parse_confidence: z.number().min(0).max(1).optional().default(1),
    truncated: z.boolean().optional().default(false),
  })
  .passthrough()

export type NarrativeFormat = z.infer<typeof NarrativeFormatSchema>
export type BlockRole = z.infer<typeof BlockRoleSchema>
export type Piste = z.infer<typeof PisteSchema>
export type ComparisonCriterion = z.infer<typeof ComparisonCriterionSchema>
export type ComparisonTable = z.infer<typeof ComparisonTableSchema>
export type NarrativeBlock = z.infer<typeof NarrativeBlockSchema>
export type NarrativeOverlays = z.infer<typeof NarrativeOverlaysSchema>
export type NarrativeResponse = z.infer<typeof NarrativeResponseSchema>

/**
 * Seuil de confiance de parsing en dessous duquel on bascule sur le fallback
 * markdown_full (rendu plein, pas de demi-rendu type). Le contrat impose
 * < 0.5 OU truncated === true.
 */
export const NARRATIVE_PARSE_CONFIDENCE_FLOOR = 0.5

/**
 * Decide si le rendu structure typed est sur (true) ou s'il faut basculer
 * sur le fallback markdown_full. Centralise la regle pour le composant racine.
 */
export function shouldFallbackToMarkdown(narrative: NarrativeResponse): boolean {
  if (narrative.truncated) return true
  if (narrative.parse_confidence < NARRATIVE_PARSE_CONFIDENCE_FLOOR) return true
  if (!narrative.blocks || narrative.blocks.length === 0) return true
  return false
}
