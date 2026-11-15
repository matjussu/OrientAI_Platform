// Migration et lecture de la base de prod (clairiere-base, service Postgres), sans jamais afficher l'URL ni le mot de passe.
// Copie du 14/11 (ordre 2026-11-14-1855, migration 0014 de la mémoire) de _orientai-ref/retouches-ecrans-2026-11-10/break-ui/mineur-historique/prod/base-prod.mjs :
// dossier lié à Railway déplacé ici (l'ancien, dans un scratchpad, a disparu), action `releve` ajoutée. Le reste à l'identique.
// Usage : node base-prod.mjs <dossier du dépôt> migrer|lister|contrainte|releve
//   releve : LECTURE SEULE (transaction READ ONLY) : dernière migration, tables de 0014 présentes ou non, colonnes de profils et tours
//     (noms seuls), nombres de lignes de profils (dont avec une classe) et de tours. Aucune valeur de ligne.
//   migrer : node scripts/comptes/migrer.mjs du dépôt donné (n'affiche que « jouée : <nom> » et le compte) ;
//   lister : les noms de _migrations, et rien d'autre ;
//   contrainte : LECTURE SEULE (transaction READ ONLY) : nom et définition des CHECK de liens_parent, nombre de lignes par état.
//     Aucune adresse, aucun identifiant (ajouté le 12/11 pour 0011, ordre 2026-11-11-2130).
// Répétition à sec : BASE_REPETITION=<url d'une base locale> remplace la base de prod (railway n'est pas appelé).
// Repris le 12/11 à l'identique de la version du 09/11 (session d49b5049, ménage du scratchpad), plus `contrainte` et la répétition.
// L'URL se compose comme en section 2 de PROCEDURE-mise-en-service.md (PGUSER, PGPASSWORD, PGDATABASE, proxy TCP), autorité :
// ~/.config/clairiere/base-ca.crt. Les variables sont lues par `railway variables --json` depuis le dossier lié au projet.
import { execFileSync, spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const [depot, action] = process.argv.slice(2)
if (!depot || !["migrer", "lister", "contrainte", "releve"].includes(action)) { console.error("usage : base-prod.mjs <dépôt> migrer|lister|contrainte|releve"); process.exit(2) }
const LIE = new URL("./railway-base", import.meta.url).pathname
const repetition = process.env.BASE_REPETITION
const v = repetition ? { PGPASSWORD: "\u0000" } : JSON.parse(execFileSync("railway", ["variables", "--service", "Postgres", "--json"], { cwd: LIE, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))
if (!repetition) for (const k of ["PGUSER", "PGPASSWORD", "PGDATABASE", "RAILWAY_TCP_PROXY_DOMAIN", "RAILWAY_TCP_PROXY_PORT"]) if (!v[k]) { console.error(`variable absente : ${k}`); process.exit(2) }
const url = repetition ?? `postgres://${encodeURIComponent(v.PGUSER)}:${encodeURIComponent(v.PGPASSWORD)}@${v.RAILWAY_TCP_PROXY_DOMAIN}:${v.RAILWAY_TCP_PROXY_PORT}/${v.PGDATABASE}`
const env = { ...process.env, DATABASE_URL: url, ...(repetition ? {} : { CLAIRIERE_BASE_CA: readFileSync(join(homedir(), ".config/clairiere/base-ca.crt"), "utf8") }) }
console.error(repetition ? "base : RÉPÉTITION LOCALE" : "base : PRODUCTION")
const masquer = (s) => s.split(url).join("<url>").split(v.PGPASSWORD).join("<secret>")
if (action === "migrer") {
  const r = spawnSync("node", ["scripts/comptes/migrer.mjs"], { cwd: depot, env, encoding: "utf8" })
  process.stdout.write(masquer(r.stdout ?? ""))
  process.stderr.write(masquer(r.stderr ?? ""))
  process.exit(r.status ?? 1)
} else if (action === "releve" || action === "contrainte") {
  const q = action === "releve" ? `SELECT 'derniere migration : ' || (SELECT max(nom) FROM _migrations) AS l
    UNION ALL SELECT 'migrations jouees : ' || (SELECT count(*) FROM _migrations)
    UNION ALL SELECT 'table ' || t || ' : ' || coalesce(to_regclass(t)::text, 'absente') FROM unnest(ARRAY['memoires', 'listes', 'reprises', 'conversations_sante']) AS t
    UNION ALL SELECT 'colonnes ' || table_name || ' : ' || string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN ('profils', 'tours') GROUP BY table_name
    UNION ALL SELECT 'profils : ' || count(*) || ' dont avec classe : ' || count(classe) FROM profils
    UNION ALL SELECT 'tours : ' || count(*) FROM tours
    UNION ALL SELECT 'apres 0014 : ' || (SELECT count(*) FILTER (WHERE memoire) || ' profils memoire allumee, ' || count(classe_le) || ' avec classe_le, ' || count(*) FILTER (WHERE classe_le = coalesce(onboarding_fini_le, cree_le)) || ' classe_le = fin d inscription ou creation, ' || count(oubli_le) || ' avec oubli_le' FROM profils) || ' ; tours memoire ou avis_sur vrais : ' || (SELECT count(*) FROM tours WHERE memoire OR avis_sur) WHERE to_regclass('memoires') IS NOT NULL` : `SELECT conname || ' : ' || pg_get_constraintdef(oid) AS l FROM pg_constraint WHERE conrelid = 'liens_parent'::regclass AND contype = 'c' UNION ALL SELECT 'lignes ' || etat || ' : ' || count(*) FROM liens_parent GROUP BY etat`
  const r = spawnSync("node", ["--input-type=module", "-e", `import pg from "pg"; import { optionsConnexion } from "./src/lib/comptes/connexion-base.mjs"; const c = new pg.Client(optionsConnexion(process.env.DATABASE_URL, process.env.CLAIRIERE_BASE_CA)); await c.connect(); await c.query("BEGIN READ ONLY"); const { rows } = await c.query(${JSON.stringify(q)}); await c.query("ROLLBACK"); console.log(rows.map((r) => r.l).join("\\n")); await c.end()`], { cwd: depot, env, encoding: "utf8" })
  process.stdout.write(masquer(r.stdout ?? ""))
  process.stderr.write(masquer(r.stderr ?? "").slice(0, 400))
  process.exit(r.status ?? 1)
} else {
  const r = spawnSync("node", ["--input-type=module", "-e", `import pg from "pg"; import { optionsConnexion } from "./src/lib/comptes/connexion-base.mjs"; const c = new pg.Client(optionsConnexion(process.env.DATABASE_URL, process.env.CLAIRIERE_BASE_CA)); await c.connect(); const { rows } = await c.query("SELECT nom FROM _migrations ORDER BY nom"); console.log(rows.map((r) => r.nom).join("\\n")); await c.end()`], { cwd: depot, env, encoding: "utf8" })
  process.stdout.write(masquer(r.stdout ?? ""))
  process.stderr.write(masquer(r.stderr ?? "").slice(0, 400))
  process.exit(r.status ?? 1)
}
