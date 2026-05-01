import { z } from "zod"

export const HistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(2000),
})

export const QuestionInputSchema = z.object({
  question: z
    .string()
    .min(3, "Ta question est trop courte (3 caractères minimum).")
    .max(500, "Ta question est trop longue (500 caractères maximum)."),
  history: z.array(HistoryMessageSchema).max(20).optional(),
})

export const SourceSchema = z.object({
  fiche_id: z.string(),
  fiche_nom: z.string(),
  score: z.number().min(0).max(1),
})

export const AnswerOutputSchema = z.object({
  answer: z.string(),
  sources: z.array(SourceSchema),
  faithfulness_score: z.number().min(0).max(1).optional(),
  faithfulness_verdict: z.enum(["FIDELE", "INFIDELE"]).optional(),
  latency_ms: z.number().nonnegative(),
})

export const ApiErrorSchema = z.object({
  error: z.string(),
  code: z.enum([
    "ORIENTIA_UNAVAILABLE",
    "ORIENTIA_TIMEOUT",
    "VALIDATION_ERROR",
    "CONTRACT_DRIFT",
    "RATE_LIMITED",
    "INTERNAL",
  ]),
  request_id: z.string().optional(),
})

/**
 * Événements SSE émis par le pipeline OrientAI streaming.
 *
 * Contract-driven : doit matcher le futur endpoint `/answer/stream` côté
 * Claudette. Tant que le backend n'expose pas SSE, le mock client `mockStream`
 * génère ces événements depuis les seeds locaux.
 */
export const StreamEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("token"),
    content: z.string(),
  }),
  z.object({
    type: z.literal("sources"),
    sources: z.array(SourceSchema),
  }),
  z.object({
    type: z.literal("faithfulness"),
    score: z.number().min(0).max(1),
    verdict: z.enum(["FIDELE", "INFIDELE"]).optional(),
  }),
  z.object({
    type: z.literal("done"),
    latency_ms: z.number().nonnegative(),
  }),
  z.object({
    type: z.literal("error"),
    error: z.string(),
    code: z.string(),
  }),
])

export type QuestionInput = z.infer<typeof QuestionInputSchema>
export type AnswerOutput = z.infer<typeof AnswerOutputSchema>
export type Source = z.infer<typeof SourceSchema>
export type ApiError = z.infer<typeof ApiErrorSchema>
export type StreamEvent = z.infer<typeof StreamEventSchema>
