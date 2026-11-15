/**
 * La mémoire de l'élève côté site (ordre 2026-11-14-1855, lot 1 ; PLAN-SITE v4, sections 1, 2, 4, 5 et 9 ; CONTRAT v1.7, sections 3.1 bis
 * et 4). Une ligne `memoires` par compte, un bloc chiffré par la clé du compte, contexte `memoire:<compte>` : recopié sur la ligne d'un autre
 * compte, il ne se déchiffre pas (chiffre.ts).
 *
 * Écriture conditionnelle : l'élève (Mon compte) et l'envoi du moteur (lot 3) peuvent écrire en même temps. On relit, on applique, on écrit
 * `WHERE version = $v` ; une autre écriture passée entre-temps fait recommencer, 3 fois au plus (supposé suffisant, PLAN-SITE 2).
 *
 * Fermé tant que `CLAIRIERE_MEMOIRE` ne vaut pas `on` (PLAN-SITE 11) : les routes répondent 404 et l'interrupteur est refusé. Les effacements
 * (historique, conversation, compte) et l'export tournent eux dès que la migration 0014 est jouée : ils ne créent rien, ils retirent ou rendent.
 */
import { randomBytes } from "node:crypto"

import type { PoolClient } from "pg"
import { z } from "zod"

import { base, transaction } from "./base"
import { chiffrer, cleDuCompte, dechiffrer } from "./chiffre"
import { contactsDans } from "./copie"
import { hacher } from "./compteur"
import { RUBRIQUES, VALEURS, libelleValeur, type ChampMemoire } from "./memoire-libelles"
import { sabotage } from "./sabotage"

type Client = Pick<PoolClient, "query">

export const memoireOuverte = () => process.env.CLAIRIERE_MEMOIRE === "on" || sabotage("memoire_sans_variable")

/** Contextes de chiffrement des trois blocs de la 0014. Ma liste et les reprises sont écrites aux lots 2 et 3, lues ici par l'export. */
export const ctxMemoire = (compteId: string) => `memoire:${compteId}`
export const ctxListe = (compteId: string) => `liste:${compteId}`
export const ctxReprise = (compteId: string, idHache: string) => `reprise:${compteId}:${idHache}`

