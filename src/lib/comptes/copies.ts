/**
 * Les conversations gardées, côté site (ordre 2026-11-12-1325, lot 3 ; contrat v2, docs/comptes/CONTRACT.md sections 12.3 et 12.4 ;
 * migration 0013). La réception d'une copie du moteur, et tous ses effacements.
 *
 * Trois secrets, aucun en base : CLAIRIERE_COPIE_SECRET (signature du moteur, distinct de celui des avis), CLAIRIERE_CLE_RELECTURE
 * (32 octets en base64, chiffrement du texte, jamais la clé maîtresse), CLAIRIERE_RELECTURE_SECRET (HMAC des deux clés opaques).
 * `CLAIRIERE_RELECTURE=on` ouvre la réception ; absente, une copie bien signée reçoit 204 et rien n'est écrit.
 *
 * La copie n'est qu'une proposition du moteur : tout se revérifie ici contre la base, dans une transaction, et une seule condition qui
 * manque suffit pour ne rien écrire. Le moteur reçoit 204 dans tous ces cas, il n'a pas à savoir pourquoi ; le refus est compté.
 */
import { createHmac, randomUUID } from "node:crypto"

import type { PoolClient } from "pg"

import { alerterMatteo } from "./alertes"
import { signatureValide } from "./avis"
import { base, transaction } from "./base"
import { chiffrer, dechiffrer } from "./chiffre"
import { lireCopie } from "./copie"
import { conversationSensible } from "./conversations"
import { etatRelecture, relectureOuverte } from "./relecture"
import { sabotage } from "./sabotage"

type Client = Pick<PoolClient, "query">

function secretRelecture(): string {
  const s = process.env.CLAIRIERE_RELECTURE_SECRET
  if (!s) throw new Error("CLAIRIERE_RELECTURE_SECRET absente")
  return s
}
const hmac = (entree: string) => createHmac("sha256", secretRelecture()).update(entree).digest("base64url")
/** Les deux clés opaques : sans le secret, hors de la base, personne ne relie une copie à un compte ni à une conversation. */
export const cleEleve = (compteId: string) => hmac(`eleve:${compteId}`)
export const cleConversation = (conversationHache: string) => hmac(`conversation:${conversationHache}`)

function cleTexte(): Buffer {
  const brut = process.env.CLAIRIERE_CLE_RELECTURE
  if (!brut) throw new Error("CLAIRIERE_CLE_RELECTURE absente")
  const cle = Buffer.from(brut, "base64")
  if (cle.length !== 32) throw new Error("CLAIRIERE_CLE_RELECTURE : 32 octets attendus")
  return cle
}
/** Le contexte lie le texte à sa place : recopié sur une autre ligne, il ne se déchiffre plus. */
export const contexteCopie = (cleConv: string, rang: number) => `copie:${cleConv}:${rang}`

/** Le texte d'une copie, pour la page Relecture (console/relecture.ts) : côté site seulement, la console n'a jamais cette clé. */
export const dechiffrerCopie = (contenu: string, cleConv: string, rang: number) => JSON.parse(dechiffrer(contenu, cleTexte(), contexteCopie(cleConv, rang)))

/** Exporté pour la page Relecture (le refus « fuite »). */
export const compterRefusRelecture = (c: Client, motif: string) => compterRefus(c, motif)

async function compterRefus(c: Client, motif: string): Promise<void> {
  await c.query(
    `INSERT INTO relecture_refus (jour, motif, nombre) VALUES ((now() AT TIME ZONE 'Europe/Paris')::date, $1, 1)
     ON CONFLICT (jour, motif) DO UPDATE SET nombre = relecture_refus.nombre + 1`,
    [motif],
  )
}

export type Reception = { statut: 204 | 400 | 401 | 413; ecrite: boolean; motif?: string }

type LigneTour = { tour_id: string; compte_id: string | null; conversation_hache: string | null; etat: string; fin: string | null; sensible: boolean | null; copie: boolean }

