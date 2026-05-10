/**
 * Storage helpers pour les démarches marquées comme faites.
 *
 * Pattern cohérent avec `profile-context.tsx` :
 *   - clé localStorage versionnée (`orientai_calendar_completions_v1`)
 *   - schéma Zod tolérant à la corruption (`safeParse` + fallback {})
 *   - fail-silent en mode privé / quota plein
 *
 * On stocke un objet `{ [eventId]: { completedAt: ISO } }` plutôt qu'un Set
 * pour conserver la date de complétion (utilisée pour le tri "récemment fait"
 * dans la section "Démarches faites").
 */

import { z } from "zod"

const STORAGE_KEY = "orientai_calendar_completions_v1"
const SCHEMA_VERSION = 1

const CompletionEntrySchema = z.object({
  completedAt: z.string(),
})
export type CompletionEntry = z.infer<typeof CompletionEntrySchema>

const CompletionsMapSchema = z.record(z.string(), CompletionEntrySchema)
export type CompletionsMap = z.infer<typeof CompletionsMapSchema>

const StoredCompletionsSchema = z.object({
  version: z.literal(SCHEMA_VERSION),
  completions: CompletionsMapSchema,
})

export function loadCompletions(): CompletionsMap {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = StoredCompletionsSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return {}
    return parsed.data.completions
  } catch {
    return {}
  }
}

export function saveCompletions(completions: CompletionsMap): void {
  if (typeof window === "undefined") return
  try {
    const payload = { version: SCHEMA_VERSION, completions }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Storage may be unavailable (private mode, quota) — fail silently.
  }
}

/**
 * Format date abrégé pour la mention "Faite le DD mois" sur les cards completed.
 * Différent de `formatAbsoluteFr` (qui inclut l'année) — ici on reste contextuel.
 */
const MONTH_FR = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
]

export function formatCompletedAt(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ""
    return `${d.getDate()} ${MONTH_FR[d.getMonth()]}`
  } catch {
    return ""
  }
}
