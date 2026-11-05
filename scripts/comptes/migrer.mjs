#!/usr/bin/env node
/**
 * Applique les migrations de `db/migrations`, dans l'ordre, une seule fois chacune. `pnpm db:migrer`.
 * Refuse de lancer sans `DATABASE_URL`. Chaque fichier passe dans une transaction : un échec ne laisse rien à moitié.
 */
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import pg from "pg"

import { optionsConnexion } from "../../src/lib/comptes/connexion-base.mjs"

const url = process.env.DATABASE_URL
if (!url) {
  console.error("DATABASE_URL absente")
  process.exit(1)
}
const dossier = join(process.cwd(), "db/migrations")
let options
try {
  options = optionsConnexion(url, process.env.CLAIRIERE_BASE_CA)
} catch (e) {
  console.error(e.message)
  process.exit(1)
}
const client = new pg.Client(options)
await client.connect()
await client.query("CREATE TABLE IF NOT EXISTS _migrations (nom text PRIMARY KEY, empreinte text NOT NULL, jouee_le timestamptz NOT NULL DEFAULT now())")
const jouees = new Map((await client.query("SELECT nom, empreinte FROM _migrations")).rows.map((r) => [r.nom, r.empreinte]))
let n = 0
for (const nom of readdirSync(dossier).filter((f) => f.endsWith(".sql")).sort()) {
  const sql = readFileSync(join(dossier, nom), "utf8")
  const empreinte = createHash("sha256").update(sql).digest("hex")
  if (jouees.has(nom)) {
    if (jouees.get(nom) !== empreinte) {
      console.error(`${nom} a changé depuis qu'elle a été jouée : ajouter une nouvelle migration, ne pas la modifier.`)
      process.exit(1)
    }
    continue
  }
  await client.query("BEGIN")
  try {
    await client.query(sql)
    await client.query("INSERT INTO _migrations (nom, empreinte) VALUES ($1, $2)", [nom, empreinte])
    await client.query("COMMIT")
    n++
    console.log(`jouée : ${nom}`)
  } catch (e) {
    await client.query("ROLLBACK")
    console.error(`${nom} : ${e.message}`)
    process.exit(1)
  }
}
console.log(`${n} migration(s) jouée(s)`)
await client.end()
