/**
 * Les résumés des conversations passées (ordre 2026-11-14-1855, lot 4 ; CONTRAT v1.8, section 6 et 3.1 bis point 6 ; PLAN-SITE v4, section 8).
 * Demandés au moteur par `POST /v2/court`, usage `memoire` (consigne du moteur, validée par Matteo 15372) ; rangés dans la mémoire, 5 au plus.
 *
 * Quand : mémoire allumée seulement, à la première question d'une nouvelle conversation, après le départ du flux (`waitUntil` : rien ne
 * s'ajoute à l'attente de l'élève), pour la conversation la plus récente sans résumé ou modifiée depuis ; et au rattrapage de la tâche
 * quotidienne. Le serveur déchiffre pour cela les conversations gardées et en tire les questions de l'élève, jamais les réponses de Claire.
 *
 * Jamais de résumé, ni de ligne de secours, pour une conversation marquée détresse (`conversations_sensibles`) ou santé
 * (`conversations_sante`), ni d'avant l'oubli (M-O5). Levier `resume_conversation_sante`.
 *
 * Ligne de secours (Q3 A) quand le moteur ne rend pas de texte : la date et les formations citées. **Sans le titre de la conversation** (choix
 * le plus sûr de la nuit du 15/11, à présenter à Matteo) : le titre vient de la première question, et un `texte` nul peut venir du lexique
 * santé du moteur (CONTRAT 6) ; le titre porterait alors ce que le moteur vient d'écarter.
 */
import { randomBytes } from "node:crypto"

import type { PoolClient } from "pg"

import type { StoredConversation } from "@/lib/storage/conversations"

import { base } from "./base"
import { billetDuTour } from "./billet"
import { hacher } from "./compteur"
import { cleSante, conversationSensible, lireConversations } from "./conversations"
import { changerMemoire, conversationAvantOubli, lireMemoire, memoireOuverte, tablesMemoire, type Memoire } from "./memoire"
import { RESUMES_MAX } from "./envoi-memoire"
import { sabotage } from "./sabotage"

type Client = Pick<PoolClient, "query">

const MESSAGES_MAX = 20
const MESSAGE_MAX = 500
const FORMATIONS_MAX = 10
const FORMATION_MAX = 120
const TEXTE_MAX = 240

export type AppelCourt = (corps: { usage: "memoire"; messages_eleve: string[]; formations: string[] }, billet: string | null) => Promise<{ statut: number; texte: string | null }>

