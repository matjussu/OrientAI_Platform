import { z } from "zod"

/**
 * Contexte transmis au conseiller à l'étape 5 — soit un résumé d'une conversation
 * OrientAI passée (chemin recommandé), soit un texte libre saisi à la main.
 *
 * Contract-driven : le résumé est généré côté serveur via /api/v1/summarize
 * (Mistral Small via Vercel AI Gateway) puis éditable côté client. Le freeform
 * reste un fallback explicite quand le lycéen n'a pas encore discuté avec OrientAI.
 */
export const ConversationContextSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("conversation"),
    conversationId: z.string().min(1),
    conversationTitle: z.string().min(1).max(120),
    summary: z
      .string()
      .min(20, "Le résumé est trop court — régénérez-le ou complétez à la main.")
      .max(2000),
  }),
  z.object({
    type: z.literal("freeform"),
    text: z
      .string()
      .min(10, "Décrivez votre situation en quelques mots (10 caractères minimum).")
      .max(2000),
    topicTag: z.string().max(80).optional(),
  }),
])

export type ConversationContext = z.infer<typeof ConversationContextSchema>

export const BookingModeSchema = z.enum(["visio", "presentiel"])

/**
 * État complet du formulaire booking — utilisé pour la submission finale.
 * Les cascade resets (counselor/mode → date+time, date → time) restent gérés
 * dans le composant via useEffect, comme aujourd'hui.
 */
export const BookingFormSchema = z.object({
  counselorId: z.string().min(1, "Sélectionnez un conseiller."),
  mode: BookingModeSchema,
  dayKey: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide.")
    .min(1, "Choisissez une date."),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Créneau invalide.")
    .min(1, "Choisissez un créneau."),
  context: ConversationContextSchema,
})

export type BookingForm = z.infer<typeof BookingFormSchema>

/**
 * Payload minimal réellement envoyé au backend booking (mock pour l'instant).
 * On évite de transmettre le résumé complet ailleurs que vers le conseiller —
 * ici on stocke juste un identifiant de référence client pour traçabilité.
 */
export const BookingSubmissionSchema = BookingFormSchema.extend({
  submittedAt: z.string().datetime(),
})

export type BookingSubmission = z.infer<typeof BookingSubmissionSchema>

/**
 * /api/v1/summarize — entrée
 *
 * Le client envoie les messages de la conversation directement (les conversations
 * vivent en localStorage côté client, pas en DB). On limite à 20 messages et
 * 8000 caractères par message pour éviter les abus + coûts gateway.
 */
export const SummarizeMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(8000),
})

export const SummarizeInputSchema = z.object({
  messages: z.array(SummarizeMessageSchema).min(1).max(20),
  conversationTitle: z.string().min(1).max(200).optional(),
  audience: z.literal("counselor").default("counselor"),
})

export type SummarizeInput = z.infer<typeof SummarizeInputSchema>

/**
 * /api/v1/summarize — sortie
 */
export const SummarizeOutputSchema = z.object({
  summary: z.string().min(20).max(2000),
  model: z.string(),
  latency_ms: z.number().nonnegative(),
  tokens_used: z.number().nonnegative().optional(),
})

export type SummarizeOutput = z.infer<typeof SummarizeOutputSchema>

export const SummarizeErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "GATEWAY_UNAVAILABLE",
  "GATEWAY_TIMEOUT",
  "RATE_LIMITED",
  "INTERNAL",
])

export type SummarizeErrorCode = z.infer<typeof SummarizeErrorCodeSchema>
