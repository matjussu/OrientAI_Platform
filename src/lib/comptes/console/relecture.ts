/**
 * La page Relecture de la console (ordre 2026-11-12-1325 ; conception, section 5). Ce que la console lit et écrit des conversations GARDÉES
 * (table `copies`, migration 0013) : caviardées par le moteur, gardées avec l'accord de l'élève, rangées sous des clés opaques. Elle ne lit
 * jamais les conversations des comptes (`conversations`), ni rien qui mène à un compte : ni `cle_eleve`, ni tour, ni adresse.
 *
 * Le texte est déchiffré ici, côté site, avec CLAIRIERE_CLE_RELECTURE ; la console ne reçoit que le texte, jamais une clé. Lire une
 * conversation, la noter, changer un statut ou la retirer pour fuite s'écrit dans `journal_console`, sans compte.
 */
import type { PoolClient } from "pg"

import { base } from "../base"
import { compterRefusRelecture, dechiffrerCopie } from "../copies"
import { sabotage } from "../sabotage"

type Client = Pick<PoolClient, "query">
const PAR_PAGE = 50
export const STATUTS = ["bien", "a_corriger", "fausse_information"] as const
export type Statut = (typeof STATUTS)[number]

/** Une clé opaque telle que le site la pose (HMAC en base64url) : rien d'autre ne passe dans une requête. */
export const estCle = (v: string) => /^[A-Za-z0-9_-]{20,64}$/.test(v)

/** La liste : une ligne par conversation gardée, sans texte. Filtrable par thème (au moins un tour), classe et version. */
export async function listerGardees(o: { theme?: string | null; classe?: string | null; version?: string | null; page?: number }) {
  const page = Math.max(o.page ?? 1, 1)
  const filtres = [o.theme || null, o.classe || null, o.version || null]
  const ou = `($1::text IS NULL OR EXISTS (SELECT 1 FROM copies x WHERE x.cle_conversation = c.cle_conversation AND x.theme = $1))
    AND ($2::text IS NULL OR c.classe = $2) AND ($3::text IS NULL OR c.version = $3)`
  const [liste, total] = await Promise.all([
    base().query(
      `SELECT c.cle_conversation AS cle, array_agg(DISTINCT c.theme ORDER BY c.theme) AS themes, max(c.classe) AS classe, max(c.version) AS version,
         count(*)::int AS tours, max(c.recue_le)::text AS derniere,
         count(*) FILTER (WHERE c.statut = 'a_corriger')::int AS a_corriger, count(*) FILTER (WHERE c.statut = 'fausse_information')::int AS fausses,
         count(*) FILTER (WHERE c.statut IS NULL)::int AS a_lire
       FROM copies c WHERE ${ou} GROUP BY c.cle_conversation ORDER BY max(c.recue_le) DESC, c.cle_conversation LIMIT ${PAR_PAGE} OFFSET $4`,
      [...filtres, (page - 1) * PAR_PAGE],
    ),
    base().query<{ n: number }>(`SELECT count(DISTINCT c.cle_conversation)::int AS n FROM copies c WHERE ${ou}`, filtres),
  ])
  return { conversations: liste.rows, total: total.rows[0].n, page, par_page: PAR_PAGE }
}

/** Une conversation, tour par tour, le texte déchiffré ici. Null : inconnue. */
export async function lireGardee(c: Client, cle: string) {
  const { rows } = await c.query<{ rang: number; recue_le: string; theme: string; classe: string; version: string | null; consigne_classement_sha: string; caviardage_sha: string; note: string | null; statut: Statut | null; contenu_chiffre: string }>(
    `SELECT rang, recue_le::text, theme, classe, version, consigne_classement_sha, caviardage_sha, note, statut, contenu_chiffre FROM copies WHERE cle_conversation = $1 ORDER BY rang`,
    [cle],
  )
  if (!rows.length) return null
  return {
    cle,
    tours: rows.map(({ contenu_chiffre, ...r }) => ({ ...r, ...dechiffrerCopie(contenu_chiffre, cle, r.rang) })),
  }
}

/** Note et statut d'un tour. Rend vrai si le tour existe. */
export async function annoterTour(c: Client, cle: string, rang: number, a: { note?: string | null; statut?: Statut | null }): Promise<boolean> {
  const sets: string[] = []
  const vals: unknown[] = [cle, rang]
  if (a.note !== undefined) sets.push(`note = $${vals.push(a.note)}`)
  if (a.statut !== undefined) sets.push(`statut = $${vals.push(a.statut)}`)
  if (!sets.length) return false
  const { rowCount } = await c.query(`UPDATE copies SET ${sets.join(", ")} WHERE cle_conversation = $1 AND rang = $2`, vals)
  return (rowCount ?? 0) > 0
}

/**
 * « Fuite » : un identifiant est passé malgré le caviardage. Toute la conversation gardée part, elle est marquée pour refuser ses copies
 * suivantes, et la fuite est comptée (qualité du caviardage). Rend le nombre de tours effacés (0 : conversation inconnue).
 */
export async function retirerPourFuite(c: Client, cle: string): Promise<number> {
  const { rowCount } = await c.query(
    sabotage("relecture_fuite_partielle") ? "DELETE FROM copies WHERE cle_conversation = $1 AND rang = 1" : "DELETE FROM copies WHERE cle_conversation = $1",
    [cle],
  )
  if (!rowCount) return 0
  await c.query("INSERT INTO conversations_ecartees (cle) VALUES ($1) ON CONFLICT DO NOTHING", [cle])
  await compterRefusRelecture(c, "fuite")
  return rowCount
}
