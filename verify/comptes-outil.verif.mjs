/**
 * L'outil de Matteo, en vraie ligne de commande contre un vrai build et un vrai PostgreSQL. Pas de navigateur : il n'a pas d'écran.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/comptes-outil.verif.mjs'
 */
import { execFileSync, spawn, spawnSync } from "node:child_process"

import { freePort, killPort, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_verif_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portSite = await freePort(4510)
const BASE = `http://localhost:${portSite}`
const SECRET = "verif-outil"
const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const outil = (args, env = {}) => spawnSync("node", ["scripts/comptes/outil.mjs", ...args], { encoding: "utf8", env: { ...process.env, CLAIRIERE_URL: BASE, CLAIRIERE_OUTIL_SECRET: SECRET, ...env } })
const json = (r) => JSON.parse(r.stdout)
const entete = (cookie) => ({ "content-type": "application/json", origin: BASE, ...(cookie ? { cookie } : {}) })

let site, code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  site = spawn("./node_modules/.bin/next", ["start", "--port", String(portSite)], { env: { ...process.env, DATABASE_URL: DB, BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE, CLAIRIERE_SUJET_SECRET: "verif-sujet", CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis", CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1", CLAIRIERE_OUTIL_SECRET: SECRET, ORIENTIA_API_URL: "http://127.0.0.1:1" }, stdio: "ignore" })
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) break
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }

  // Un vrai compte, par les routes.
  const email = `verif-outil-${process.pid}@exemple.test`
  await fetch(`${BASE}/api/auth/email-otp/send-verification-otp`, { method: "POST", headers: entete(), body: JSON.stringify({ email, type: "sign-in" }) })
  const c = await (await fetch(`${BASE}/api/dev/courriels?a=${encodeURIComponent(email)}`)).json()
  const r = await fetch(`${BASE}/api/auth/sign-in/email-otp`, { method: "POST", headers: entete(), body: JSON.stringify({ email, otp: /(\d{6})/.exec(c.courriels[0].sujet)[1] }) })
  const cookie = r.headers.getSetCookie()[0].split(";")[0]
  await fetch(`${BASE}/api/v1/profil`, { method: "PATCH", headers: entete(cookie), body: JSON.stringify({ naissance: "2008-03-14", classe: "Terminale", voie: "Générale", prenom: "Philomène", fini: true }) })
  const moi = async () => (await fetch(`${BASE}/api/v1/moi`, { headers: entete(cookie) })).json()

  check(outil(["compte", email], { CLAIRIERE_OUTIL_SECRET: "faux" }).status === 1, "faux secret : refus")
  check(outil(["compte", email], { CLAIRIERE_OUTIL_SECRET: "" }).status === 2, "sans secret : la commande s'arrête")
  const vue = outil(["compte", email])
  check(vue.status === 0 && json(vue).email === email && !vue.stdout.includes("Philomène") && !vue.stdout.includes("2008-03-14"), "compte : ni prénom, ni date de naissance")
  check(outil(["attribuer", email, "pack", "2027-09-09"]).status === 0 && (await moi()).offre === "pack", "attribuer un pack")
  check(new Date((await moi()).fin_le).getUTCFullYear() === 2027, "avec sa date de fin")
  check(outil(["retirer", email]).status === 0 && (await moi()).offre === "gratuit", "retirer")
  const nc = outil(["code", "mois"])
  check(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(json(nc).code), "créer un code")
  const util = await fetch(`${BASE}/api/v1/codes/utiliser`, { method: "POST", headers: entete(cookie), body: JSON.stringify({ code: json(nc).code }) })
  check(util.status === 200 && (await moi()).offre === "mois", "le code ouvre le droit")
  outil(["retirer", email])
  check(outil(["bloquer", email]).status === 0 && (await moi()).pause?.motif === "blocage", "bloquer")
  check(json(outil(["pauses"])).pauses.some((p) => p.email === email), "pauses : le compte y est")
  check(json(outil(["lever", email])).levees === 1 && (await moi()).pause === null, "lever")
  check(typeof json(outil(["jour"])).cout_usd === "number", "le relevé du jour")
  check(outil(["inconnue"]).status === 2 && outil(["attribuer", email]).status === 2, "commande inconnue ou incomplète : refus sans appel")
  check(outil(["compte", "personne@exemple.test"]).status === 1, "adresse inconnue : refus")
  code = 0
} finally {
  site?.kill("SIGTERM")
  killPort(portSite)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
}
done()
process.exit(code)
