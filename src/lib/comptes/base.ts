/**
 * Connexion à PostgreSQL (docs/comptes/CONTRACT.md, section 9 ; sur Railway une fois en service, décision 14359). Le site est le seul à parler à la base :
 * le moteur n'y touche jamais. Peu de connexions par instance : 5 sur `max_connections` à 100 (image du modèle Railway, mesuré le 05/11), le nombre d'instances
 * en charge reste à relever (`outil.mjs jour`, champ `base`). Fermeture à 5 s et `attachDatabasePool` : recommandation de Vercel pour une instance suspendue (doc lue le 05/11).
 */
import { attachDatabasePool } from "@vercel/functions"
import pg, { Pool, type PoolClient } from "pg"

import { ecouterPannes, optionsConnexion } from "./connexion-base.mjs"

// Une colonne `date` reste du texte. Le pilote en fait un minuit LOCAL : à l'heure de Paris, le jour relu en UTC glisse à la veille, et le coût d'un tour n'était
// plus rendu (test L3 du 05/11, sur cette machine ; Vercel, en UTC, l'aurait caché).
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v)

let pool: Pool | null = null

export function base(): Pool {
  if (pool) return pool
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL absente")
  pool = new Pool({
    ...optionsConnexion(url, process.env.CLAIRIERE_BASE_CA),
    max: Number(process.env.CLAIRIERE_BASE_CONNEXIONS ?? 5),
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 5_000,
  })
  ecouterPannes(pool)
  attachDatabasePool(pool)
  return pool
}

/** Pour les tests : referme la connexion, la prochaine lecture de `DATABASE_URL` repart de zéro. */
export async function fermerBase(): Promise<void> {
  const p = pool
  pool = null
  await p?.end()
}

export async function transaction<T>(travail: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await base().connect()
  try {
    await client.query("BEGIN")
    const r = await travail(client)
    await client.query("COMMIT")
    return r
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {})
    throw e
  } finally {
    client.release()
  }
}
