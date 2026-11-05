/** Codes premium (fiche d'offre : le droit peut venir d'un code). Le code n'est jamais stocké en clair. L'utilisation se prend par une écriture conditionnelle. */
import { randomBytes } from "node:crypto"

import { base } from "./base"
import { hacher } from "./compteur"
import { droitOuvert, ouvrirDroit, type Droit } from "./droits"

export const normaliserCode = (code: string) => code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")

export function tirerCode(): string {
  const brut = randomBytes(10).toString("base64url").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12).padEnd(12, "X")
  return `${brut.slice(0, 4)}-${brut.slice(4, 8)}-${brut.slice(8, 12)}`
}

export async function creerCode(o: { offre: "mois" | "pack"; finLe?: Date; utilisations?: number; expireLe?: Date; note?: string }): Promise<string> {
  const code = tirerCode()
  await base().query("INSERT INTO codes_premium (code_hache, offre, fin_le, utilisations_max, expire_le, note) VALUES ($1, $2, $3, $4, $5, $6)", [hacher(normaliserCode(code)), o.offre, o.finLe ?? null, o.utilisations ?? 1, o.expireLe ?? null, o.note ?? null])
  return code
}

export type ResultatCode = { ok: true; droit: Droit } | { ok: false; raison: "invalide" | "deja_premium" }

export async function utiliserCode(compteId: string, saisi: string): Promise<ResultatCode> {
  if (await droitOuvert(compteId)) return { ok: false, raison: "deja_premium" }
  const h = hacher(normaliserCode(saisi))
  const { rows } = await base().query<{ offre: "mois" | "pack"; fin_le: Date | null }>(
    `UPDATE codes_premium SET utilisations = utilisations + 1
     WHERE code_hache = $1 AND utilisations < utilisations_max AND (expire_le IS NULL OR expire_le > now())
     RETURNING offre, fin_le`,
    [h],
  )
  if (!rows[0]) return { ok: false, raison: "invalide" }
  return { ok: true, droit: await ouvrirDroit({ compteId, source: "code", offre: rows[0].offre, payeur: "eleve", cleIdempotence: `code:${h}:${compteId}`, ...(rows[0].fin_le ? { finLe: rows[0].fin_le } : {}) }) }
}