/** La migration 0014 est jouée. Même garde que `tableCopies` (copies.ts) : une requête sur une table absente annulerait la transaction du geste. */
export async function tablesMemoire(c: Client): Promise<boolean> {
  const { rows } = await c.query<{ la: boolean }>("SELECT to_regclass('memoires') IS NOT NULL AS la")
  return rows[0].la
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// La forme rangée (PLAN-SITE 1). Les bornes sont celles du profil du moteur (`src/v2/profil.py` d'OrientIA, relu le 14/11 sur 46ef999a) ;
// les codes des listes fermées viennent de la table `libelles` des vecteurs (VALEURS), source unique.

/** Le filet (vecteur M-E5) : une adresse e-mail ou un numéro de téléphone dans une valeur, et elle est refusée. Même filet que les copies (CP-R7). */
const sansContact = (t: string) => sabotage("memoire_sans_filet") || contactsDans(t).length === 0
const texte = (max: number) => z.string().trim().min(1).max(max).refine(sansContact, "coordonnées")
const fermee = (champ: keyof typeof VALEURS) => z.enum(Object.keys(VALEURS[champ]) as [string, ...string[]])

/** Un lieu visé, tel que l'outil du moteur le résout : région, département (numéro) ou commune avec son code. */
const Lieu = z.union([
  z.object({ region: texte(80) }).strict(),
  z.object({ departement: z.string().regex(/^(\d{2,3}|2[AB])$/) }).strict(),
  z.object({ commune: texte(80), code_insee: z.string().regex(/^[0-9][0-9AB][0-9]{3}$/) }).strict(),
])

const SIMPLES = {
  statut: fermee("statut"),
  niveau_actuel: fermee("niveau_actuel"),
  voie_bac: fermee("voie_bac"),
  specialite_bac_pro: texte(80),
  moyenne: z.number().min(0).max(20),
  moyenne_detail: texte(80),
  commune: texte(80),
  mobilite_km: z.number().int().min(0).max(300),
  pret_a_partir: z.boolean(),
  budget: fermee("budget"),
  alternance: fermee("alternance"),
  projet: texte(120),
} as const
const LISTES = {
  specialites: { element: fermee("specialites"), max: 4 },
  interets: { element: texte(60), max: 10 },
  a_eviter: { element: texte(60), max: 10 },
  voeux: { element: texte(120), max: 10 },
  zone_visee: { element: Lieu, max: 10 },
} as const
type Simple = keyof typeof SIMPLES
type DeListe = keyof typeof LISTES
export const CHAMPS_SIMPLES = Object.keys(SIMPLES) as Simple[]
export const CHAMPS_LISTES = Object.keys(LISTES) as DeListe[]
const estListe = (champ: string): champ is DeListe => champ in LISTES
const estSimple = (champ: string): champ is Simple => champ in SIMPLES
/** Un lieu ne se résout que par l'outil du moteur : l'élève peut le retirer, pas l'écrire (PLAN-SITE 5). */
const ECRIT_PAR_LE_MOTEUR_SEUL: ReadonlySet<string> = new Set(["zone_visee"])

export type Valeur = string | number | boolean | Record<string, string>
export type Origine = "claire" | "eleve"
/** Qui a fait le geste : Mon compte, un bouton sous la réponse, un oui écrit, ou Claire par l'envoi (lots 3 et 6). */
export type Par = "compte" | "bouton" | "ecrit" | "envoi"

const ValeurSchema: z.ZodType<Valeur> = z.union([z.string(), z.number(), z.boolean(), z.record(z.string(), z.string())])
const FaitSchema = z.object({
  valeur: ValeurSchema,
  lies: z.object({ code_insee: z.string() }).partial().optional(),
  le: z.string(),
  origine: z.enum(["claire", "eleve"]),
  conversation: z.string().nullable(),
})
const ListeSchema = z.object({ elements: z.array(FaitSchema.omit({ lies: true })) })
const ResumeSchema = z.object({ id: z.string(), conversation: z.string(), texte: z.string(), le: z.string(), dernier_tour: z.string().nullable() })
const TraceSchema = z.object({
  id: z.string(),
  le: z.string(),
  champ: z.string(),
  type: z.enum(["ajout", "modif", "retrait"]),
  valeur: ValeurSchema.nullable(),
  /** L'ancienne valeur, pour « Annuler ». Effacée après 30 jours (QS-9) : la ligne reste, sans elle. */
  avant: ValeurSchema.nullable().optional(),
  origine: z.enum(["claire", "eleve"]),
  par: z.enum(["compte", "bouton", "ecrit", "envoi"]),
  conversation: z.string().nullable(),
  annulee: z.literal(true).optional(),
})
export const MemoireSchema = z.object({
  v: z.literal(1),
  profil: z.record(z.string(), z.union([ListeSchema, FaitSchema])),
  resumes: z.array(ResumeSchema),
  trace: z.array(TraceSchema),
})
export type Fait = z.infer<typeof FaitSchema>
export type Memoire = z.infer<typeof MemoireSchema>
export type LigneTrace = z.infer<typeof TraceSchema>

export const memoireVide = (): Memoire => ({ v: 1, profil: {}, resumes: [], trace: [] })

const JOUR = 86_400_000
/** QS-9 (tranchée par Jarvis) : l'ancienne valeur d'un changement s'efface après 30 jours. */
export const AVANT_JOURS = 30
/** Une ligne de trace part à 13 mois, comme `tours` (`profil.ts`, purgerTraces ; supposé suffisant, PLAN-SITE 1). Bornée aussi en nombre (supposé). */
export const TRACE_MAX = 200

/** Valide et normalise une valeur pour un champ (texte rogné). Même fonction pour Mon compte et pour la réception de l'envoi (lot 3). */
export function valeurValide(champ: string, valeur: unknown): { ok: true; valeur: Valeur } | { ok: false } {
  const schema = estSimple(champ) ? SIMPLES[champ] : estListe(champ) ? LISTES[champ].element : null
  if (!schema) return { ok: false }
  const lu = (schema as z.ZodType<Valeur>).safeParse(valeur)
  return lu.success ? { ok: true, valeur: lu.data } : { ok: false }
}

/** Deux éléments d'une liste sont le même s'ils ne diffèrent que par la casse ou les espaces (« Maths » et « maths »). */
const cleElement = (v: Valeur) =>
  typeof v === "string" ? v.trim().toLocaleLowerCase("fr") : typeof v === "object" ? JSON.stringify(Object.entries(v).sort()) : String(v)
const memeValeur = (a: Valeur | null | undefined, b: Valeur | null | undefined) => a != null && b != null && cleElement(a) === cleElement(b)

/** L'ancienne valeur au-delà de 30 jours, la ligne au-delà de 13 mois ou de 200 lignes. Appliqué à chaque écriture et chaque jour (tâche quotidienne). */
export function elaguer(m: Memoire, maintenant: Date): Memoire {
  const avantLimite = maintenant.getTime() - AVANT_JOURS * JOUR
  const ligneLimite = new Date(maintenant)
  ligneLimite.setUTCMonth(ligneLimite.getUTCMonth() - 13)
  const trace = m.trace
    .filter((l) => new Date(l.le) >= ligneLimite)
    .slice(-TRACE_MAX)
    .map((l) => {
      if (sabotage("avant_garde_30j") || l.avant === undefined || new Date(l.le).getTime() >= avantLimite) return l
      const sans: LigneTrace = { ...l }
      delete sans.avant
      return sans
    })
  return { ...m, trace }
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Lecture et écriture.

async function lireLigne(c: Client, compteId: string): Promise<{ m: Memoire; version: number | null }> {
  const { rows } = await c.query<{ donnees_chiffrees: string; version: number }>("SELECT donnees_chiffrees, version FROM memoires WHERE compte_id = $1", [compteId])
  if (!rows.length) return { m: memoireVide(), version: null }
  const brut = rows[0].donnees_chiffrees
  // Le levier `memoire_en_clair` écrit du JSON en clair : relu ici pour que le reste du test tourne, jamais hors levier.
  const texteClair = sabotage("memoire_en_clair") && brut.startsWith("{") ? brut : dechiffrer(brut, await cleDuCompte(c, compteId), ctxMemoire(compteId))
  return { m: MemoireSchema.parse(JSON.parse(texteClair)), version: rows[0].version }
}

export async function lireMemoire(compteId: string, c: Client = base()): Promise<Memoire> {
  if (!(await tablesMemoire(c))) return memoireVide()
  return (await lireLigne(c, compteId)).m
}

export type Refus = { refus: "VALIDATION_ERROR" | "INTROUVABLE" | "LISTE_PLEINE" | "NON_ANNULABLE"; message: string }
const refus = (r: Refus["refus"], message: string): Refus => ({ refus: r, message })
export const estRefus = (x: unknown): x is Refus => typeof x === "object" && x !== null && "refus" in x

export const ESSAIS_ECRITURE = 3

/**
 * Relit, applique `changer`, écrit si quelque chose a changé. `apresLecture` : un crochet pour les tests, qui fait passer une autre écriture
 * entre la lecture et l'écriture (injection de dépendance, règle 9 ; levier `memoire_sans_version`).
 */
export async function changerMemoire(
  compteId: string,
  changer: (m: Memoire, maintenant: Date) => Memoire | Refus,
  o: { client?: Client; apresLecture?: () => Promise<void> } = {},
): Promise<Memoire | Refus> {
  const c = o.client ?? base()
  for (let essai = 0; essai < ESSAIS_ECRITURE; essai++) {
    const { m, version } = await lireLigne(c, compteId)
    const maintenant = new Date()
    const apres = changer(structuredClone(m), maintenant)
    if (estRefus(apres)) return apres
    const elaguee = elaguer(apres, maintenant)
    if (JSON.stringify(elaguee) === JSON.stringify(m)) return m
    await o.apresLecture?.()
    const clair = JSON.stringify(elaguee)
    const donnees = sabotage("memoire_en_clair") ? clair : chiffrer(clair, await cleDuCompte(c, compteId), ctxMemoire(compteId))
    const { rowCount } =
      version === null
        ? await c.query("INSERT INTO memoires (compte_id, donnees_chiffrees) VALUES ($1, $2) ON CONFLICT (compte_id) DO NOTHING", [compteId, donnees])
        : sabotage("memoire_sans_version")
          ? await c.query("UPDATE memoires SET donnees_chiffrees = $2, version = version + 1, modifie_le = now() WHERE compte_id = $1", [compteId, donnees])
          : await c.query("UPDATE memoires SET donnees_chiffrees = $2, version = version + 1, modifie_le = now() WHERE compte_id = $1 AND version = $3", [compteId, donnees, version])
    if (rowCount) return elaguee
  }
  throw new Error(`mémoire : ${ESSAIS_ECRITURE} écritures concurrentes de suite, geste abandonné`)
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Les gestes de l'élève dans « Voir et corriger » (PLAN-SITE 5) : origine `eleve`, `par: compte`, aucune conversation.

export const GesteSchema = z.discriminatedUnion("geste", [
  z.object({ geste: z.literal("modifier"), champ: z.string(), valeur: z.unknown(), ancienne: z.unknown().optional() }).strict(),
  z.object({ geste: z.literal("ajouter"), champ: z.string(), valeur: z.unknown() }).strict(),
  z.object({ geste: z.literal("retirer"), champ: z.string(), valeur: z.unknown().optional() }).strict(),
  z.object({ geste: z.literal("annuler"), trace: z.string().max(40) }).strict(),
  z.object({ geste: z.literal("retirer_resume"), resume: z.string().max(40) }).strict(),
])
export type Geste = z.infer<typeof GesteSchema>

const nouvelId = () => randomBytes(6).toString("base64url")

function tracer(m: Memoire, l: Omit<LigneTrace, "id" | "origine" | "par" | "conversation">) {
  m.trace.push({ id: nouvelId(), origine: "eleve", par: "compte", conversation: null, ...l })
}
const faitEleve = (valeur: Valeur, le: string): Fait => ({ valeur, le, origine: "eleve", conversation: null })
const elementsDe = (m: Memoire, champ: DeListe) => ((m.profil[champ] as { elements?: Fait[] } | undefined)?.elements ?? [])
const simpleDe = (m: Memoire, champ: Simple) => m.profil[champ] as Fait | undefined
function poserElements(m: Memoire, champ: DeListe, elements: Omit<Fait, "lies">[]) {
  if (elements.length) m.profil[champ] = { elements }
  else delete m.profil[champ]
}

/** Applique un geste de l'élève à la mémoire. Pure : la lecture et l'écriture sont à `changerMemoire`. */
export function appliquerGeste(m: Memoire, g: Geste, maintenant: Date): Memoire | Refus {
  const le = maintenant.toISOString()
  if (g.geste === "retirer_resume") {
    if (!m.resumes.some((r) => r.id === g.resume)) return refus("INTROUVABLE", "Ce résumé n'existe plus.")
    m.resumes = m.resumes.filter((r) => r.id !== g.resume)
    return m
  }
  if (g.geste === "annuler") return annuler(m, g.trace, le)

  const { champ } = g
  if (!estSimple(champ) && !estListe(champ)) return refus("VALIDATION_ERROR", "Rubrique inconnue.")
  if (g.geste !== "retirer" && ECRIT_PAR_LE_MOTEUR_SEUL.has(champ)) return refus("VALIDATION_ERROR", "Cette rubrique se remplit en parlant à Claire.")
  const lue = g.geste === "retirer" && g.valeur === undefined ? null : valeurValide(champ, g.valeur)
  if (lue && !lue.ok) return refus("VALIDATION_ERROR", "Valeur refusée.")
  const valeur = lue?.ok ? lue.valeur : null

  if (estSimple(champ)) {
    const actuel = simpleDe(m, champ)
    if (g.geste === "retirer") {
      if (!actuel) return refus("INTROUVABLE", "Rien à retirer.")
      delete m.profil[champ]
      tracer(m, { le, champ, type: "retrait", valeur: null, avant: actuel.valeur })
      return m
    }
    if (g.geste === "ajouter" && actuel) return refus("VALIDATION_ERROR", "Déjà renseigné : modifiez-le.")
    if (actuel && memeValeur(actuel.valeur, valeur)) return m
    // L'élève qui corrige sa ville ne donne pas de code INSEE : celui d'avant ne vaut plus pour la nouvelle.
    m.profil[champ] = faitEleve(valeur as Valeur, le)
    tracer(m, actuel ? { le, champ, type: "modif", valeur, avant: actuel.valeur } : { le, champ, type: "ajout", valeur, avant: null })
    return m
  }

  const elements = elementsDe(m, champ)
  const { max } = LISTES[champ]
  if (g.geste === "ajouter") {
    if (elements.some((e) => memeValeur(e.valeur, valeur))) return m
    if (elements.length >= max) return refus("LISTE_PLEINE", `Au plus ${max} dans cette rubrique.`)
    poserElements(m, champ, [...elements, faitEleve(valeur as Valeur, le)])
    tracer(m, { le, champ, type: "ajout", valeur, avant: null })
    return m
  }
  if (g.geste === "retirer") {
    if (valeur === null) return refus("VALIDATION_ERROR", "Dites quel élément retirer.")
    const vise = elements.find((e) => memeValeur(e.valeur, valeur))
    if (!vise) return refus("INTROUVABLE", "Rien à retirer.")
    poserElements(m, champ, elements.filter((e) => e !== vise))
    tracer(m, { le, champ, type: "retrait", valeur: null, avant: vise.valeur })
    return m
  }
  // modifier un élément : `ancienne` dit lequel.
  const ancienne = valeurValide(champ, g.ancienne)
  if (!ancienne.ok) return refus("VALIDATION_ERROR", "Dites quel élément modifier.")
  const vise = elements.find((e) => memeValeur(e.valeur, ancienne.valeur))
  if (!vise) return refus("INTROUVABLE", "Cet élément n'existe plus.")
  if (memeValeur(vise.valeur, valeur)) return m
  if (elements.some((e) => e !== vise && memeValeur(e.valeur, valeur))) {
    poserElements(m, champ, elements.filter((e) => e !== vise))
  } else {
    poserElements(m, champ, elements.map((e) => (e === vise ? faitEleve(valeur as Valeur, le) : e)))
  }
  tracer(m, { le, champ, type: "modif", valeur, avant: vise.valeur })
  return m
}

/** « Annuler » remet l'ancienne valeur d'une modification ou d'un retrait, tant qu'elle est gardée (30 jours) et une seule fois. */
function annuler(m: Memoire, id: string, le: string): Memoire | Refus {
  const l = m.trace.find((x) => x.id === id)
  if (!l || l.type === "ajout" || l.annulee || l.avant == null) return refus("NON_ANNULABLE", "Ce changement ne peut plus être annulé.")
  const { champ } = l
  const avant = l.avant
  if (estSimple(champ)) {
    const actuel = simpleDe(m, champ)
    m.profil[champ] = faitEleve(avant, le)
    tracer(m, actuel ? { le, champ, type: "modif", valeur: avant, avant: actuel.valeur } : { le, champ, type: "ajout", valeur: avant, avant: null })
  } else if (estListe(champ)) {
    const elements = elementsDe(m, champ)
    const restants = l.type === "modif" ? elements.filter((e) => !memeValeur(e.valeur, l.valeur)) : elements
    if (!restants.some((e) => memeValeur(e.valeur, avant))) {
      if (restants.length >= LISTES[champ].max) return refus("LISTE_PLEINE", `Au plus ${LISTES[champ].max} dans cette rubrique.`)
      restants.push(faitEleve(avant, le))
    }
    poserElements(m, champ, restants)
    tracer(m, l.type === "modif" ? { le, champ, type: "modif", valeur: avant, avant: l.valeur } : { le, champ, type: "ajout", valeur: avant, avant: null })
  } else return refus("NON_ANNULABLE", "Ce changement ne peut plus être annulé.")
  l.annulee = true
  return m
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Ce que Claire écrit par l'envoi signé (lot 3 ; CONTRAT 5.2 et 5.4, 3.1 bis point 4 ; PLAN-SITE 6.2, « Ce qui s'applique »). Deux sortes de
// changements seulement : `ajout` (case vide, élément nouveau ; origine `claire`) et `modif` ou `retrait` confirmés par écrit (origine `eleve`,
// `par: ecrit`). Chaque fait garde la conversation d'où il vient (M-S3). Pure : la lecture et l'écriture sont à `changerMemoire`.

export interface ChangementRecu {
  champ: string
  type: "ajout" | "modif" | "retrait"
  valeur: unknown
  lies?: { code_insee: string }
  confirme: "ecrit" | null
}
/** Pourquoi un changement reçu n'a rien écrit : compté au journal de la réception, jamais avec sa valeur. */
export type MotifIgnore = "valeur" | "non_confirme" | "case_remplie" | "liste_pleine" | "eleve_plus_recent" | "forme"

export function appliquerEnvoi(
  m: Memoire,
  changements: ChangementRecu[],
  o: { conversation: string; reserveLe: Date; maintenant: Date },
): { m: Memoire; ecrits: number; ignores: MotifIgnore[] } {
  const le = o.maintenant.toISOString()
  const ignores: MotifIgnore[] = []
  let ecrits = 0
  const ligne = (l: Omit<LigneTrace, "id" | "conversation">) => m.trace.push({ id: nouvelId(), conversation: o.conversation, ...l })
  const fait = (valeur: Valeur, origine: Origine, lies?: { code_insee: string }): Fait => ({ valeur, ...(lies ? { lies } : {}), le, origine, conversation: o.conversation })
  /** M-C2 : l'élève a corrigé pendant que Claire répondait ; sa correction ne se remplace pas par ce tour. Horloge du site des deux côtés. */
  const protege = (f: Pick<Fait, "origine" | "le">) => !sabotage("eleve_ecrase") && f.origine === "eleve" && new Date(f.le) > o.reserveLe

  for (const ch of changements) {
    const { champ } = ch
    if (!estSimple(champ) && !estListe(champ)) {
      ignores.push("forme")
      continue
    }
    if (ch.type !== "ajout" && ch.confirme !== "ecrit") {
      // L'écriture directe d'une case remplie est la proposition (5.5) : sans oui écrit, rien ne s'écrit ici non plus.
      ignores.push("non_confirme")
      continue
    }
    const lue = ch.type === "retrait" && ch.valeur === null ? null : valeurValide(champ, ch.valeur)
    if (lue && !lue.ok) {
      ignores.push("valeur")
      continue
    }
    const valeur = lue?.ok ? lue.valeur : null
    const lies = champ === "commune" && ch.lies?.code_insee ? { code_insee: ch.lies.code_insee } : undefined

    if (estSimple(champ)) {
      const actuel = simpleDe(m, champ)
      if (ch.type === "retrait") {
        if (!actuel) continue
        if (valeur !== null && !memeValeur(actuel.valeur, valeur)) continue
        if (protege(actuel)) {
          ignores.push("eleve_plus_recent")
          continue
        }
        delete m.profil[champ]
        ligne({ le, champ, type: "retrait", valeur: null, avant: actuel.valeur, origine: "eleve", par: "ecrit" })
        ecrits++
        continue
      }
      if (actuel && memeValeur(actuel.valeur, valeur)) continue
      if (ch.type === "ajout") {
        // La case s'est remplie ailleurs après le départ du tour : un ajout ne la remplace pas (il aurait fallu une proposition).
        if (actuel) {
          ignores.push("case_remplie")
          continue
        }
        m.profil[champ] = fait(valeur as Valeur, "claire", lies)
        ligne({ le, champ, type: "ajout", valeur, avant: null, origine: "claire", par: "envoi" })
        ecrits++
        continue
      }
      if (actuel && protege(actuel)) {
        ignores.push("eleve_plus_recent")
        continue
      }
      m.profil[champ] = fait(valeur as Valeur, "eleve", lies)
      // 3.1 bis, point 4 : un `modif` sur une case vide (oubliée entre-temps) s'écrit comme un ajout, sans « Annuler » vers la valeur oubliée.
      ligne(actuel ? { le, champ, type: "modif", valeur, avant: actuel.valeur, origine: "eleve", par: "ecrit" } : { le, champ, type: "ajout", valeur, avant: null, origine: "eleve", par: "ecrit" })
      ecrits++
      continue
    }

    const elements = elementsDe(m, champ)
    if (ch.type === "ajout") {
      if (elements.some((e) => memeValeur(e.valeur, valeur))) continue
      if (elements.length >= LISTES[champ].max) {
        ignores.push("liste_pleine")
        continue
      }
      poserElements(m, champ, [...elements, fait(valeur as Valeur, "claire")])
      ligne({ le, champ, type: "ajout", valeur, avant: null, origine: "claire", par: "envoi" })
      ecrits++
      continue
    }
    if (ch.type === "modif") {
      // Le moteur ne produit pas de `modif` d'un élément de liste (une liste ajoute, `oublier` retire : CONTRAT 5.5.1).
      ignores.push("forme")
      continue
    }
    const vises = valeur === null ? elements : elements.filter((e) => memeValeur(e.valeur, valeur))
    const gardes = vises.filter(protege)
    if (gardes.length) ignores.push("eleve_plus_recent")
    const partent = vises.filter((e) => !gardes.includes(e))
    if (!partent.length) continue
    poserElements(m, champ, elements.filter((e) => !partent.includes(e)))
    for (const e of partent) ligne({ le, champ, type: "retrait", valeur: null, avant: e.valeur, origine: "eleve", par: "ecrit" })
    ecrits++
  }
  return { m, ecrits, ignores }
}

/**
 * Une détresse vue dans une conversation (M-S3 ; décision D4 du contrat des comptes : toute la conversation) : ce qu'elle a appris part de la
 * mémoire et de la trace, avec son résumé. Ma liste et la reprise ont leurs fonctions (liste.ts, reprises.ts).
 */
export function sansLaConversation(m: Memoire, conversation: string): Memoire {
  for (const [champ, v] of Object.entries(m.profil)) {
    if ("elements" in v) {
      const restent = v.elements.filter((e) => e.conversation !== conversation)
      if (restent.length) m.profil[champ] = { elements: restent }
      else delete m.profil[champ]
    } else if (v.conversation === conversation) delete m.profil[champ]
  }
  m.trace = m.trace.filter((l) => l.conversation !== conversation)
  m.resumes = m.resumes.filter((r) => r.conversation !== conversation)
  return m
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Ce que voit l'élève (PLAN-SITE 5). Jamais un hachage de conversation : il ne sort pas du serveur.

export const CHANGEMENT_RECENT_JOURS = 7 // supposé : « 1 changement récent » de la ligne de Mon compte

export function vueMemoire(m: Memoire, maintenant: Date) {
  const rubriques = Object.entries(m.profil)
    .filter(([champ]) => champ in RUBRIQUES)
    .map(([champ, v]) => {
      const faits = "elements" in v ? v.elements : [v]
      return {
        champ,
        rubrique: RUBRIQUES[champ as ChampMemoire],
        liste: "elements" in v,
        elements: faits.map((f) => ({ valeur: f.valeur, libelle: libelleDe(champ as ChampMemoire, f.valeur), origine: f.origine, le: f.le })),
      }
    })
  const changements = m.trace
    .filter((l) => l.type !== "ajout" && l.champ in RUBRIQUES)
    .reverse()
    .map((l) => ({
      id: l.id,
      le: l.le,
      champ: l.champ,
      rubrique: RUBRIQUES[l.champ as ChampMemoire],
      type: l.type,
      valeur: l.valeur === null ? null : libelleDe(l.champ as ChampMemoire, l.valeur),
      avant: l.avant == null ? null : libelleDe(l.champ as ChampMemoire, l.avant),
      par: l.par,
      annulable: !l.annulee && l.avant != null,
    }))
  const depuis = maintenant.getTime() - CHANGEMENT_RECENT_JOURS * JOUR
  return {
    rubriques,
    resumes: m.resumes.map((r) => ({ id: r.id, texte: r.texte, le: r.le })),
    changements,
    retenus: rubriques.reduce((n, r) => n + r.elements.length, 0),
    recents: changements.filter((c) => new Date(c.le).getTime() >= depuis).length,
  }
}
export type VueMemoire = ReturnType<typeof vueMemoire>

const libelleDe = (champ: ChampMemoire, v: Valeur): string => {
  if (typeof v === "object") return v.commune ?? v.region ?? (v.departement ? `département ${v.departement}` : "")
  if (champ === "mobilite_km") return `${v} km`
  if (champ === "moyenne") return `${String(v).replace(".", ",")} de moyenne`
  return libelleValeur(champ, v)
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// L'oubli (CONTRAT v1.4, 3.1 bis ; PLAN-SITE 4 et 4.1). Éteindre et « Tout oublier » passent par la même fonction.

/**
 * Efface ce que Claire sait (la ligne `memoires`), les reprises de **toutes** les conversations, et date l'oubli. Ma liste, classe et voie ne
 * bougent pas (QS-5 ; 3.1 bis, chemins relus). Dans la transaction du geste.
 */
export async function oublier(c: Client, compteId: string): Promise<void> {
  if (!sabotage("eteindre_garde_memoire")) await c.query("DELETE FROM memoires WHERE compte_id = $1", [compteId])
  if (!sabotage("oubli_garde_reprises")) await c.query("DELETE FROM reprises WHERE compte_id = $1", [compteId])
  await c.query("INSERT INTO profils (compte_id) VALUES ($1) ON CONFLICT (compte_id) DO NOTHING", [compteId])
  await c.query("UPDATE profils SET oubli_le = now() WHERE compte_id = $1", [compteId])
}

export const toutOublier = (compteId: string) => transaction((c) => oublier(c, compteId))

/**
 * La seule réponse du site à « cette conversation est-elle d'avant l'oubli ? » (PLAN-SITE 4.1) : elle a un tour réservé avant `oubli_le`.
 * Appelée par la réception (lot 3), l'envoi et les résumés (lot 4), le bouton (lot 6).
 */
export async function conversationAvantOubli(c: Client, compteId: string, conversationHache: string): Promise<boolean> {
  const { rows } = await c.query<{ avant: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM tours t JOIN profils p ON p.compte_id = t.compte_id
                     WHERE t.compte_id = $1 AND t.conversation_hache = $2 AND p.oubli_le IS NOT NULL AND t.cree_le < p.oubli_le) AS avant`,
    [compteId, conversationHache],
  )
  return rows[0].avant
}

/** L'interrupteur (décision 5A) : chaque geste écrit une ligne `consentements`, sujet `memoire`, comme les notifications. Éteindre oublie. */
export const VERSION_MEMOIRE = "memoire-v1"
export async function poserInterrupteur(c: Client, compteId: string, allumee: boolean): Promise<void> {
  if (!allumee) await oublier(c, compteId)
  await c.query("UPDATE profils SET memoire = $2 WHERE compte_id = $1", [compteId, allumee])
  await c.query("INSERT INTO consentements (compte_id, sujet, version_texte, valeur) VALUES ($1, 'memoire', $2, $3)", [compteId, VERSION_MEMOIRE, allumee])
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Effacements (PLAN-SITE 9) et export.

/**
 * « Effacer l'historique » (toutes) ou une conversation : leurs résumés et leurs reprises partent avec elles. Ce que Claire y a appris reste
 * dans le profil retenu (QS-4 A, Matteo 15372). Dans la transaction du geste ; rien à faire si la 0014 n'est pas jouée.
 */
export async function effacerTraceDesConversations(c: Client, compteId: string, conversationId?: string): Promise<void> {
  if (!(await tablesMemoire(c)) || sabotage("historique_garde_memoire")) return
  const idHache = conversationId === undefined ? null : hacher(conversationId)
  if (idHache === null) await c.query("DELETE FROM reprises WHERE compte_id = $1", [compteId])
  else await c.query("DELETE FROM reprises WHERE compte_id = $1 AND id_hache = $2", [compteId, idHache])
  const { version } = await lireLigne(c, compteId)
  if (version === null) return
  await changerMemoire(compteId, (m) => ({ ...m, resumes: idHache === null ? [] : m.resumes.filter((r) => r.conversation !== idHache) }), { client: c })
}

/** Ce que l'export rend de la mémoire, de Ma liste et des reprises (PLAN-SITE 9 : le profil de chaque reprise). Rien si la 0014 n'est pas jouée. */
export async function exporterMemoire(compteId: string) {
  const c = base()
  if (!(await tablesMemoire(c)) || sabotage("export_sans_memoire")) return {}
  const { rows: p } = await c.query<{ memoire: boolean; oubli_le: Date | null }>("SELECT memoire, oubli_le FROM profils WHERE compte_id = $1", [compteId])
  const m = await lireMemoire(compteId, c)
  const cle = await cleDuCompte(c, compteId)
  const { rows: l } = await c.query<{ donnees_chiffrees: string }>("SELECT donnees_chiffrees FROM listes WHERE compte_id = $1", [compteId])
  const { rows: r } = await c.query<{ id_hache: string; donnees_chiffrees: string; modifie_le: Date }>(
    "SELECT id_hache, donnees_chiffrees, modifie_le FROM reprises WHERE compte_id = $1 ORDER BY modifie_le DESC",
    [compteId],
  )
  const memoire = {
    allumee: p[0]?.memoire ?? true,
    dernier_oubli: p[0]?.oubli_le ?? null,
    profil: Object.fromEntries(Object.entries(m.profil).map(([k, v]) => [k, "elements" in v ? v.elements.map((x) => sauf(x, "conversation")) : sauf(v, "conversation")])),
    resumes: m.resumes.map((x) => ({ texte: x.texte, le: x.le })),
    changements: m.trace.map((x) => sauf(x, "id", "conversation")),
  }
  const ma_liste = l.length ? JSON.parse(dechiffrer(l[0].donnees_chiffrees, cle, ctxListe(compteId))) : null
  // Ce que Claire savait dans chaque conversation en cours : des données de l'élève, pas seulement un état technique (PLAN-SITE 9, v4).
  const reprises = r.map((x) => {
    const d = JSON.parse(dechiffrer(x.donnees_chiffrees, cle, ctxReprise(compteId, x.id_hache))) as { moteur?: { profil?: unknown } }
    return { modifiee_le: x.modifie_le, profil: d.moteur?.profil ?? null }
  })
  if (memoireOuverte()) return { memoire, ma_liste, reprises }
  // Fermée sur le site (variable absente, 0014 jouée : la prod du 15/11) : ce qui est gardé sort toujours, mais rien de vide ni d'interrupteur.
  // Avant, l'export de chaque compte disait `memoire: { allumee: true, ... }` pour une fonction que l'élève n'a jamais vue (mesuré le 15/11,
  // build sans CLAIRIERE_MEMOIRE). `allumee` vient du DEFAULT true de la 0014, pas d'un choix de l'élève.
  const gardee = { dernier_oubli: memoire.dernier_oubli, profil: memoire.profil, resumes: memoire.resumes, changements: memoire.changements }
  const vide = !Object.keys(gardee.profil).length && !gardee.resumes.length && !gardee.changements.length && !gardee.dernier_oubli
  return { ...(vide ? {} : { memoire: gardee }), ...(ma_liste ? { ma_liste } : {}), ...(reprises.length ? { reprises } : {}) }
}
/** Ce que l'export ne rend pas : le hachage de la conversation (il ne sort pas du serveur) et l'identifiant interne d'une ligne. */
function sauf<T extends object>(x: T, ...cles: string[]): Partial<T> {
  return Object.fromEntries(Object.entries(x).filter(([k]) => !cles.includes(k))) as Partial<T>
}

/** Tâche quotidienne : l'ancienne valeur à 30 jours et les lignes à 13 mois partent même si l'élève ne revient pas (QS-9). */
export async function elaguerMemoires(reste: () => boolean = () => true): Promise<{ comptes: number; echecs: number }> {
  if (!(await tablesMemoire(base()))) return { comptes: 0, echecs: 0 }
  const { rows } = await base().query<{ compte_id: string }>("SELECT compte_id FROM memoires")
  let n = 0
  let echecs = 0
  for (const { compte_id } of rows) {
    if (!reste()) break
    // Une ligne illisible n'arrête pas les autres : l'étape se dit en échec (`echecs`, taches.ts), sans nommer le compte.
    try {
      await changerMemoire(compte_id, (m) => m)
      n++
    } catch (e) {
      echecs++
      console.error(JSON.stringify({ level: "error", tache: "memoire", erreur: (e as Error).message.slice(0, 120) }))
    }
  }
  return { comptes: n, echecs }
}
