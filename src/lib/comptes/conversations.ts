/**
 * Conversations sur nos serveurs (docs/comptes/CONTRACT.md, 7.2 ; étude du 03/11, 7.1 à 7.4). Un bloc chiffré par conversation, dernier écrit gagnant, plafond de 50. Le serveur
 * ne cherche pas dedans. Il n'y lit qu'une chose, depuis la mémoire de l'élève (lot 4, `resumes-memoire.ts`, PLAN-SITE 8) : les questions de l'élève et les noms des
 * formations citées d'une conversation passée, pour en demander le résumé au moteur, mémoire allumée seulement, jamais une conversation marquée détresse, santé ou
 * d'avant l'oubli. Les réponses de Claire n'en sortent jamais. Sans `CLAIRIERE_MEMOIRE=on`, rien ne les lit.
 *
 * Détresse hors stockage (décision du 03/11, D4 : crise, fort et léger, toute la conversation). Deux barrières indépendantes :
 * - l'avis du moteur marque le tour sensible : la ligne est supprimée, et seul le hachage de l'id reste pour refuser les écritures suivantes ;
 * - le contenu : une conversation qui porte `clairiere.crise` ou `clairiere.aide` est refusée même si l'avis n'est pas encore là, ou s'il s'est perdu.
 * Un tour sans avis fait patienter l'écriture (423) : c'est ce qui évite d'écrire avant de savoir.
 */
import { createHmac } from "node:crypto"

import type { PoolClient } from "pg"
import { z } from "zod"

import { StoredConversationSchema, type StoredConversation } from "@/lib/storage/conversations"

import { base, transaction } from "./base"
import { chiffrer, cleDuCompte, dechiffrer } from "./chiffre"
import { hacher } from "./compteur"
import { effacerTraceDesConversations, exporterMemoire } from "./memoire"
import { reglages } from "./reglages"
import { sabotage } from "./sabotage"

export const PLAFOND_CONVERSATIONS = 50
export const LOT_IMPORT = 10

export const EcritureSchema = z.object({ donnees: StoredConversationSchema, modifie_le: z.string().datetime({ offset: true }) })
export const ImportSchema = z.object({ conversations: z.array(StoredConversationSchema).max(LOT_IMPORT) })

const ctx = (compteId: string, id: string) => `conversation:${compteId}:${id}`

export function porteDetresse(c: StoredConversation): boolean {
  // `sensible` : la trame `done` le porte aussi quand le filtre n'a rien pu dire (contrat, 4.2).
  return c.messages.some((m) => Boolean(m.clairiere?.crise || m.clairiere?.aide || (m.clairiere as { sensible?: unknown } | undefined)?.sensible === true))
}

/**
 * Une question sans réponse n'a parfois jamais vu le filtre : moteur en panne, mur avec l'aide, flux coupé. Rien, ni avis ni marque, ne dit alors si c'était une détresse, et elle reste dans la conversation
 * quand l'élève enchaîne. Ce texte ne part jamais en base : seule une question suivie de sa réponse s'écrit (revue du 05/11).
 */
export function sansQuestionsSansReponse(c: StoredConversation): StoredConversation {
  return { ...c, messages: c.messages.filter((m, i) => m.role !== "user" || c.messages[i + 1]?.role === "assistant") }
}

/** Avant la refonte, les messages n'ont pas ces champs : impossible de dire s'ils portent une détresse, donc ils ne s'importent pas (étude du 03/11, 7.1). */
export function importable(c: StoredConversation): boolean {
  const reponses = c.messages.filter((m) => m.role === "assistant")
  return reponses.length > 0 && reponses.every((m) => Boolean(m.clairiere)) && !porteDetresse(c)
}

/**
 * Sans lien au compte, et sans le secret hors de la base, personne ne relie cette ligne à une conversation : elle suffit à refuser une écriture, sans dire qui a exprimé une détresse.
 * Elle vaut aussi pour une détresse posée avant d'avoir un compte, dont l'import viendrait plus tard.
 */
function cleSensible(idHache: string): string {
  const secret = process.env.CLAIRIERE_SUJET_SECRET
  if (!secret) throw new Error("CLAIRIERE_SUJET_SECRET absente")
  return createHmac("sha256", secret).update(`sensible:${idHache}`).digest("base64url")
}