/** `POST /api/v1/moteur/copie` : taille, signature, forme, puis la revérification et l'écriture, dans une seule transaction. */
export async function recevoirCopie(corps: string, entete: string | null | undefined, maintenant?: number): Promise<Reception> {
  const lu = lireCopie(corps)
  if (lu.statut === 413) return { statut: 413, ecrite: false }
  if (!signatureValide(corps, entete, process.env.CLAIRIERE_COPIE_SECRET, maintenant)) return { statut: 401, ecrite: false }
  if (lu.statut === 400) return { statut: 400, ecrite: false }
  if (!relectureOuverte()) return { statut: 204, ecrite: false, motif: "fermee" }
  const copie = lu.copie
  return transaction(async (c) => {
    const refus = async (motif: string): Promise<Reception> => {
      await compterRefus(c, motif)
      return { statut: 204, ecrite: false, motif }
    }
    const { rows } = await c.query<LigneTour>("SELECT tour_id, compte_id, conversation_hache, etat, fin, sensible, copie FROM tours WHERE tour_id = $1 FOR UPDATE", [copie.tour_id])
    const t = rows[0]
    if (!t) return refus("tour_inconnu")
    // Un tour sensible est anonymisé à son avis (compte et conversation à NULL) : il tombe ici.
    if (!t.compte_id || !t.conversation_hache) return refus("sans_compte")
    if (t.copie) return refus("deja_copie")
    // L'avis d'abord (contrat, 12.3) : un tour pas encore soldé, ou soldé autrement que par une réponse, ne se copie pas.
    if (t.etat !== "solde" || t.fin !== "normale" || t.sensible) return refus("tour")
    if (!sabotage("copie_sans_case") && !(await etatRelecture(t.compte_id, c)).relecture) return refus("case")
    const cleConv = cleConversation(t.conversation_hache)
    if (!sabotage("copie_apres_detresse")) {
      if (await conversationSensible(c, t.conversation_hache)) return refus("detresse")
      const { rows: ecartee } = await c.query("SELECT 1 FROM conversations_ecartees WHERE cle = $1", [cleConv])
      if (ecartee.length) return refus("ecartee")
    }
    if (lu.filet.length) return refus("filet")

    const { rows: classe } = await c.query<{ classe: string | null }>("SELECT classe FROM profils WHERE compte_id = $1", [t.compte_id])
    const { rows: n } = await c.query<{ rang: number }>("SELECT coalesce(max(rang), 0)::int + 1 AS rang FROM copies WHERE cle_conversation = $1", [cleConv])
    const rang = n[0].rang
    const contenu = JSON.stringify({ question: copie.question, reponse: copie.reponse, etapes: copie.etapes, fiches: copie.fiches, retraits: copie.retraits, rien_trouve: copie.rien_trouve, reformulation: copie.reformulation, cout_usd: copie.cout_usd, latence_s: copie.latence_s })
    await c.query(
      `INSERT INTO copies (id, cle_eleve, cle_conversation, rang, recue_le, theme, classe, version, consigne_classement_sha, caviardage_sha, contenu_chiffre)
       VALUES ($1, $2, $3, $4, (now() AT TIME ZONE 'Europe/Paris')::date, $5, $6, $7, $8, $9, $10)`,
      [randomUUID(), cleEleve(t.compte_id), cleConv, rang, copie.theme, classe[0]?.classe ?? "inconnue", copie.version, copie.consigne_classement_sha, copie.caviardage_sha,
        sabotage("copie_en_clair") ? contenu : chiffrer(contenu, cleTexte(), contexteCopie(cleConv, rang))],
    )
    await c.query("UPDATE tours SET copie = true WHERE tour_id = $1", [t.tour_id])
    return { statut: 204, ecrite: true }
  })
}

/** La table existe (migration 0013 jouée). Mesuré le 12/11 : sans ce test, une requête sur une table absente annulait la transaction du geste. */
async function tableCopies(c: Client): Promise<boolean> {
  const { rows } = await c.query<{ la: boolean }>("SELECT to_regclass('copies') IS NOT NULL AS la")
  return rows[0].la
}

/**
 * Peut-on effacer ? Migration 0013 pas jouée : rien n'a pu être copié, rien à effacer. Sans le secret, les clés ne se calculent pas : tant
 * qu'aucune copie n'existe, ce n'est pas grave (rien n'a pu s'écrire sans lui) ; s'il en existe, on échoue fort : jamais un effacement silencieux.
 */
async function avecSecret(c: Client): Promise<boolean> {
  if (!(await tableCopies(c))) return false
  if (process.env.CLAIRIERE_RELECTURE_SECRET) return true
  const { rows } = await c.query("SELECT 1 FROM copies LIMIT 1")
  if (rows.length) throw new Error("CLAIRIERE_RELECTURE_SECRET absente alors que des copies existent : effacement impossible")
  return false
}

/** L'élève décoche, supprime son compte, ou est effacé pour inactivité : toutes ses copies, dans la transaction du geste. */
export async function effacerCopiesEleve(c: Client, compteId: string): Promise<number> {
  if (!(await avecSecret(c))) return 0
  const { rowCount } = await c.query("DELETE FROM copies WHERE cle_eleve = $1", [cleEleve(compteId)])
  return rowCount ?? 0
}

/**
 * Santé ou détresse dans un tour, ou tour soldé en panne sans avis : les copies de la conversation, et la conversation marquée pour refuser
 * les suivantes (la détresse a déjà sa marque à elle, posée par `retirerSiSensible`).
 */
export async function ecarterConversation(c: Client, conversationHache: string): Promise<number> {
  if (!(await avecSecret(c))) return 0
  const cleConv = cleConversation(conversationHache)
  await c.query("INSERT INTO conversations_ecartees (cle) VALUES ($1) ON CONFLICT DO NOTHING", [cleConv])
  const { rowCount } = await c.query("DELETE FROM copies WHERE cle_conversation = $1", [cleConv])
  return rowCount ?? 0
}

/**
 * Pour les chemins qui soldent un tour (avis, panne) : un effacement impossible (secret absent alors que des copies existent) ne doit jamais
 * casser le solde ni la réservation. Il est journalisé et Matteo est prévenu ; la suppression d'un compte, elle, échoue fort.
 */
export async function ecarterSansCasser(c: Client, conversationHache: string): Promise<void> {
  // Sous un point de sauvegarde : une erreur SQL annule toute la transaction PostgreSQL, et le COMMIT qui suit devient un ROLLBACK sans
  // erreur. Mesuré le 12/11 (base sans 0013) : un avis santé rendait 200 et le tour n'était pas soldé. Le try seul ne suffisait pas.
  await c.query("SAVEPOINT ecarter")
  try {
    await ecarterConversation(c, conversationHache)
    await c.query("RELEASE SAVEPOINT ecarter")
  } catch (e) {
    await c.query("ROLLBACK TO SAVEPOINT ecarter")
    console.error(JSON.stringify({ route: "copies", erreur: (e as Error).message.slice(0, 200) }))
    await alerterMatteo("relecture-effacement", `Copies d'une conversation non effacées : ${(e as Error).message.slice(0, 200)}`).catch(() => {})
  }
}

/** 12 mois après la copie (tâche quotidienne). */
export async function purgerCopies(): Promise<{ effacees: number }> {
  if (!(await tableCopies(base()))) return { effacees: 0 }
  const { rowCount } = await base().query("DELETE FROM copies WHERE recue_le < (now() AT TIME ZONE 'Europe/Paris')::date - interval '12 months'")
  return { effacees: rowCount ?? 0 }
}
