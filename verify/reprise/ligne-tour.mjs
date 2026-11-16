// Ligne `tours` d'UN tour de la base de prod, en LECTURE SEULE (transaction READ ONLY), colonnes du décompte seulement : ni sujet, ni compte,
// ni hachage. L'URL et le mot de passe ne s'affichent jamais. Accès : comme base-prod.mjs (dossier lié de wt-memoire, autorité locale).
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const require = createRequire("/home/matteo_linux/projets/OrientAI_Platform-wt-reprise/package.json")
const pg = require("pg")
const { optionsConnexion } = await import("/home/matteo_linux/projets/OrientAI_Platform-wt-reprise/src/lib/comptes/connexion-base.mjs")
const tourId = process.argv[2]
if (!/^[A-Za-z0-9_-]{8,64}$/.test(tourId ?? "")) throw new Error("usage : ligne-tour.mjs <tour_id>")
const LIE = "/home/matteo_linux/projets/OrientAI_Platform-wt-memoire/docs/memoire/reference/prod/railway-base"
const v = JSON.parse(execFileSync("railway", ["variables", "--service", "Postgres", "--json"], { cwd: LIE, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))
const url = `postgres://${encodeURIComponent(v.PGUSER)}:${encodeURIComponent(v.PGPASSWORD)}@${v.RAILWAY_TCP_PROXY_DOMAIN}:${v.RAILWAY_TCP_PROXY_PORT}/${v.PGDATABASE}`
const c = new pg.Client(optionsConnexion(url, readFileSync(join(homedir(), ".config/clairiere/base-ca.crt"), "utf8")))
await c.connect()
try {
  await c.query("BEGIN READ ONLY")
  const { rows } = await c.query(
    "SELECT etat, fin, classe, commercial, cout, cout_usd, texte_envoye, texte_livre_le IS NOT NULL AS texte_livre, rendue_introuvable_le IS NOT NULL AS rendue, cree_le, solde_le FROM tours WHERE tour_id = $1",
    [tourId],
  )
  await c.query("ROLLBACK")
  console.log(JSON.stringify(rows[0] ?? null))
} finally {
  await c.end()
}
