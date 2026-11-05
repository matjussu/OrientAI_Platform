/**
 * Chiffrement applicatif (étude du 03/11, section 7.2) : AES-256-GCM, une clé par compte, elle-même chiffrée par une clé maîtresse. Une fuite de
 * la base ne donne ni les conversations, ni le prénom, ni le jour de naissance : `majeur_le`, en clair, en dit le mois et l'année (`profil.ts`, `auMoisSuivant`).
 *
 * Clé maîtresse : `CLAIRIERE_CLE_MAITRESSE` (32 octets en base64). En service réel, Scaleway Key Manager prendra sa place derrière `envelopper` et
 * `desenvelopper` (non construit, non essayé : aucun compte Scaleway à ce jour). Absente : tout échoue, jamais de repli en clair.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

import type { PoolClient } from "pg"

const VERSION = "v1"

function cleMaitresse(): Buffer {
  const brut = process.env.CLAIRIERE_CLE_MAITRESSE
  if (!brut) throw new Error("CLAIRIERE_CLE_MAITRESSE absente")
  const cle = Buffer.from(brut, "base64")
  if (cle.length !== 32) throw new Error("CLAIRIERE_CLE_MAITRESSE : 32 octets attendus")
  return cle
}

/** `contexte` lie le texte chiffré à son propriétaire : recopié sur la ligne d'un autre compte, il ne se déchiffre pas. */
export function chiffrer(texte: string, cle: Buffer, contexte: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv("aes-256-gcm", cle, iv)
  c.setAAD(Buffer.from(contexte, "utf8"))
  const corps = Buffer.concat([c.update(texte, "utf8"), c.final()])
  return [VERSION, iv.toString("base64url"), c.getAuthTag().toString("base64url"), corps.toString("base64url")].join(".")
}

export function dechiffrer(chiffre: string, cle: Buffer, contexte: string): string {
  const [version, iv, etiquette, corps] = chiffre.split(".")
  if (version !== VERSION || !iv || !etiquette || corps === undefined) throw new Error("texte chiffré illisible")
  const d = createDecipheriv("aes-256-gcm", cle, Buffer.from(iv, "base64url"))
  d.setAAD(Buffer.from(contexte, "utf8"))
  d.setAuthTag(Buffer.from(etiquette, "base64url"))
  return Buffer.concat([d.update(Buffer.from(corps, "base64url")), d.final()]).toString("utf8")
}

const envelopper = (cle: Buffer, compteId: string) => chiffrer(cle.toString("base64"), cleMaitresse(), `cle:${compteId}`)
const desenvelopper = (chiffree: string, compteId: string) => Buffer.from(dechiffrer(chiffree, cleMaitresse(), `cle:${compteId}`), "base64")

/** La clé du compte, créée au premier besoin. Sans condition de course : le premier écrit gagne, l'autre relit. */
export async function cleDuCompte(client: Pick<PoolClient, "query">, compteId: string): Promise<Buffer> {
  await client.query(
    "INSERT INTO cles_comptes (compte_id, cle_chiffree) VALUES ($1, $2) ON CONFLICT (compte_id) DO NOTHING",
    [compteId, envelopper(randomBytes(32), compteId)],
  )
  const { rows } = await client.query<{ cle_chiffree: string }>("SELECT cle_chiffree FROM cles_comptes WHERE compte_id = $1", [compteId])
  return desenvelopper(rows[0].cle_chiffree, compteId)
}
