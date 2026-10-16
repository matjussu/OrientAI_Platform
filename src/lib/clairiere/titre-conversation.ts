/**
 * Titre d'une conversation (refonte Clairière, lot 1b). Neutre (« Conversation ») à la création et pendant le premier
 * tour ; à la fin du tour, il reste neutre si une réponse est une crise (C1) ou un court-circuit servi par le moteur de
 * prod (repli C1-R1), sinon il devient le titre de la question. Une question de crise n'apparaît ainsi jamais en titre
 * ni dans l'historique (README de l'atelier, cas sensibles).
 *
 * Titre de la question : la question coupée à 60 caractères (deriveTitle, fb1ca08) tant que Q17 n'est pas tranchée
 * (titre reformulé demandé à part, recommandation de Jarvis du 15/10).
 */
import { deriveTitle, type StoredConversation, type StoredMessage } from "@/lib/storage/conversations"

import { modeleReponse, type DoneClairiere } from "./reponse"

export const TITRE_NEUTRE = "Conversation"

export function donneesDone(m: StoredMessage): DoneClairiere {
  return { ...(m.clairiere ?? {}), ...(m.verification ? { verification: m.verification } : {}) } as DoneClairiere
}

export function estNeutre(c: StoredConversation): boolean {
  return c.messages.some((m) => m.role === "assistant" && modeleReponse(m.content, donneesDone(m)).titreNeutre)
}

/** Le titre que la conversation doit porter maintenant, ou null s'il ne change pas. */
export function titreAJour(c: StoredConversation): string | null {
  if (estNeutre(c)) return c.title === TITRE_NEUTRE ? null : TITRE_NEUTRE
  const repondue = c.messages.some((m) => m.role === "assistant")
  const premiere = c.messages.find((m) => m.role === "user")
  if (c.title === TITRE_NEUTRE && repondue && premiere) return deriveTitle(premiere.content)
  return null
}

/** Titre rendu par le modèle, nettoyé : guillemets et point final retirés, 45 caractères au plus (coupe à une virgule
 * ou à un mot entier), ou null. */
export function nettoyerTitre(brut: string): string | null {
  const t = brut
    .trim()
    .split("\n")[0]
    .replace(/^["«“']+\s*|\s*["»”']+$/g, "")
    .replace(/\.$/, "")
    .trim()
  if (t.length < 2) return null
  if (t.length <= 45) return t
  // Trop long (le modèle dépasse parfois la consigne ; mesure du 15/10 : 1 titre sur 5, « Prépa MPSI avec 14 de
  // moyenne, j'ai mes chances ? ») : coupe à la dernière virgule avant 45 caractères, sinon au dernier mot entier.
  const virgule = t.lastIndexOf(",", 45)
  if (virgule >= 12) return t.slice(0, virgule)
  const mot = t.lastIndexOf(" ", 44)
  return `${t.slice(0, mot > 12 ? mot : 44)}…`
}
