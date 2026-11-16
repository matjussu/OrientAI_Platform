import { z } from "zod"

import { DoneClairiereSchema } from "@/lib/clairiere/reponse"

import { SourceSchema } from "@/lib/api/schemas"
import { sabotage } from "@/lib/comptes/sabotage"
import { FormationsSchema, VerificationSchema } from "@/lib/api/forme-schemas"
import { NarrativeResponseSchema } from "@/lib/api/narrative-schemas"

// Bumped to v2 lors du switch au format brut OrientIA (2026-05-08).
// Les conversations v1 (`{fiche_id, fiche_nom, score}`) ne matchent plus le
// nouveau schéma — `loadHistory()` retombe gracieusement sur EMPTY_HISTORY.
// Acceptable Phase 0 (MVP démo INRIA, pas de prod existante).
const STORAGE_KEY = "orientai_history_v2"
export const MAX_CONVERSATIONS = 50

/**
 * Format des sources stockées en localStorage = format brut natif OrientIA.
 * On réutilise `SourceSchema` (passthrough) — un seul contrat de bout en bout.
 */
export const StoredSourceSchema = SourceSchema

export const StoredMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  sources: z.array(StoredSourceSchema).optional(),
  faithfulness_score: z.number().nullable().optional(),
  faithfulness_verdict: z.enum(["FIDELE", "INFIDELE"]).nullable().optional(),
  // Récit structuré (ordre 1738) : persiste le NarrativeResponse pour que le
  // rendu riche (StructuredAnswer) survive après `done` (le message rendu vient
  // alors de l'historique, pas du streamingMessage). Optionnel = rétrocompatible
  // (anciens messages sans structured -> markdown), pas de bump de version.
  structured: NarrativeResponseSchema.optional(),
  // Lot B « forme » (contrat d'interface v1.1) : blocs et ligne « Vérifié ». Facultatifs, sans changer de version
  // de stockage, comme `structured` : un message d'avant le lot se rend en texte seul, et un front d'avant le lot
  // retire ces clés (z.object sans strict) au lieu de jeter l'historique (garantie G11, conversations.test.ts).
  formations: FormationsSchema.optional(),
  verification: VerificationSchema.optional(),
  // Refonte Clairière (lot 1, contrats C1 à C4) : les clés de `done` que l'affichage relit (crise, aide, tour,
  // court-circuit). Facultatif, sans changer de version : un message d'avant se rend sans elles (repli des contrats).
  clairiere: DoneClairiereSchema.optional(),
  // Refonte Clairière (sous-lot 1c, écran 4.6) : réponse signalée, drapeau plein y compris après un rechargement.
  signale: z.boolean().optional(),
  // Contrat de reprise (docs/reponse-retrouvee/CONTRACT.md, 7.1), sur la question seulement : la clé de son tour, pour la retrouver au retour,
  // et son issue quand elle n'a plus de réponse à attendre (arrêtée par l'élève, introuvable, panne du moteur). Facultatifs, sans changer de version.
  tour_cle: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).optional(),
  issue: z.enum(["arretee", "introuvable", "perdue", "echec"]).optional(),
  createdAt: z.string(),
})

export const StoredConversationSchema = z.object({
  id: z.string(),
  title: z.string().max(120),
  messages: z.array(StoredMessageSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const StoredHistorySchema = z.object({
  version: z.literal(2),
  conversations: z.array(StoredConversationSchema).max(MAX_CONVERSATIONS),
})

export type StoredMessage = z.infer<typeof StoredMessageSchema>
export type StoredConversation = z.infer<typeof StoredConversationSchema>
export type StoredHistory = z.infer<typeof StoredHistorySchema>

const EMPTY_HISTORY: StoredHistory = { version: 2, conversations: [] }

// Lecture : le nombre n'est pas une raison de tout jeter. Un appareil a pu écrire plus de 50 conversations (fusion de deux
// appareils avant le plafond, casse 2 du rapport break-ui du 11/11 : 60 à l'arrivée, 0 au rechargement). On garde les 50 plus
// récentes. Le reste du schéma, lui, reste tout ou rien.
const LectureHistorySchema = StoredHistorySchema.extend({ conversations: z.array(StoredConversationSchema) })

/** `garder` : les conversations que le serveur n'a pas (laissées sur l'appareil exprès) ; elles passent devant au plafond. */
export function loadHistory(garder: ReadonlySet<string> = new Set()): StoredHistory {
  if (typeof window === "undefined") return EMPTY_HISTORY
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_HISTORY
    const parsed = (sabotage("historique_tout_ou_rien") ? StoredHistorySchema : LectureHistorySchema).safeParse(JSON.parse(raw))
    if (!parsed.success) return EMPTY_HISTORY
    return { version: 2, conversations: plafonner(parsed.data.conversations, garder) }
  } catch {
    return EMPTY_HISTORY
  }
}

export function saveHistory(history: StoredHistory): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
  } catch (error) {
    // Quota exceeded, security mode, etc. — silent fail (degraded mode)
    console.warn("[conversations] localStorage save failed", error)
  }
}

export function deriveTitle(firstUserMessage: string): string {
  const trimmed = firstUserMessage.trim().replace(/\s+/g, " ")
  if (trimmed.length <= 60) return trimmed
  return `${trimmed.slice(0, 57)}…`
}

const plusRecentes = (cs: StoredConversation[], n: number) => [...cs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, Math.max(0, n))

/**
 * Au plus 50, comme le serveur (comptes/conversations.ts, PLAFOND_CONVERSATIONS) : les plus récentes restent. Celles de `garder` passent
 * devant, parce qu'elles n'existent nulle part ailleurs : une conversation sensible laissée sur l'appareil ne revient d'aucun serveur.
 * Ce qui part au-delà est donc ce que le serveur a lui aussi laissé partir. L'ordre de la liste ne change pas.
 */
export function plafonner(conversations: StoredConversation[], garder: ReadonlySet<string> = new Set()): StoredConversation[] {
  if (conversations.length <= MAX_CONVERSATIONS) return conversations
  if (sabotage("plafond_sans_garder")) garder = new Set()
  const gardees = plusRecentes(conversations.filter((c) => garder.has(c.id)), MAX_CONVERSATIONS)
  const autres = plusRecentes(conversations.filter((c) => !garder.has(c.id)), MAX_CONVERSATIONS - gardees.length)
  const restent = new Set([...gardees, ...autres].map((c) => c.id))
  return conversations.filter((c) => restent.has(c.id))
}

export const rotateOldest = plafonner

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `conv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