/** La marque santé d'une conversation (`conversations_sante`, migration 0014 ; CONTRAT mémoire 7, M-S7) : même clé opaque, autre préfixe. */
export function cleSante(idHache: string): string {
  const secret = process.env.CLAIRIERE_SUJET_SECRET
  if (!secret) throw new Error("CLAIRIERE_SUJET_SECRET absente")
  return createHmac("sha256", secret).update(`sante:${idHache}`).digest("base64url")
}

/** Une détresse a été vue dans cette conversation (marque posée par `retirerSiSensible`). Lue par la réception des copies (copies.ts). */
export async function conversationSensible(c: Pick<PoolClient, "query">, idHache: string): Promise<boolean> {
  const { rows } = await c.query("SELECT 1 FROM conversations_sensibles WHERE cle = $1", [cleSensible(idHache)])
  return rows.length > 0
}

async function marquerSensible(c: Pick<PoolClient, "query">, compteId: string | null, idHache: string): Promise<void> {
  await c.query("INSERT INTO conversations_sensibles (cle) VALUES ($1) ON CONFLICT DO NOTHING", [cleSensible(idHache)])
  if (compteId && !sabotage("sensible_stockee")) await c.query("DELETE FROM conversations WHERE compte_id = $1 AND id_hache = $2", [compteId, idHache])
}

/** Branché sur l'avis de fin de tour (`solderAvis`). */
export async function retirerSiSensible(c: Pick<PoolClient, "query">, t: { compte_id: string | null; conversation_hache: string | null; sensible?: boolean | null }): Promise<void> {
  if (t.sensible && t.conversation_hache) await marquerSensible(c, t.compte_id, t.conversation_hache)
}

export type ResultatEcriture = "ok" | "ignore" | "sensible" | "en_attente" | "efface"

