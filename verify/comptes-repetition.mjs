/**
 * Répétition de restauration à J+8 (fiche de mise en service, section 8), sur le service `postgres-repetition` : jamais sur la base de prod.
 *   DATABASE_URL=<url publique> CLAIRIERE_BASE_CA="$(cat <autorité>)" node verify/comptes-repetition.mjs creer|effacer|chercher
 */
import pg from "pg"

import { optionsConnexion } from "../src/lib/comptes/connexion-base.mjs"

const EMAIL = "temoin-repetition@clairiere.eu"
const geste = process.argv[2]
const c = new pg.Client(optionsConnexion(process.env.DATABASE_URL, process.env.CLAIRIERE_BASE_CA))
await c.connect()
if (geste === "creer") await c.query("INSERT INTO comptes (id, email) VALUES ('temoin-repetition', $1) ON CONFLICT DO NOTHING", [EMAIL])
else if (geste === "effacer") await c.query("DELETE FROM comptes WHERE email = $1", [EMAIL])
else if (geste !== "chercher") throw new Error("creer, effacer ou chercher")
const { rows } = await c.query("SELECT count(*)::int n FROM comptes WHERE email = $1", [EMAIL])
console.log(`compte témoin : ${rows[0].n ? "présent" : "absent"}`)
await c.end()
