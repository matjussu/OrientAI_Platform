/**
 * Rétractation en ligne (ordre 2026-11-09-1455, pièce A), jouée dans Chromium sur un build, à l'ordinateur et au téléphone : le bouton
 * « Renoncer au contrat ici » dans Mon compte, la déclaration, « Confirmer la rétractation », l'accusé ; puis le parent payeur depuis son lien.
 * Vrai PostgreSQL, vraie session. Aucun moteur, aucun appel payant. Le droit payé est posé en base : sa session Stripe est fictive, donc le
 * remboursement échoue chez Stripe (clé de test) et la déclaration doit tenir quand même, ce que le relevé vérifie.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/retractation.verif.mjs'
 * Variables : STRIPE_SECRET_KEY_TEST et STRIPE_PUBLISHABLE_KEY_TEST (clés de test seulement), CAPTURES (dossier des captures).
 */
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync } from "node:fs"
import { join } from "node:path"

import { freePort, killPort, launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_retract_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portSite = await freePort(4560)
const BASE = `http://localhost:${portSite}`
const CAPTURES = process.env.CAPTURES || `/tmp/clairiere-retractation-${process.pid}`
mkdirSync(CAPTURES, { recursive: true })
const cleTest = process.env.STRIPE_SECRET_KEY_TEST ?? ""
if (!/^(sk|rk)_test_/.test(cleTest)) throw new Error("STRIPE_SECRET_KEY_TEST (clé de test) requise")

const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const base = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", NOM, "-Atc", sql], { encoding: "utf8" }).trim()
const enfants = []
const attendre = async (url, ms = 120_000) => {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    try {
      if ((await fetch(url)).status < 500) return
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`injoignable : ${url}`)
}
const api = (p, chemin, methode = "GET", corps) => p.evaluate(async ([c, m, b]) => {
  const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
  return { statut: r.status, corps: await r.json().catch(() => null) }
}, [chemin, methode, corps])

/** Un élève inscrit jusqu'au bout de l'onboarding, par les vraies routes. */
async function eleve(p, email, naissance) {
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await api(p, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
  const r = await api(p, "/auth/sign-in/email-otp", "POST", { email, otp: /(\d{6})/.exec(corps.courriels[0].sujet)[1] })
  check(r.statut === 200, `${email} : connecté par code`)
  for (const champs of [{ naissance }, { classe: "Licence 1", voie: "Droit" }, { prenom: "Léa", fini: true }]) await api(p, "/v1/profil", "PATCH", champs)
  return base(`SELECT id FROM comptes WHERE email = '${email}'`)
}
const poserAchat = (compte, payeur) =>
  base(`INSERT INTO droits (compte_id, source, offre, payeur, stripe_abonnement, stripe_client, cle_idempotence) VALUES ('${compte}', 'paiement', 'mois', '${payeur}', 'sub_verif_${compte}', 'cus_verif_${compte}', 'session:cs_test_verif_${compte}') RETURNING id`).split("\n")[0]

const pages = []
let code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(portSite)], {
    env: {
      ...process.env, DATABASE_URL: DB, CLAIRIERE_COMPTES: "on", BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
      CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1",
      CLAIRIERE_SUJET_SECRET: "verif-sujet", CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis",
      STRIPE_SECRET_KEY: cleTest, STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY_TEST ?? "", CLAIRIERE_ALERTE_EMAIL: "matteo@exemple.test",
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  for (const f of [site.stdout, site.stderr]) f.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
  enfants.push(site)
  await attendre(`${BASE}/api/health`)

  // ---- L'élève, à l'ordinateur puis au téléphone ----
  for (const [cote, appareil, zone] of [["ordi", { width: 1440, height: 900 }, '[data-compte="ordi"]'], ["tel", "mobile", '[data-compte="tel"]']]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    const email = `retract-${cote}-${process.pid}@exemple.test`
    const compte = await eleve(p, email, "2000-03-14")
    const droit = poserAchat(compte, "eleve")
    await p.goto(`${BASE}/compte`)
    const z = p.locator(zone)
    const bouton = z.getByRole("button", { name: "Renoncer au contrat ici" })
    await bouton.waitFor({ timeout: 30_000 })
    check(await bouton.isVisible(), `${cote} : « Renoncer au contrat ici » visible dans Mon compte`)
    check(/jusqu'au \d+ \S+ inclus/.test(await z.getByText("Vous avez 14 jours pour renoncer").textContent()), `${cote} : la ligne dit jusqu'à quand`)
    await bouton.scrollIntoViewIfNeeded()
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-1-mon-compte.png`) })

    await bouton.click()
    const feuille = z.getByRole("dialog", { name: "Renoncer au contrat" })
    await feuille.waitFor()
    check((await feuille.getByLabel("Prénom", { exact: true }).inputValue()) === "Léa", `${cote} : prénom prérempli`)
    check((await feuille.getByLabel("E-mail pour recevoir l'accusé de réception").inputValue()) === email, `${cote} : adresse de l'accusé préremplie`)
    check((await feuille.textContent()).includes(`(référence C-${droit})`), `${cote} : le contrat visé est nommé avec sa référence`)
    // Défaut vu à la première capture du 09/11 : « 23 novembreinclus », l'espace perdue à la compilation.
    check(/jusqu'au \d+ [a-zéû]+ inclus,/.test(await feuille.textContent()), `${cote} : « jusqu'au <date> inclus », espace comprise`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-2-declaration.png`) })

    // Sans nom : refusé à l'écran, rien n'est envoyé.
    await feuille.getByRole("button", { name: "Confirmer la rétractation" }).click()
    check((await feuille.getByRole("status").textContent()).includes("prénom et votre nom"), `${cote} : sans nom, la feuille le dit`)
    check(base(`SELECT count(*) FROM retractations WHERE compte_id = '${compte}'`) === "0", `${cote} : sans nom, rien en base`)

    await feuille.getByLabel("Nom", { exact: true }).fill("Martin")
    await feuille.getByRole("button", { name: "Confirmer la rétractation" }).click()
    const recue = z.getByRole("dialog", { name: "Rétractation reçue" })
    await recue.waitFor({ timeout: 30_000 })
    check((await recue.textContent()).includes(email), `${cote} : l'écran dit où part l'accusé`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-3-recue.png`) })

    check(base(`SELECT ferme_le IS NOT NULL AND motif_fermeture = 'retracte' FROM droits WHERE id = ${droit}`) === "t", `${cote} : l'accès payant est fermé en base`)
    check(base(`SELECT count(*) FROM retractations WHERE compte_id = '${compte}' AND accuse_envoye_le IS NOT NULL`) === "1", `${cote} : une déclaration, accusé envoyé`)
    // Session fictive : Stripe refuse, la ligne reste à finir et Matteo est prévenu. C'est le chemin de panne, vu de bout en bout.
    check(base(`SELECT rembourse_le IS NULL AND derniere_erreur LIKE 'remboursement%' FROM retractations WHERE compte_id = '${compte}'`) === "t", `${cote} : remboursement en panne noté pour la tâche`)
    const { corps: acc } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
    const accuse = acc.courriels.find((m) => m.genre === "accuse_retractation")
    check(Boolean(accuse) && accuse.texte.includes("Nom : Martin") && /à \d{2}:\d{2} \(heure de Paris\)/.test(accuse.texte), `${cote} : accusé avec la déclaration, la date et l'heure`)
    const { corps: al } = await api(p, `/dev/courriels?a=${encodeURIComponent("matteo@exemple.test")}`)
    check(al.courriels.some((m) => m.sujet.includes("retractation")), `${cote} : Matteo prévenu de la panne`)

    await recue.getByRole("button", { name: "Fermer" }).click()
    check((await z.getByRole("button", { name: "Renoncer au contrat ici" }).count()) === 0, `${cote} : après la rétractation, plus de bouton`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-4-apres.png`) })

    // Hors délai : un second compte, achat d'il y a 20 jours.
    const email2 = `retract-${cote}-tard-${process.pid}@exemple.test`
    await api(p, "/auth/sign-out", "POST", {})
    const compte2 = await eleve(p, email2, "2000-03-14")
    poserAchat(compte2, "eleve")
    base(`UPDATE droits SET debut_le = now() - interval '20 days' WHERE compte_id = '${compte2}'`)
    await p.goto(`${BASE}/compte`)
    await z.getByRole("button", { name: "Résilier" }).first().waitFor({ timeout: 30_000 })
    check((await z.getByRole("button", { name: "Renoncer au contrat ici" }).count()) === 0, `${cote} : après le délai, pas de bouton`)
    check(s.consoleErrors.length === 0, `${cote} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors.slice(0, 2).join(" | ")})` : ""}`)
  }

  // ---- Le parent qui a payé, sans compte, depuis son lien ----
  for (const [cote, appareil] of [["ordi", { width: 1440, height: 900 }], ["tel", "mobile"]]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    const email = `retract-mineur-${cote}-${process.pid}@exemple.test`
    const compte = await eleve(p, email, `${new Date().getFullYear() - 16}-03-14`)
    await api(p, "/auth/sign-out", "POST", {})
    const jeton = `jeton-verif-${cote}-${process.pid}`
    const hache = execFileSync("node", ["-e", `process.stdout.write(require("node:crypto").createHash("sha256").update(${JSON.stringify(jeton)}).digest("hex"))`], { encoding: "utf8" })
    base(`INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le, etat) VALUES ('lien-${cote}-${process.pid}', '${hache}', '${compte}', 'parent-${cote}@exemple.test', 'mois', now() + interval '7 days', 'paye')`)
    poserAchat(compte, "parent")

    await p.goto(`${BASE}/parent/${jeton}`)
    const lien = p.getByRole("link", { name: "Renoncer au contrat ici" }).filter({ visible: true })
    await lien.first().waitFor({ timeout: 30_000 })
    check((await lien.count()) === 1, `parent ${cote} : « Renoncer au contrat ici » sur l'écran du lien utilisé`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `parent-${cote}-1-lien.png`) })
    await lien.first().click()
    const feuille = p.getByRole("dialog", { name: "Renoncer au contrat" })
    await feuille.waitFor({ timeout: 30_000 })
    check((await feuille.getByLabel("Prénom", { exact: true }).inputValue()) === "", `parent ${cote} : le prénom de l'élève n'est pas prérempli à sa place`)
    check((await feuille.getByLabel("E-mail pour recevoir l'accusé de réception").inputValue()) === `parent-${cote}@exemple.test`, `parent ${cote} : son adresse préremplie`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `parent-${cote}-2-declaration.png`) })
    await feuille.getByLabel("Prénom", { exact: true }).fill("Anne")
    await feuille.getByLabel("Nom", { exact: true }).fill("Martin")
    await feuille.getByRole("button", { name: "Confirmer la rétractation" }).click()
    await p.getByRole("dialog", { name: "Rétractation reçue" }).waitFor({ timeout: 30_000 })
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `parent-${cote}-3-recue.png`) })
    check(base(`SELECT count(*) FROM retractations WHERE compte_id = '${compte}' AND par = 'parent' AND accuse_envoye_le IS NOT NULL`) === "1", `parent ${cote} : déclaration enregistrée, accusé envoyé`)
    // Revenir au lien : l'écran ne propose plus la rétractation.
    await p.goto(`${BASE}/parent/${jeton}`)
    await p.getByText("Ce lien a déjà servi").first().waitFor({ timeout: 30_000 })
    check((await p.getByRole("link", { name: "Renoncer au contrat ici" }).filter({ visible: true }).count()) === 0, `parent ${cote} : après la rétractation, plus de lien`)
    check(s.consoleErrors.length === 0, `parent ${cote} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors.slice(0, 2).join(" | ")})` : ""}`)
  }
  code = 0
} catch (e) {
  console.error(e)
  check(false, `exception : ${e.message.slice(0, 200)}`)
} finally {
  for (const s of pages) await s.close().catch(() => {})
  for (const c of enfants) c.kill("SIGTERM")
  killPort(portSite)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
  console.log(`captures : ${CAPTURES}`)
  if (code) process.exitCode = 1
  done()
}
