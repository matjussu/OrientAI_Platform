/** Réception de l'avis de fin de tour (docs/comptes/CONTRACT.md, section 4). La signature porte sur le corps brut : il se lit avant tout JSON. */
import { createHmac, timingSafeEqual } from "node:crypto"

import { z } from "zod"

import { sabotage } from "./sabotage"

export const ECART_MAX_S = 300

/**
 * Signature `t=<epoch>,v1=<hex64>`, HMAC-SHA256 de `"<t>.<corps brut>"`, écart max 300 s (contrat, section 4). La même forme sert à l'avis
 * et à la copie d'un tour, chacun avec son secret : une fuite du secret des avis ne permet pas d'écrire des copies (amendement, section C).
 */
export function signatureValide(corps: string, entete: string | null | undefined, secret: string | undefined, maintenant = Math.floor(Date.now() / 1000)): boolean {
  if (!secret) return false
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(entete ?? "")
  if (!m) return false
  const t = Number(m[1])
  if (Math.abs(maintenant - t) > ECART_MAX_S) return false
  const attendu = Buffer.from(createHmac("sha256", secret).update(`${t}.${corps}`, "utf8").digest("hex"))
  const recu = Buffer.from(m[2])
  return attendu.length === recu.length && timingSafeEqual(attendu, recu)
}

export function avisSigneValide(corps: string, entete: string | null | undefined, maintenant = Math.floor(Date.now() / 1000)): boolean {
  if (process.env.CLAIRIERE_AVIS_SECRET && sabotage("avis_non_verifie")) return true
  return signatureValide(corps, entete, process.env.CLAIRIERE_AVIS_SECRET, maintenant)
}

/**
 * Les champs v1 décident du solde, en v1 comme en v2 : faux, 400 (amendement F, O2 ; vecteurs AV-R7, AV-R8). Les champs v2 se lisent à part
 * (`lireComptage`) et ne touchent jamais au solde : une faute sur un thème ne doit pas toucher à la facturation.
 */
export const AvisSchema = z.object({
  v: z.union([z.literal(1), z.literal(2)]),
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

/** Thèmes du comptage (conception, 3.1 ; codes stables du contrat, section B). Les libellés vivent dans la console. */
export const THEMES = ["claire", "parcoursup", "monmaster", "admission", "etudes_sante", "diplomes", "reorientation", "bourses", "cesure", "alternance", "international", "choisir", "chances", "comparer", "vie_etudiante", "hors_sujet"] as const
export type Theme = (typeof THEMES)[number]

/** Un nom d'outil : la forme seulement. Le catalogue peut grandir côté moteur sans redéployer le site ; un nom hors catalogue y part en `inconnu`. */
export const NOM_OUTIL = z.string().regex(/^[a-z_]{1,40}$/)

const ComptageSchema = z.object({
  theme: z.enum(THEMES),
  sante_ecartee: z.boolean(),
  outils: z.array(NOM_OUTIL).max(40),
  fiches_lues: z.number().int().nonnegative(),
  rien_trouve: z.boolean(),
  reformulation: z.boolean(),
})
export type Comptage = z.infer<typeof ComptageSchema>

/** Les champs du comptage d'un avis v2, ou null : un v1, ou un v2 dont un champ est illisible (vecteurs AV-R1 à AV-R6). */
export function lireComptage(brut: unknown): Comptage | null {
  if ((brut as { v?: unknown } | null)?.v !== 2) return null
  const lu = ComptageSchema.safeParse(brut)
  return lu.success ? lu.data : null
}

/**
 * Le thème rendu par le moteur dans sa réponse à un signalement (point E1 du contrat, choix (b) retenu le 12/11) : le site compte le
 * signalement par thème sans jamais le relier à une ligne de comptage. `inconnu` seulement ici, jamais dans un avis : le tour est sorti de la
 * mémoire de 2 h du moteur, ou le moteur ne classe pas. Null : une réponse sans thème lisible, rien n'est compté.
 */
export const THEMES_SIGNALEMENT = [...THEMES, "inconnu"] as const
const ReponseSignalement = z.object({ theme: z.enum(THEMES_SIGNALEMENT) })
export function lireThemeSignalement(reponse: unknown): (typeof THEMES_SIGNALEMENT)[number] | null {
  const lu = ReponseSignalement.safeParse(reponse)
  return lu.success ? lu.data.theme : null
}