async function ecrire(c: PoolClient, compteId: string, conv: StoredConversation, modifieLe: string): Promise<ResultatEcriture> {
  const idHache = hacher(conv.id)
  const { rows: s } = await c.query("SELECT 1 FROM conversations_sensibles WHERE cle = $1", [cleSensible(idHache)])
  if (s.length && !sabotage("sensible_stockee")) return "sensible"
  if (porteDetresse(conv) && !sabotage("sensible_stockee")) {
    await marquerSensible(c, compteId, idHache)
    return "sensible"
  }
  // Un tour sans avis, de ce compte ou d'avant l'inscription : on ne sait pas encore. L'écriture attend. Après le délai, l'avis est perdu : la réponse, si elle est arrivée, porte ses marques,
  // et sans réponse la question ne s'écrit pas (`sansQuestionsSansReponse`).
  const { rows: t } = await c.query(
    `SELECT 1 FROM tours WHERE conversation_hache = $1 AND (compte_id = $2 OR compte_id IS NULL) AND etat IN ('reserve', 'lance') AND cree_le > now() - ($3 || ' minutes')::interval LIMIT 1`,
    [idHache, compteId, String(reglages().soldePanneMinutes)],
  )
  if (t.length && !sabotage("sensible_stockee")) return "en_attente"
  const { rows: e } = await c.query<{ efface: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM conversations_effacees WHERE compte_id = $1 AND id_hache = $2)
         OR EXISTS (SELECT 1 FROM profils WHERE compte_id = $1 AND conversations_effacees_le >= $3::timestamptz) AS efface`,
    [compteId, idHache, conv.createdAt],
  )
  if (e[0].efface) return "efface"
  const cle = await cleDuCompte(c, compteId)
  const { rowCount } = await c.query(
    `INSERT INTO conversations (compte_id, id, id_hache, donnees_chiffrees, modifie_le) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (compte_id, id) DO UPDATE SET donnees_chiffrees = $4, modifie_le = $5, enregistre_le = now() WHERE conversations.modifie_le <= $5`,
    [compteId, conv.id, idHache, chiffrer(JSON.stringify(sabotage("sensible_stockee") ? conv : sansQuestionsSansReponse(conv)), cle, ctx(compteId, conv.id)), modifieLe],
  )
  await c.query(
    `DELETE FROM conversations WHERE compte_id = $1 AND id IN (SELECT id FROM conversations WHERE compte_id = $1 ORDER BY modifie_le DESC OFFSET $2)`,
    [compteId, PLAFOND_CONVERSATIONS],
  )
  return rowCount ? "ok" : "ignore"
}

export const ecrireConversation = (compteId: string, conv: StoredConversation, modifieLe: string) => transaction((c) => ecrire(c, compteId, conv, modifieLe))

export async function lireConversations(compteId: string): Promise<StoredConversation[]> {
  const { rows } = await base().query<{ id: string; donnees_chiffrees: string }>("SELECT id, donnees_chiffrees FROM conversations WHERE compte_id = $1 ORDER BY modifie_le DESC LIMIT $2", [compteId, PLAFOND_CONVERSATIONS])
  if (!rows.length) return []
  const cle = await cleDuCompte(base(), compteId)
  return rows.map((r) => JSON.parse(dechiffrer(r.donnees_chiffrees, cle, ctx(compteId, r.id))) as StoredConversation)
}

/** Le hachage reste même si la ligne n'existe pas encore : un `PUT` peut être en route. Borné, pour qu'un compte ne remplisse pas la table avec des id inventés. */
export const MAX_EFFACEES = 2000
export async function supprimerConversation(compteId: string, id: string): Promise<void> {
  await transaction(async (c) => {
    await c.query("DELETE FROM conversations WHERE compte_id = $1 AND id = $2", [compteId, id])
    await c.query(
      `INSERT INTO conversations_effacees (compte_id, id_hache) SELECT $1, $2 WHERE (SELECT count(*) FROM conversations_effacees WHERE compte_id = $1) < $3 ON CONFLICT DO NOTHING`,
      [compteId, hacher(id), MAX_EFFACEES],
    )
    // Son résumé et sa reprise partent avec elle ; ce que Claire y a appris reste (QS-4 A, PLAN-SITE 9).
    await effacerTraceDesConversations(c, compteId, id)
  })
}

export async function supprimerConversations(compteId: string): Promise<number> {
  return transaction(async (c) => {
    if (sabotage("effacement_partiel")) return 0
    const { rowCount } = await c.query("DELETE FROM conversations WHERE compte_id = $1", [compteId])
    // La date couvre tout ce qui existait, donc les hachages un par un ne servent plus.
    await c.query("DELETE FROM conversations_effacees WHERE compte_id = $1", [compteId])
    await c.query("INSERT INTO profils (compte_id, conversations_effacees_le) VALUES ($1, now()) ON CONFLICT (compte_id) DO UPDATE SET conversations_effacees_le = now()", [compteId])
    // Tous les résumés et toutes les reprises (PLAN-SITE 9) ; le profil retenu et Ma liste restent.
    await effacerTraceDesConversations(c, compteId)
    return rowCount ?? 0
  })
}

/** Import à la première connexion, par lots : le corps d'une requête Vercel est limité (4,5 Mo, supposé). Rend ce qui a été pris et ce qui a été écarté. */
export async function importerConversations(compteId: string, liste: StoredConversation[]): Promise<{ importees: string[]; exclues: string[] }> {
  const importees: string[] = [], exclues: string[] = []
  for (const conv of liste) {
    if (!importable(conv)) {
      exclues.push(conv.id)
      continue
    }
    const r = await ecrireConversation(compteId, conv, conv.updatedAt)
    if (r === "ok" || r === "ignore") importees.push(conv.id)
    else exclues.push(conv.id)
  }
  return { importees, exclues }
}

/** Ce que le compte contient côté serveur. Les conversations locales restent à ajouter dans le navigateur (étude v2, section 4). */
export async function exporterDonnees(compteId: string, email: string) {
  const { prenomDe, lireProfil } = await import("./profil")
  const profil = await lireProfil(compteId)
  const cle = await cleDuCompte(base(), compteId)
  const { rows: droits } = await base().query("SELECT source, offre, payeur, debut_le, fin_le, fin_prevue, ferme_le, motif_fermeture FROM droits WHERE compte_id = $1 ORDER BY id", [compteId])
  const { rows: consentements } = await base().query("SELECT sujet, version_texte, valeur, donne_le FROM consentements WHERE compte_id = $1 ORDER BY id", [compteId])
  return {
    email,
    profil: profil
      ? {
          prenom: await prenomDe(compteId, profil.prenom_chiffre),
          naissance: profil.naissance_chiffree ? dechiffrer(profil.naissance_chiffree, cle, `naissance:${compteId}`) : null,
          classe: profil.classe,
          voie: profil.voie,
          notifications: profil.notifications,
        }
      : null,
    droits,
    consentements,
    rappels_envoyes: (await base().query("SELECT rappel, envoye_le FROM rappels_envoyes WHERE compte_id = $1 ORDER BY envoye_le", [compteId])).rows,
    conversations: await lireConversations(compteId),
    // Ce que Claire sait, Ma liste et les reprises (PLAN-SITE 9), dès que la migration 0014 est jouée.
    ...(await exporterMemoire(compteId)),
  }
}