export const appelCourtDuMoteur: AppelCourt = async (corps, billet) => {
  const api = process.env.ORIENTIA_API_URL
  if (!api) return { statut: 0, texte: null }
  try {
    const r = await fetch(`${api.replace(/\/$/, "")}/v2/court`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(billet ? { "x-clairiere-billet": billet } : {}),
        ...(process.env.ORIENTIA_API_KEY ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` } : {}),
      },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(20_000),
    })
    const lu = (await r.json().catch(() => null)) as { texte?: unknown } | null
    return { statut: r.status, texte: typeof lu?.texte === "string" ? lu.texte : null }
  } catch {
    return { statut: 0, texte: null }
  }
}

/** Ce qu'on envoie au moteur : les questions de l'élève (les 20 dernières, 500 caractères) et les noms des formations citées (10, 120). */
export function entreeDuResume(c: StoredConversation): { messages_eleve: string[]; formations: string[] } {
  const messages_eleve = c.messages
    .filter((m) => m.role === "user" && m.content.trim())
    .slice(-MESSAGES_MAX)
    .map((m) => m.content.trim().slice(0, MESSAGE_MAX))
  const noms = new Set<string>()
  for (const m of c.messages) for (const b of m.formations?.blocs ?? []) for (const f of b.formations) noms.add(f.nom.slice(0, FORMATION_MAX))
  return { messages_eleve, formations: [...noms].slice(0, FORMATIONS_MAX) }
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
/** La ligne de secours (Q3 A), sans le titre : date et formations citées, bornée à 240 caractères. */
export function ligneDeSecours(le: Date, formations: string[]): string {
  const d = `${le.getUTCDate() === 1 ? "1er" : le.getUTCDate()} ${MOIS[le.getUTCMonth()]}`
  const t = formations.length ? `Conversation du ${d} : ${formations.join(", ")}.` : `Conversation du ${d}.`
  return t.length <= TEXTE_MAX ? t : `${t.slice(0, TEXTE_MAX - 1)}…`
}

/** Peut-on résumer cette conversation ? Ni détresse, ni santé, ni d'avant l'oubli (PLAN-SITE 8 ; 3.1 bis point 6). */
async function resumable(c: Client, compteId: string, idHache: string): Promise<boolean> {
  if (sabotage("resume_conversation_sante")) return true
  if (await conversationSensible(c, idHache)) return false
  const { rows } = await c.query("SELECT 1 FROM conversations_sante WHERE cle = $1", [cleSante(idHache)])
  if (rows.length) return false
  return !(await conversationAvantOubli(c, compteId, idHache))
}

/** Le dernier tour soldé d'une conversation : un résumé par dernier tour (CONTRAT 6). */
async function dernierTourSolde(c: Client, compteId: string, idHache: string) {
  const { rows } = await c.query<{ tour_id: string; tour_cle: string; classe: string }>(
    "SELECT tour_id, tour_cle, classe FROM tours WHERE compte_id = $1 AND conversation_hache = $2 AND etat = 'solde' ORDER BY cree_le DESC LIMIT 1",
    [compteId, idHache],
  )
  return rows[0] ?? null
}

export type IssueResume = "fermee" | "eteinte" | "rien" | "resume" | "secours"

/**
 * Résume la conversation la plus récente qui n'a pas de résumé de son dernier tour, en dehors de `conversationEnCours` (id clair). Une seule
 * par appel : la suivante attendra la question suivante ou le rattrapage.
 */
export async function resumerUneConversation(compteId: string, conversationEnCours: string | null, o: { appeler?: AppelCourt; maintenant?: Date } = {}): Promise<IssueResume> {
  const c = base()
  if (!memoireOuverte() || !(await tablesMemoire(c))) return "fermee"
  const { rows: p } = await c.query<{ memoire: boolean }>("SELECT memoire FROM profils WHERE compte_id = $1", [compteId])
  if (!(p[0]?.memoire ?? true)) return "eteinte"
  const m = await lireMemoire(compteId, c)
  const conversations = (await lireConversations(compteId)).filter((x) => x.id !== conversationEnCours)
  for (const conv of conversations) {
    const idHache = hacher(conv.id)
    const t = await dernierTourSolde(c, compteId, idHache)
    if (!t) continue
    if (m.resumes.some((r) => r.conversation === idHache && r.dernier_tour === t.tour_id)) continue
    if (!(await resumable(c, compteId, idHache))) continue
    const entree = entreeDuResume(conv)
    if (!entree.messages_eleve.length) continue
    // Le billet du dernier tour : le moteur garde un résumé par `tour_id` (409 au second). Il se refait ici à l'identique depuis la clé du tour.
    const { billet, tourId } = billetDuTour({ tourCle: t.tour_cle, cid: conv.id.slice(0, 64), entreeSujet: `compte:${compteId}`, classe: t.classe as never, mode: "complet" })
    if (tourId !== t.tour_id) continue
    const r = await (o.appeler ?? appelCourtDuMoteur)({ usage: "memoire", ...entree }, billet)
    const maintenant = o.maintenant ?? new Date()
    const texte = r.statut === 200 && r.texte ? r.texte.trim().slice(0, TEXTE_MAX) : ligneDeSecours(maintenant, entree.formations)
    await changerMemoire(compteId, (x: Memoire) => ({
      ...x,
      resumes: [{ id: randomBytes(6).toString("base64url"), conversation: idHache, texte, le: maintenant.toISOString(), dernier_tour: t.tour_id }, ...x.resumes.filter((y) => y.conversation !== idHache)]
        .sort((a, b) => b.le.localeCompare(a.le))
        .slice(0, RESUMES_MAX),
    }))
    console.info(JSON.stringify({ level: "info", route: "memoire-resume", issue: r.statut === 200 && r.texte ? "resume" : "secours", statut: r.statut }))
    return r.statut === 200 && r.texte ? "resume" : "secours"
  }
  return "rien"
}

/** Rattrapage de la tâche quotidienne (PLAN-SITE 8) : une conversation par compte allumé, tant que la tâche a du temps. Un compte en panne n'arrête pas les autres. */
export async function rattraperResumes(reste: () => boolean = () => true, o: { appeler?: AppelCourt } = {}): Promise<{ comptes: number; resumes: number; echecs: number }> {
  if (!memoireOuverte() || !(await tablesMemoire(base()))) return { comptes: 0, resumes: 0, echecs: 0 }
  const { rows } = await base().query<{ compte_id: string }>("SELECT compte_id FROM profils WHERE memoire AND EXISTS (SELECT 1 FROM conversations c WHERE c.compte_id = profils.compte_id)")
  let comptes = 0
  let resumes = 0
  let echecs = 0
  for (const { compte_id } of rows) {
    if (!reste()) break
    try {
      comptes++
      const issue = await resumerUneConversation(compte_id, null, o)
      if (issue === "resume" || issue === "secours") resumes++
    } catch (e) {
      echecs++
      console.error(JSON.stringify({ level: "error", tache: "resumes", erreur: (e as Error).message.slice(0, 120) }))
    }
  }
  return { comptes, resumes, echecs }
}
