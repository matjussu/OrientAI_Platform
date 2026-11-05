/**
 * Connexion à la base, sur la vraie image du modèle PostgreSQL de Railway, en local. Aucun compte Railway, rien de payant.
 * Ne prouve rien sur le proxy public de Railway ni sur Vercel : ces deux trajets restent à voir en réel (`outil.mjs jour`, champ `base`).
 * Le nom `127.0.0.1.nip.io` joue le nom public : un nom de machine absent du certificat, résolu par un DNS public vers cette machine.
 *   node verify/comptes-tls-railway.verif.mjs   (racine du projet, Docker lancé ; IMAGE=<tag complet> pour une autre version)
 */
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { ecouterPannes, optionsConnexion } from "../src/lib/comptes/connexion-base.mjs"

const require = createRequire(`${process.cwd()}/`)
const pg = require("pg")
const IMAGE = process.env.IMAGE ?? "ghcr.io/railwayapp-templates/postgres-ssl:18"
const NOM = "verif-tls-railway"
const PORT = 55434
const LOCALE = `postgresql://postgres:verif@127.0.0.1:${PORT}/railway`
const PUBLIQUE = `postgresql://postgres:verif@127.0.0.1.nip.io:${PORT}/railway`

// Mode enfant : un pool, la base coupe sa connexion au repos, et on regarde si le processus survit.
if (process.argv[2] === "coupure") {
  const pool = new pg.Pool({ connectionString: LOCALE, max: 2 })
  if (process.argv[3] === "avec") ecouterPannes(pool)
  const { rows } = await pool.query("select pg_backend_pid() p")
  const admin = new pg.Client({ connectionString: LOCALE })
  await admin.connect()
  await admin.query("select pg_terminate_backend($1)", [rows[0].p])
  await admin.end()
  await new Promise((r) => setTimeout(r, 400))
  const v = await pool.query("select 1 as un")
  console.log(`vivant ${v.rows[0].un}`)
  await pool.end()
  process.exit(0)
}

