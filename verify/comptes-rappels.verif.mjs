/**
 * Les rappels de dates sur un vrai build, un vrai PostgreSQL et Chromium : la tâche appelée comme Vercel l'appelle, le lien lu dans l'e-mail affiché et ouvert sans session, la ligne des offres avec et sans le réglage. Aucun vrai e-mail, aucun appel payant.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && SORTIE=<dossier> node verify/comptes-rappels.verif.mjs'
 * Ce que ce témoin n'établit pas : un envoi réel par Brevo, le rendu dans une vraie boîte, le passage du lien au pare-feu de Vercel.
 */
import { execFileSync, spawn } from "node:child_process"
import { readFileSync } from "node:fs"

import { freePort, killPort, launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_verif_rappels_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const SECRET = "verif-tache-secret-assez-long"
const SORTIE = process.env.SORTIE || `/tmp/clairiere-rappels-${process.pid}`
execFileSync("mkdir", ["-p", SORTIE])
const psql = (sql, base = "postgres") => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", base, "-tA", "-c", sql], { encoding: "utf8", stdio: "pipe" }).trim()

async function demarrer(env) {
  const port = await freePort(4530)
  const BASE = `http://localhost:${port}`
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(port)], {
    env: { ...process.env, DATABASE_URL: DB, BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE, CLAIRIERE_SUJET_SECRET: "verif-sujet", CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis", CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CRON_SECRET: SECRET, CLAIRIERE_DEV_COURRIELS: "1", CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_RAPPELS_JOUR: "2027-03-05", ...env },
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
const { crons } = JSON.parse(readFileSync("vercel.json", "utf8"))
const tache = async (BASE) => (await fetch(BASE + crons[0].path, { redirect: "manual", headers: { "user-agent": "vercel-cron/1.0", authorization: `Bearer ${SECRET}` } })).json()
const courriels = async (BASE, a) => (await (await fetch(`${BASE}/api/dev/courriels?a=${encodeURIComponent(a)}`)).json()).courriels
const rappels = async (BASE, a) => (await courriels(BASE, a)).filter((m) => m.genre === "rappel_date")

/** Le compte par les vraies routes, dans le contexte du navigateur : ses cookies servent ensuite à la page. */
async function inscrire(p, BASE, classe, voie, notifications = true) {
  const email = `verif-rappels-${classe.replace(/\W/g, "").toLowerCase()}-${process.pid}-${Math.random().toString(36).slice(2, 7)}@exemple.test`
  const entetes = { "content-type": "application/json", origin: BASE }
  await p.request.post(`${BASE}/api/auth/email-otp/send-verification-otp`, { headers: entetes, data: { email, type: "sign-in" } })
  const code = /(\d{6})/.exec((await courriels(BASE, email))[0].sujet)[1]
  const entree = await p.request.post(`${BASE}/api/auth/sign-in/email-otp`, { headers: entetes, data: { email, otp: code } })
  if (!entree.ok()) throw new Error(`connexion refusée : ${entree.status()}`)
  for (const corps of [{ naissance: "2008-03-14" }, { classe }, { voie }, { notifications, fini: true }]) {
    const r = await p.request.patch(`${BASE}/api/v1/profil`, { headers: entetes, data: corps })
    if (!r.ok()) throw new Error(`profil refusé : ${r.status()} ${await r.text()}`)
  }
  return email
}

const VUES = [["ordi", { width: 1280, height: 860 }], ["tel", { width: 390, height: 844 }]]
const IMPORTANTES = "Les rappels de vos dates importantes par e-mail"

/** La ligne des offres, à l'écran, dans une session neuve. */
async function ligneDesOffres(BASE, classe, voie, nom) {
  const resultat = {}
  for (const [vue, device] of VUES) {
    const s = await launchPage({ device, reducedMotion: "reduce" })
    await inscrire(s.page, BASE, classe, voie)
    await s.page.goto(`${BASE}/offres`)
    await s.page.getByText(/dates (importantes )?par e-mail/).first().waitFor({ timeout: 20_000 })
    await s.page.waitForTimeout(1_500)
    resultat[vue] = { importantes: await s.page.getByText(IMPORTANTES).first().isVisible().catch(() => false), bientot: await s.page.getByText(/dates par e-mail : bientôt/).first().isVisible().catch(() => false) }
    await s.page.screenshot({ path: `${SORTIE}/offres-${nom}-${vue}.png` })
    await s.close()
  }
  return resultat
}

try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  check(crons?.length === 1, "vercel.json déclare un cron")

  const sans = await demarrer({})
  let terminaleSans
  try {
    const s = await launchPage({ device: VUES[1][1], reducedMotion: "reduce" })
    terminaleSans = await inscrire(s.page, sans.BASE, "Terminale", "Générale")
    await s.close()
    const p = await tache(sans.BASE)
    check(p.etapes?.rappels?.valeur?.actif === false, "réglage absent : l'étape existe et ne fait rien")
    check((await rappels(sans.BASE, terminaleSans)).length === 0, "réglage absent : aucun rappel, la fenêtre étant pourtant ouverte")
    const o = await ligneDesOffres(sans.BASE, "Terminale", "Générale", "sans-reglage")
    for (const v of Object.keys(o)) check(o[v].bientot && !o[v].importantes, `${v}, réglage absent : la carte dit « bientôt »`)
  } finally {
    await arreter(sans)
  }

  const avec = await demarrer({ CLAIRIERE_RAPPELS: "on" })
  try {
    const { BASE } = avec
    const s = await launchPage({ device: VUES[1][1], reducedMotion: "reduce" })
    const terminale = await inscrire(s.page, BASE, "Terminale", "Générale")
    await s.close()
    const s2 = await launchPage({ device: VUES[1][1], reducedMotion: "reduce" })
    const licence = await inscrire(s2.page, BASE, "Licence 3", "Droit")
    await s2.close()
    const s3 = await launchPage({ device: VUES[1][1], reducedMotion: "reduce" })
    const sansCase = await inscrire(s3.page, BASE, "Terminale", "Générale", false)
    await s3.close()

    const p1 = await tache(BASE)
    check(p1.ok === true && p1.etapes.rappels.ok, "la tâche réussit, étape des rappels comprise")
    // terminaleSans, inscrite sur le serveur sans réglage, et cette Terminale ; les comptes des captures de la carte, déjà là, s'y ajoutent : le compte se contrôle compte par compte ci-dessous.
    check(p1.etapes.rappels.valeur.envoyes >= 2 && p1.etapes.rappels.valeur.echecs === 0, `au moins les deux Terminale avec la case, sans échec : ${JSON.stringify(p1.etapes.rappels.valeur)}`)
    check((await rappels(BASE, terminaleSans)).length === 1, "la Terminale d'avant le réglage reçoit le sien, une fois le réglage posé")
    const recus = await rappels(BASE, terminale)
    check(recus.length === 1, "la Terminale avec la case reçoit un rappel")
    check(recus[0]?.texte.includes("jeudi 11 mars 2027") && recus[0]?.texte.includes("https://www.parcoursup.gouv.fr/"), "il donne la date officielle et le lien")
    check((await rappels(BASE, licence)).length === 0, "Licence 3 : aucun rappel, Mon Master n'a pas de date")
    check((await rappels(BASE, sansCase)).length === 0, "Terminale sans la case : aucun rappel")
    const p2 = await tache(BASE)
    check(p2.etapes.rappels.valeur.envoyes === 0 && (await rappels(BASE, terminale)).length === 1, "second passage : rien de plus")

    const o = await ligneDesOffres(BASE, "Terminale", "Générale", "terminale")
    for (const v of Object.keys(o)) check(o[v].importantes && !o[v].bientot, `${v}, réglage posé, Terminale : le texte de l'atelier, sans « bientôt »`)
    const om = await ligneDesOffres(BASE, "Licence 3", "Droit", "licence")
    for (const v of Object.keys(om)) check(om[v].bientot && !om[v].importantes, `${v}, réglage posé, Licence 3 : encore « bientôt », aucune date à lui rappeler`)

    // Le lien tel que l'élève le reçoit, ouvert sans aucune session.
    const lien = /Ne plus les recevoir : (\S+)/.exec(recus[0].texte)?.[1]
    check(Boolean(lien) && recus[0].html.includes(lien.replace(/&/g, "&amp;")), "le lien est dans le texte et dans le HTML")
    const n = await launchPage({ device: VUES[1][1], reducedMotion: "reduce" })
    const reponse = await n.page.goto(lien)
    check(reponse.status() === 200 && (await n.page.getByRole("button", { name: "Ne plus les recevoir" }).isVisible()), "le lien ouvre une page avec un bouton")
    const caseDe = (email) => psql(`SELECT p.notifications FROM profils p JOIN comptes c ON c.id = p.compte_id WHERE c.email = '${email}'`, NOM)
    check(caseDe(terminale) === "t", "ouvrir le lien ne désinscrit pas : un antivirus l'ouvre aussi")
    await n.page.screenshot({ path: `${SORTIE}/desinscription-avant.png` })
    await n.page.getByRole("button", { name: "Ne plus les recevoir" }).click()
    await n.page.getByRole("heading", { name: "C'est fait" }).waitFor({ timeout: 10_000 })
    await n.page.screenshot({ path: `${SORTIE}/desinscription-apres.png` })
    check(caseDe(terminale) === "f", "le bouton désinscrit, dans le navigateur, malgré la politique de sécurité de la page")
    check(n.consoleErrors.filter((x) => /Content Security Policy/i.test(x)).length === 0, "aucun refus de la politique de sécurité")
    const faux = await n.page.goto(lien.replace(/s=[^&]+/, "s=faux"))
    check(faux.status() === 404, "signature fausse : 404")
    await n.close()
  } finally {
    await arreter(avec)
  }

  const prod = await demarrer({ CLAIRIERE_RAPPELS: "on", VERCEL_ENV: "production", CLAIRIERE_COURRIEL: "brevo", BREVO_CLE_API: "", CLAIRIERE_COURRIEL_DE: "" })
  try {
    const offres = await (await fetch(`${prod.BASE}/api/v1/offres`)).json()
    check(offres.rappels === true, "production, réglage posé : la promesse tient jusqu'à la dernière date")
    // Le jour forcé est ignoré en production : le jour réel n'a aucune fenêtre ouverte tant que nous sommes avant le 18/01/2027.
    if (new Date().toISOString().slice(0, 10) < "2027-01-18") {
      const p = await tache(prod.BASE)
      check(p.etapes?.rappels?.valeur?.rappel === null && p.etapes?.rappels?.valeur?.envoyes === 0, "production : le jour forcé est ignoré, aucun rappel ne part avant sa date")
    }
  } finally {
    await arreter(prod)
  }
} finally {
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
}
done()
