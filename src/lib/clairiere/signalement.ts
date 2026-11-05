/**
 * Signalement d'une réponse (refonte Clairière, contrat C3, écrans 4.5 et 4.6) : le corps envoyé par la fenêtre Signaler
 * au relais `POST /api/v1/signalements`, qui le transmet au moteur (`POST /v2/signalements`, M2, OrientIA PR #276). Les
 * bornes sont celles du moteur (src/api/signalements.py, Signalement) : un corps que le moteur refuserait est refusé
 * ici, sans appel.
 *
 * Rien d'autre ne part que ces sept champs : la mention de l'écran 4.5 (« Nous envoyons cette question et cette réponse
 * avec votre signalement, rien d'autre de votre conversation ») est une promesse.
 */
import { z } from "zod"

/** Motifs dans l'ordre de l'atelier (4.5) ; libellés du vecteur C3 (le test les compare). */
export const MOTIFS = [
  { valeur: "fausse", libelle: "Une information est fausse" },
  { valeur: "hors_question", libelle: "La réponse ne répond pas à ma question" },
  { valeur: "autre", libelle: "Autre chose" },
] as const
export type Motif = (typeof MOTIFS)[number]["valeur"]

export const DETAIL_MAX = 1000

export const SignalementSchema = z
  .object({
    conversation_id: z.string().min(1).max(100),
    tour_id: z.string().min(1).max(100),
    motif: z.enum(["fausse", "hors_question", "autre"]),
    detail: z.string().max(DETAIL_MAX),
    question: z.string().min(1).max(4000),
    reponse: z.string().min(1).max(20000),
    version: z.string().min(1).max(20),
  })
  .strict()
export type Signalement = z.infer<typeof SignalementSchema>

const DELAI_MS = 10_000

export const TEXTE_RETIRE = "[retiré : message sensible]"

/**
 * Une réponse de crise ou d'aide peut être signalée, mais le signalement vit 12 mois en clair chez le moteur : le texte de la détresse n'y va pas (D4, revue du 05/11). Le motif et le tour suffisent à relire.
 * Le moteur a sa propre barrière (`src/api/signalements.py`) ; celle-ci couvre ce que seul le filtre a reconnu.
 */
export function corpsSignalement(s: Signalement, done: { crise?: unknown; aide?: unknown; sensible?: unknown } | null): Signalement {
  return done?.crise || done?.aide || done?.sensible === true ? { ...s, question: TEXTE_RETIRE, reponse: TEXTE_RETIRE, detail: "" } : s
}

/** Envoi par le relais ; vrai seulement pour 200 ou 201 (C3). Tout le reste, réseau compris, est un échec (Q11). */
export async function envoyerSignalement(corps: Signalement, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const r = await fetchImpl("/api/v1/signalements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(DELAI_MS),
    })
    return r.status === 200 || r.status === 201
  } catch {
    return false
  }
}
