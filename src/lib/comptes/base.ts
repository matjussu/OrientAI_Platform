/**
 * Connexion à PostgreSQL (docs/comptes/CONTRACT.md, section 9 ; Scaleway Paris une fois en service). Le site est le seul à parler à la base :
 * le moteur n'y touche jamais. Peu de connexions par instance : en serverless, chaque fonction en garde quelques-unes (supposé suffisant,
 * `max_connections` de l'offre non relevé, étude du 03/11, section 12).
 */
import pg, { Pool, type PoolClient } from "pg"

// Une colonne `date` reste du texte. Le pilote en fait un minuit LOCAL : à l'heure de Paris, le jour relu en UTC glisse à la veille, et le coût d'un tour n'était
// plus rendu (test L3 du 05/11, sur cette machine ; Vercel, en UTC, l'aurait caché).
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v)

let pool: Pool | null = null

export function base(): Pool {
  if (pool) return pool
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL absente")
  const ca = process.env.CLAIRIERE_BASE_CA
  pool = new Pool({
    connectionString: url,
    max: Number(process.env.CLAIRIERE_BASE_CONNEXIONS ?? 5),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    // Base joignable depuis Internet (décision de Matteo) : TLS vérifié, jamais désactivé hors du local.
    ...(ca ? { ssl: { rejectUnauthorized: true, ca: ca.replace(/\\n/g, "\n") } } : {}),
  })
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
