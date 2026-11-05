/**
 * La tâche quotidienne, telle que Vercel l'appellera : un vrai build, un vrai PostgreSQL, un GET portant `vercel-cron/1.0` et `Authorization: Bearer`, sans suivre de redirection (doc Vercel lue le 05/11).
 * Et la route des e-mails affichés, sur ce même build, fermée sans son drapeau. Pas de navigateur : ni l'un ni l'autre n'a d'écran.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/comptes-taches.verif.mjs'
 * Ce que ce témoin n'établit pas : que Vercel appelle réellement. Les crons ne partent que sur la production (même doc) : c'est le témoin de la fiche de mise en service.
 */
import { execFileSync, spawn } from "node:child_process"
import { readFileSync } from "node:fs"

import { freePort, killPort, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_verif_taches_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const SECRET = "verif-tache-secret-assez-long"
const psql = (sql, base = "postgres") => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", base, "-tA", "-c", sql], { encoding: "utf8", stdio: "pipe" }).trim()
const entete = (BASE, cookie) => ({ "content-type": "application/json", origin: BASE, ...(cookie ? { cookie } : {}) })

async function demarrer(env) {
  const port = await freePort(4530)
  const BASE = `http://localhost:${port}`
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(port)], {
    env: { ...process.env, DATABASE_URL: DB, BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE, CLAIRIERE_SUJET_SECRET: "verif-sujet", CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis", CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CRON_SECRET: SECRET, ORIENTIA_API_URL: "http://127.0.0.1:1", ...env },
    stdio: "ignore",
  })
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return { BASE, port, site }
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error("le site ne démarre pas")
}
const arreter = async ({ port, site }) => {
  site.kill()
  await killPort(port)
}
const commeVercel = (BASE, chemin, secret = SECRET) => fetch(`${BASE}/api${chemin}`, { redirect: "manual", headers: { "user-agent": "vercel-cron/1.0", "x-vercel-cron-schedule": "0 3 * * *", ...(secret ? { authorization: `Bearer ${secret}` } : {}) } })

try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })

  // Le chemin du cron, lu dans le fichier que Vercel lira, pas recopié ici.
  const { crons } = JSON.parse(readFileSync("vercel.json", "utf8"))
  check(crons?.length === 1, "vercel.json déclare un cron")
  const chemin = crons[0].path.replace(/^\/api/, "")

  const ferme = await demarrer({})
  try {
    const email = `verif-taches-${process.pid}@exemple.test`
    await fetch(`${ferme.BASE}/api/auth/email-otp/send-verification-otp`, { method: "POST", headers: entete(ferme.BASE), body: JSON.stringify({ email, type: "sign-in" }) })
    check(psql(`SELECT count(*) FROM courriels_affiches WHERE a = '${email}'`, NOM) === "1", "la demande de code a bien écrit un e-mail affiché")
    check((await fetch(`${ferme.BASE}/api/dev/courriels?a=${encodeURIComponent(email)}`)).status === 404, "sans drapeau, /api/dev/courriels rend 404 sur un vrai build")

    check((await commeVercel(ferme.BASE, chemin, null)).status === 401, "sans secret, le chemin du cron rend 401")
    check((await commeVercel(ferme.BASE, chemin, "un-autre-secret-assez-long")).status === 401, "mauvais secret : 401")

    // Une trace périmée et un abandon, pour voir l'effet et pas seulement le 200.
    psql("INSERT INTO envois_codes (cle, fenetre) VALUES ('vieille@exemple.test', now() - interval '2 days')", NOM)
    psql("INSERT INTO comptes (id, email, nom, cree_le) VALUES ('compte-abandon', 'abandon@exemple.test', 'x', now() - interval '8 days')", NOM)
    const r = await commeVercel(ferme.BASE, chemin)
    const corps = await r.json()
    check(r.status === 200, "appel comme Vercel : 200, sans redirection")
    check(r.headers.get("cache-control") === "no-store", "réponse non mise en cache : Vercel ne journaliserait pas une réponse en cache")
    check(corps.ok === true && Object.values(corps.etapes).every((e) => e.ok), "toutes les étapes réussies")
    check(psql("SELECT count(*) FROM envois_codes WHERE cle = 'vieille@exemple.test'", NOM) === "0", "l'effet : la trace périmée est partie")
    check(psql("SELECT count(*) FROM comptes WHERE id = 'compte-abandon'", NOM) === "0" && psql("SELECT count(*) FROM effacements", NOM) === "1", "l'effet : le compte abandonné est effacé, et sa trace écrite")
    check(psql("SELECT etapes IS NOT NULL AND fin_le IS NOT NULL FROM taches_passages", NOM) === "t", "le témoin de passage est à jour")
    const exporte = await (await commeVercel(ferme.BASE, "/v1/taches/effacements")).json()
    check(exporte.effacements.length === 1 && !JSON.stringify(exporte).includes("abandon@"), "l'export de la liste ne porte que des hachages")
  } finally {
    await arreter(ferme)
  }

  const preview = await demarrer({ VERCEL_ENV: "preview" })
  try {
    check((await fetch(`${preview.BASE}/api/dev/courriels?a=x%40exemple.test`)).status === 404, "préversion sans drapeau : 404")
  } finally {
    await arreter(preview)
  }
  const ouvert = await demarrer({ CLAIRIERE_DEV_COURRIELS: "1" })
  try {
    check((await fetch(`${ouvert.BASE}/api/dev/courriels?a=x%40exemple.test`)).status === 200, "témoin : avec son drapeau, la même route répond, le 404 n'était donc pas une route absente")
  } finally {
    await arreter(ouvert)
  }
  const prod = await demarrer({ VERCEL_ENV: "production", CLAIRIERE_DEV_COURRIELS: "1" })
  try {
    check((await fetch(`${prod.BASE}/api/dev/courriels?a=x%40exemple.test`)).status === 404, "production, drapeau posé : 404")
  } finally {
    await arreter(prod)
  }
} finally {
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
}
done()
