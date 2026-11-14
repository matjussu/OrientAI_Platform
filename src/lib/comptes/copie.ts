/**
 * La copie d'un tour, du moteur vers le site (`POST /api/v1/moteur/copie`, amendement au contrat des comptes, sections C et F ; vecteurs
 * docs/comptes/CONTRACT-vecteurs-relecture.json, CP1 à CP-R8). Ce module dit seulement si un corps reçu a la bonne forme ; la revérification
 * contre la base et l'écriture chiffrée viennent au lot 3.
 *
 * Le moteur caviarde avant d'envoyer. Le site ajoute un filet : une adresse e-mail ou un numéro de téléphone encore lisibles, et la copie est
 * refusée sans le dire (204, rien d'écrit). Le moteur n'a pas à savoir pourquoi ; le site compte ces refus.
 */
import { z } from "zod"

import { NOM_OUTIL, THEMES } from "./avis"

export const COPIE_MAX_OCTETS = 65_536

/** Les étiquettes de retrait, toutes présentes, à zéro si rien n'est retiré (forme fermée, vecteur CP-R4). */
export const ETIQUETTES = ["prenom", "nom", "email", "telephone", "numero", "etablissement", "adresse", "date_naissance", "employeur", "lien"] as const

const Retraits = z.strictObject(Object.fromEntries(ETIQUETTES.map((e) => [e, z.number().int().nonnegative()])) as Record<(typeof ETIQUETTES)[number], z.ZodNumber>)

const Etape = z.strictObject({
  outil: NOM_OUTIL,
  args: z.record(z.string(), z.unknown()),
  n: z.number().int().nonnegative(),
})

/** Forme stricte : aucune clé inconnue (vecteur CP-R3, un `compte_id` glissé dans la copie est refusé). */
export const CopieSchema = z.strictObject({
  v: z.literal(1),
  tour_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  question: z.string().min(1),
  reponse: z.string(),
  retraits: Retraits,
  theme: z.enum(THEMES),
  // Une seule source pour les outils du tour : `etapes[].outil` (remarque a de la validation, acceptée le 12/11, vecteurs 86e535325d21).
  etapes: z.array(Etape).max(40),
  fiches: z.array(z.string().max(200)).max(100),
  rien_trouve: z.boolean(),
  reformulation: z.boolean(),
  cout_usd: z.number().nonnegative().nullable(),
  latence_s: z.number().nonnegative().nullable(),
  version: z.string().max(64).nullable(),
  // Amendement H : ce qui a filtré cette copie, pour toujours savoir quelle consigne a dit « pas de santé » et quel caviardage a retiré
  // les identifiants (vecteurs CP-R9, CP-R10 : requis, 12 caractères hexadécimaux).
  consigne_classement_sha: z.string().regex(/^[0-9a-f]{12}$/),
  caviardage_sha: z.string().regex(/^[0-9a-f]{12}$/),
})
export type Copie = z.infer<typeof CopieSchema>

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/
/** Un numéro français, avec ou sans séparateurs, ou en +33. Ne prend ni une note (« 12 de moyenne ») ni une année. */
const TELEPHONE = /(?:\+33\s?|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/

/** Ce que le filet trouve dans un texte. Le même filet garde la mémoire de l'élève (memoire.ts, vecteur M-E5). */
export function contactsDans(t: string): ("email" | "telephone")[] {
  const trouve: ("email" | "telephone")[] = []
  if (EMAIL.test(t)) trouve.push("email")
  if (TELEPHONE.test(t)) trouve.push("telephone")
  return trouve
}

/** Ce que le filet trouve encore dans la question, la réponse ou les arguments des outils. Vide : rien. */
export function filetCopie(c: Pick<Copie, "question" | "reponse" | "etapes">): ("email" | "telephone")[] {
  const trouve = new Set([c.question, c.reponse, JSON.stringify(c.etapes.map((e) => e.args))].flatMap(contactsDans))
  return (["email", "telephone"] as const).filter((k) => trouve.has(k))
}

export type LectureCopie = { statut: 413 } | { statut: 400 } | { statut: 204; copie: Copie; filet: ("email" | "telephone")[] }

/** La taille d'abord, en octets du corps brut (vecteur CP-R6), puis la forme. La signature se vérifie avant, par `signatureValide`. */
export function lireCopie(corps: string): LectureCopie {
  if (Buffer.byteLength(corps, "utf8") > COPIE_MAX_OCTETS) return { statut: 413 }
  let brut: unknown
  try {
    brut = JSON.parse(corps)
  } catch {
    return { statut: 400 }
  }
  const lu = CopieSchema.safeParse(brut)
  if (!lu.success) return { statut: 400 }
  return { statut: 204, copie: lu.data, filet: filetCopie(lu.data) }
}
