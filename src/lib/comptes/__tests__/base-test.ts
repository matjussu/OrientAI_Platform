/**
 * Une base jetable par fichier de tests, sur le vrai PostgreSQL (conteneur `clairiere-dev` en local, service en CI). Base injoignable : le test échoue,
 * il ne s'ignore pas. Un test ignoré sur ce qui protège l'âge ou l'effacement serait un faux vert.
 */
import { execFileSync } from "node:child_process"
import { randomBytes } from "node:crypto"

import pg from "pg"
import { vi } from "vitest"

// Ces tests jouent de vraies transactions : sous la suite complète, sur cette machine, une inscription dépasse parfois les 5 s par défaut (mesuré le 05/11).
vi.setConfig({ testTimeout: 30_000, hookTimeout: 60_000 })

import { fermerBase } from "../base"
import { oublierAuth } from "../auth"

const ADMIN = process.env.CLAIRIERE_TEST_BASE ?? "postgres://clairiere:clairiere@localhost:5433/clairiere_serveur"

export const CLE_MAITRESSE_TEST = Buffer.alloc(32, 7).toString("base64")

/** Défait la migration 0016 (campagne du Pack Mon Master, ordre 2026-12-02-0910), pour jouer le code contre une base qui ne l'a pas encore. */
export const DEFAIRE_0016 = `DELETE FROM campagnes WHERE pack = 'pack_monmaster';
  DELETE FROM _migrations WHERE nom = '0016_campagne_monmaster.sql'`

/** Défait la migration 0015 (reprise d'une réponse), pour jouer le code contre une base qui ne l'a pas encore. */
export const DEFAIRE_0015 = `ALTER TABLE tours DROP COLUMN texte_envoye, DROP COLUMN texte_livre_le, DROP COLUMN rendue_introuvable_le;
  DELETE FROM _migrations WHERE nom = '0015_reprise.sql'`

/** Défait la migration 0014 (mémoire) sur une base de test, pour jouer le code contre la base de la prod d'avant elle. */
export const DEFAIRE_0014 = `DROP TABLE memoires, listes, reprises, conversations_sante;
  ALTER TABLE profils DROP COLUMN memoire, DROP COLUMN classe_le, DROP COLUMN oubli_le;
  ALTER TABLE tours DROP COLUMN memoire, DROP COLUMN avis_sur;
  DELETE FROM _migrations WHERE nom = '0014_memoire.sql'`

export function monterEnv(url: string) {
  process.env.DATABASE_URL = url
  process.env.BETTER_AUTH_SECRET = "secret-de-test-better-auth-au-moins-32-octets"
  process.env.BETTER_AUTH_URL = "http://front.test"
  process.env.CLAIRIERE_CLE_MAITRESSE = CLE_MAITRESSE_TEST
  // Clé des codes premium (décision 14668) : distincte de la clé maîtresse, aussi en test, pour qu'un code ne se déchiffre jamais avec la clé des conversations.
  process.env.CLAIRIERE_CLE_CODES = Buffer.alloc(32, 9).toString("base64")
  process.env.CLAIRIERE_COURRIEL = "affiche"
  process.env.CLAIRIERE_DEV_COURRIELS = "1"
  process.env.CLAIRIERE_BILLET_SECRET = "secret-de-test-billet"
  process.env.CLAIRIERE_SUJET_SECRET = "secret-de-test-sujet"
  process.env.CLAIRIERE_AVIS_SECRET = "secret-de-test-avis"
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
  delete process.env.VERCEL_ENV
}

export async function creerBaseDeTest(): Promise<{ url: string; supprimer: () => Promise<void> }> {
  const nom = `clairiere_test_${randomBytes(6).toString("hex")}`
  const admin = new pg.Client({ connectionString: ADMIN })
  await admin.connect()
  await admin.query(`CREATE DATABASE ${nom}`)
  await admin.end()
  const u = new URL(ADMIN)
  u.pathname = `/${nom}`
  const url = u.toString()
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" })
  monterEnv(url)
  oublierAuth()
  return {
    url,
    supprimer: async () => {
      oublierAuth()
      await fermerBase()
      const a = new pg.Client({ connectionString: ADMIN })
      await a.connect()
      await a.query(`DROP DATABASE IF EXISTS ${nom} WITH (FORCE)`)
      await a.end()
    },
  }
}
