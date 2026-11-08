/**
 * Codes premium (fiche d'offre : le droit peut venir d'un code). Le code n'est jamais stocké en clair. L'utilisation se prend par une écriture conditionnelle.
 *
 * Depuis la console (décision 14668 de Matteo, point 2) : le code est aussi gardé chiffré, pour pouvoir le revoir. Clé à lui, `CLAIRIERE_CLE_CODES` (32 octets en
 * base64), jamais la clé maîtresse qui ouvre les conversations : une fuite de la clé des codes ne donne que des codes. Absente : aucun code ne se crée, jamais de
 * repli sur le hachage seul. Les codes créés avant restent hachés seulement, et ne se revoient pas.
 */
import { randomBytes } from "node:crypto"

import type { PoolClient } from "pg"

import { base } from "./base"
import { chiffrer, dechiffrer } from "./chiffre"
import { hacher } from "./compteur"
import { droitOuvert, ouvrirDroit, type Droit } from "./droits"

type Lecteur = Pick<PoolClient, "query">

export const normaliserCode = (code: string) => code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")
/** L'identifiant d'un code en base, et dans le journal de la console. */
export const hacherCode = (code: string) => hacher(normaliserCode(code))

export function tirerCode(): string {
  const brut = randomBytes(10).toString("base64url").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12).padEnd(12, "X")
  return `${brut.slice(0, 4)}-${brut.slice(4, 8)}-${brut.slice(8, 12)}`
}

function cleCodes(): Buffer {
  const brut = process.env.CLAIRIERE_CLE_CODES
  if (!brut) throw new Error("CLAIRIERE_CLE_CODES absente")
  const cle = Buffer.from(brut, "base64")
  if (cle.length !== 32) throw new Error("CLAIRIERE_CLE_CODES : 32 octets attendus")
  return cle
}

/** Le contexte lie le texte chiffré à son hachage : recopié sur la ligne d'un autre code, il ne se déchiffre pas. */
const contexteCode = (codeHache: string) => `code:${codeHache}`

/** Le code relu en clair, ou null pour un code d'avant la console (haché seulement). */
export function revoirCode(l: { code_hache: string; code_chiffre: string | null }): string | null {
  return l.code_chiffre ? dechiffrer(l.code_chiffre, cleCodes(), contexteCode(l.code_hache)) : null
}

export async function creerCode(
  o: { offre: "mois" | "pack"; finLe?: Date; utilisations?: number; expireLe?: Date; note?: string },
  lecteur: Lecteur = base(),
): Promise<string> {
  const code = tirerCode()
  const codeHache = hacherCode(code)
  const chiffre = chiffrer(code, cleCodes(), contexteCode(codeHache))
  await lecteur.query(
    "INSERT INTO codes_premium (code_hache, offre, fin_le, utilisations_max, expire_le, note, code_chiffre) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [codeHache, o.offre, o.finLe ?? null, o.utilisations ?? 1, o.expireLe ?? null, o.note ?? null, chiffre],
  )
  return code
}

/** Plus aucune nouvelle utilisation. Rend faux si le code n'existe pas ou l'était déjà. */
export async function desactiverCode(codeHache: string, lecteur: Lecteur = base()): Promise<boolean> {
  const { rowCount } = await lecteur.query("UPDATE codes_premium SET desactive_le = now() WHERE code_hache = $1 AND desactive_le IS NULL", [codeHache])
  return (rowCount ?? 0) > 0
}

export type ResultatCode = { ok: true; droit: Droit } | { ok: false; raison: "invalide" | "deja_premium" }

export async function utiliserCode(compteId: string, saisi: string): Promise<ResultatCode> {
  if (await droitOuvert(compteId)) return { ok: false, raison: "deja_premium" }
  const h = hacherCode(saisi)
  const { rows } = await base().query<{ offre: "mois" | "pack"; fin_le: Date | null }>(
    `UPDATE codes_premium SET utilisations = utilisations + 1
     WHERE code_hache = $1 AND utilisations < utilisations_max AND (expire_le IS NULL OR expire_le > now()) AND desactive_le IS NULL
     RETURNING offre, fin_le`,
    [h],
  )
  if (!rows[0]) return { ok: false, raison: "invalide" }
  return { ok: true, droit: await ouvrirDroit({ compteId, source: "code", offre: rows[0].offre, payeur: "eleve", cleIdempotence: `code:${h}:${compteId}`, ...(rows[0].fin_le ? { finLe: rows[0].fin_le } : {}) }) }
}
