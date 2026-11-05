/** Réception de l'avis de fin de tour (docs/comptes/CONTRACT.md, section 4). La signature porte sur le corps brut : il se lit avant tout JSON. */
import { createHmac, timingSafeEqual } from "node:crypto"

import { z } from "zod"

import { sabotage } from "./sabotage"

export const ECART_MAX_S = 300

export function avisSigneValide(corps: string, entete: string | null | undefined, maintenant = Math.floor(Date.now() / 1000)): boolean {
  const secret = process.env.CLAIRIERE_AVIS_SECRET
  if (!secret) return false
  if (sabotage("avis_non_verifie")) return true
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(entete ?? "")
  if (!m) return false
  const t = Number(m[1])
  if (Math.abs(maintenant - t) > ECART_MAX_S) return false
  const attendu = Buffer.from(createHmac("sha256", secret).update(`${t}.${corps}`, "utf8").digest("hex"))
  const recu = Buffer.from(m[2])
  return attendu.length === recu.length && timingSafeEqual(attendu, recu)
}

export const AvisSchema = z.object({
  v: z.literal(1),
  tour_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  sujet: z.string().nullable().optional(),
  fin: z.enum(["normale", "erreur", "quitte", "mur", "aide_seule"]),
  court_circuit: z.boolean(),
  erreur: z.string().nullable(),
  secours: z.string(),
  sensible: z.boolean(),
  // Absent : un moteur d'avant ce champ. Rien ne dit que l'élève a reçu le texte, la question lui est rendue.
  texte_envoye: z.boolean().optional().default(false),
  cout_usd: z.number().nonnegative().nullable(),
  version: z.string().nullable().optional(),
  latence_s: z.number().nullable().optional(),
})
