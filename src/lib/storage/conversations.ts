import { z } from "zod"

const STORAGE_KEY = "orientai_history_v1"
const MAX_CONVERSATIONS = 50

export const StoredSourceSchema = z.object({
  fiche_id: z.string(),
  fiche_nom: z.string(),
  score: z.number(),
})

export const StoredMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  sources: z.array(StoredSourceSchema).optional(),
  faithfulness_score: z.number().optional(),
  faithfulness_verdict: z.enum(["FIDELE", "INFIDELE"]).optional(),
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
  version: z.literal(1),
  conversations: z.array(StoredConversationSchema).max(MAX_CONVERSATIONS),
})

export type StoredMessage = z.infer<typeof StoredMessageSchema>
export type StoredConversation = z.infer<typeof StoredConversationSchema>
export type StoredHistory = z.infer<typeof StoredHistorySchema>

const EMPTY_HISTORY: StoredHistory = { version: 1, conversations: [] }

export function loadHistory(): StoredHistory {
  if (typeof window === "undefined") return EMPTY_HISTORY
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_HISTORY
    const parsed = StoredHistorySchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : EMPTY_HISTORY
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

export function rotateOldest(conversations: StoredConversation[]): StoredConversation[] {
  if (conversations.length <= MAX_CONVERSATIONS) return conversations
  const sorted = [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return sorted.slice(0, MAX_CONVERSATIONS)
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `conv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