let echecs = 0
const check = (nom, ok, detail = "") => {
  if (!ok) echecs++
  console.log(`${ok ? "OK    " : "ECHEC "} ${nom}${detail ? ` : ${detail}` : ""}`)
}
const docker = (...a) => execFileSync("docker", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim()
const arreter = () => spawnSync("docker", ["rm", "-f", NOM], { stdio: "ignore" })

/** Ce que voit la connexion : chiffrée ou non, ou le refus. */
async function essayer(options) {
  const c = new pg.Client({ ...options, connectionTimeoutMillis: 5000 })
  c.on("error", () => {})
  try {
    await c.connect()
    const { rows } = await c.query("select ssl from pg_stat_ssl where pid = pg_backend_pid()")
    return { chiffree: rows[0].ssl }
  } catch (e) {
    return { refus: e.code ?? e.message }
  } finally {
    await c.end().catch(() => {})
  }
}

arreter()
const dossier = mkdtempSync(join(tmpdir(), "verif-tls-"))
try {
  // Les variables du modèle Railway, relues le 05/11 (`template(code:"postgres")`, API Railway).
  docker("run", "-d", "--name", NOM, "-p", `127.0.0.1:${PORT}:5432`, "-e", "POSTGRES_PASSWORD=verif", "-e", "POSTGRES_USER=postgres", "-e", "POSTGRES_DB=railway", "-e", "PGDATA=/var/lib/postgresql/data/pgdata", "-e", "SSL_CERT_DAYS=820", "-e", "RAILWAY_PRIVATE_DOMAIN=postgres.railway.internal", IMAGE)
  for (let i = 0; ; i++) {
    if (spawnSync("docker", ["exec", NOM, "pg_isready", "-U", "postgres", "-h", "127.0.0.1"]).status === 0) break
    if (i > 60) throw new Error("base jamais prête")
    await new Promise((r) => setTimeout(r, 1000))
  }
  await new Promise((r) => setTimeout(r, 1500))
  const CA = docker("exec", NOM, "cat", "/var/lib/postgresql/data/certs/root.crt")
  const cheminAutre = join(dossier, "autre.crt")
  execFileSync("openssl", ["req", "-new", "-x509", "-days", "2", "-nodes", "-subj", "/CN=autre", "-keyout", join(dossier, "autre.key"), "-out", cheminAutre], { stdio: "ignore" })
  const AUTRE = execFileSync("cat", [cheminAutre], { encoding: "utf8" })

  console.log(`image : ${docker("exec", NOM, "psql", "-U", "postgres", "-h", "127.0.0.1", "-d", "railway", "-Atc", "select version()").slice(0, 40)}`)

  // Contrôles positifs : le défaut que ce fichier corrige existe bien sur cette image. S'ils ne rougissent plus, ce qui suit ne prouve rien.
  const clair = await essayer({ connectionString: PUBLIQUE })
  check("témoin : une URL nue part EN CLAIR, sans erreur", clair.chiffree === false, JSON.stringify(clair))
  const ancien = await essayer({ connectionString: PUBLIQUE, ssl: { rejectUnauthorized: true, ca: CA } })
  check("témoin : l'ancien code, avec l'autorité, est refusé sur le nom", ancien.refus === "ERR_TLS_CERT_ALTNAME_INVALID", JSON.stringify(ancien))
  const noVerify = await essayer({ connectionString: `${PUBLIQUE}?sslmode=no-verify`, ssl: { rejectUnauthorized: true, ca: AUTRE } })
  check("témoin : sans le nettoyage, `sslmode` de l'URL passe devant une mauvaise autorité", noVerify.chiffree === true, JSON.stringify(noVerify))

  // Le code
  let refusSansCa = ""
  try {
    optionsConnexion(PUBLIQUE, undefined)
  } catch (e) {
    refusSansCa = e.message
  }
  check("sans autorité, une base distante n'est pas jointe", refusSansCa.includes("CLAIRIERE_BASE_CA"), refusSansCa)
  const bon = await essayer(optionsConnexion(PUBLIQUE, CA))
  check("nom public et bonne autorité : connecté, chiffré", bon.chiffree === true, JSON.stringify(bon))
  const mauvais = await essayer(optionsConnexion(PUBLIQUE, AUTRE))
  check("mauvaise autorité : refusé", mauvais.refus === "SELF_SIGNED_CERT_IN_CHAIN", JSON.stringify(mauvais))
  const url = await essayer(optionsConnexion(`${PUBLIQUE}?sslmode=no-verify`, AUTRE))
  check("`sslmode=no-verify` dans l'URL ne contourne plus l'autorité", url.refus === "SELF_SIGNED_CERT_IN_CHAIN", JSON.stringify(url))

  // Une connexion coupée
  const coupure = (mode) => spawnSync(process.execPath, [process.argv[1], "coupure", mode], { encoding: "utf8" })
  const sans = coupure("sans")
  check("témoin : sans écoute, la connexion coupée tue le processus", sans.status !== 0 && sans.stderr.includes("57P01"), `sortie ${sans.status}`)
  const avec = coupure("avec")
  check("avec `ecouterPannes`, le processus vit et la requête suivante passe", avec.status === 0 && avec.stdout.includes("vivant 1"), `sortie ${avec.status}`)

  // Les migrations, par le même chemin
  const migrer = (env) => spawnSync(process.execPath, ["scripts/comptes/migrer.mjs"], { encoding: "utf8", env: { PATH: process.env.PATH, ...env } })
  const refusMigrer = migrer({ DATABASE_URL: PUBLIQUE })
  check("migrer refuse une base distante sans autorité", refusMigrer.status === 1 && refusMigrer.stderr.includes("CLAIRIERE_BASE_CA"))
  const avant = await new pg.Client({ connectionString: LOCALE })
  await avant.connect()
  check("  et n'y a rien écrit", (await avant.query("select to_regclass('_migrations') t")).rows[0].t === null)
  const jouee = migrer({ DATABASE_URL: PUBLIQUE, CLAIRIERE_BASE_CA: CA })
  const attendues = readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).length
  check("migrer passe par le nom public, en TLS vérifié", jouee.status === 0, jouee.stderr.slice(0, 200))
  const { rows } = await avant.query("select count(*)::int n from _migrations")
  check(`toutes les migrations sont jouées (${attendues})`, attendues > 0 && rows[0].n === attendues, `${rows[0].n}`)
  check("la tâche quotidienne a son point de départ", (await avant.query("select reussi_le from taches_passages")).rows.length === 1)
  check("rejouées : rien à faire", migrer({ DATABASE_URL: PUBLIQUE, CLAIRIERE_BASE_CA: CA }).stdout.includes("0 migration"))
  await avant.end()

  writeFileSync(join(dossier, "fin"), "")
} finally {
  arreter()
  spawnSync("rm", ["-rf", dossier])
}
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nTout passe")
process.exit(echecs ? 1 : 0)
