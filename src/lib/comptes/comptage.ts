/**
 * Le comptage (ordre 2026-11-12-1325, lot 1 ; contrat v2, docs/comptes/CONTRACT.md sections 12.2 et 12.5). Écrit par le site à la réception
 * d'un avis v2 lisible, une fois par tour, et pour chaque signalement neuf. Aucune ligne ne mène à quelqu'un (migration 0012).
 *
 * `CLAIRIERE_COMPTAGE=on` ouvre l'écriture. Absente ou autre valeur : rien n'est écrit, l'avis v2 est soldé comme un v1. À poser après la
 * migration 0012 jouée en prod et la politique qui le dit (conception, section 6).
 */
import { randomUUID } from "node:crypto"

import type { PoolClient } from "pg"

import type { Comptage } from "./avis"
import type { Avis, LigneTour } from "./compteur"
import { sabotage } from "./sabotage"

export const comptageActif = () => process.env.CLAIRIERE_COMPTAGE === "on" || sabotage("comptage_sans_variable")

type Client = Pick<PoolClient, "query">

/** La classe scolaire du profil, lue au moment de l'avis et jamais gardée avec un lien. Visiteur : « sans_compte ». */
async function classeDe(c: Client, compteId: string | null): Promise<string> {
  if (!compteId) return "sans_compte"
  const { rows } = await c.query<{ classe: string | null }>("SELECT classe FROM profils WHERE compte_id = $1", [compteId])
  return rows[0]?.classe ?? "inconnue"
}

/**
 * Une ligne pour ce tour. Appelée par `solderAvis` au premier solde, dans sa transaction : un avis rejoué ne la réécrit pas. Sous un point de
 * sauvegarde : si elle échoue (table absente, variable posée avant la migration), elle s'annule seule et le solde passe. Le comptage ne
 * touche jamais à la facturation (contrat, 12.2). Rend vrai si la ligne est écrite.
 */
export async function ecrireComptage(c: Client, t: Pick<LigneTour, "compte_id">, a: Avis & { version?: string | null }, k: Comptage): Promise<boolean> {
  await c.query("SAVEPOINT comptage")
  try {
    await insererComptage(c, t, a, k)
    await c.query("RELEASE SAVEPOINT comptage")
    return true
  } catch (e) {
    await c.query("ROLLBACK TO SAVEPOINT comptage")
    console.error(JSON.stringify({ route: "comptage", erreur: (e as Error).message }))
    return false
  }
}

async function insererComptage(c: Client, t: Pick<LigneTour, "compte_id">, a: Avis & { version?: string | null }, k: Comptage): Promise<void> {
  await c.query(
    `INSERT INTO comptages (id, jour, version, classe, theme, sante_ecartee, outils, fiches_lues, rien_trouve, reformulation, fin, court_circuit, sensible)
     VALUES ($12, (now() AT TIME ZONE 'Europe/Paris')::date, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    // Une clé aléatoire, sans ordre (migration 0012) : jamais un compteur qui suivrait l'ordre des soldes.
    [a.version ?? null, await classeDe(c, t.compte_id), k.theme, k.sante_ecartee, k.outils, k.fiches_lues, k.rien_trouve, k.reformulation, a.fin, a.court_circuit, a.sensible, randomUUID()],
  )
}

/**
 * Un signalement neuf (201 du moteur ; un 200 dit « déjà reçu », vecteur `signalements`) compte une fois, par semaine (lundi, Paris),
 * thème rendu par le moteur et classe. Jamais relié à une ligne de comptage ni à un compte.
 */
export async function compterSignalement(c: Client, statutMoteur: number, theme: string | null, compteId: string | null): Promise<boolean> {
  if (!theme || (statutMoteur !== 201 && !(statutMoteur === 200 && sabotage("signalement_double")))) return false
  await c.query(
    `INSERT INTO comptages_signalements (semaine, theme, classe, nombre)
     VALUES (date_trunc('week', (now() AT TIME ZONE 'Europe/Paris'))::date, $1, $2, 1)
     ON CONFLICT (semaine, theme, classe) DO UPDATE SET nombre = comptages_signalements.nombre + 1`,
    [theme, await classeDe(c, compteId)],
  )
  return true
}
