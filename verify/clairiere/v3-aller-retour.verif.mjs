// Aller-retour réel (ordre 2026-11-07-1603, point 3) : build de la branche, vrai PostgreSQL (clairiere-dev, base jetable),
// vraie authentification (code lu par /api/dev/courriels, aucun e-mail envoyé), rien chez Stripe, aucun moteur.
// Lancer depuis le worktree de la branche (build fait avec CLAIRIERE_COMPTES=on). Usage : node aller-retour.mjs <sortie> <LxH>
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, openSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"

const OUT = process.argv[2]; const [W, H] = (process.argv[3] || "1536x695").split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const NOM = `clairiere_v3_temoin_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const PORT = 3241, BASE = `http://localhost:${PORT}`
const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const releve = []
const note = (ok, nom, detail = "") => { releve.push({ ok, nom, detail }); console.log(`${ok ? "OK  " : "FAIL"} ${nom}${detail ? " : " + detail : ""}`) }
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

psql(`CREATE DATABASE ${NOM}`)
execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
const log = openSync(join(OUT, "site.log"), "a")
const site = spawn("./node_modules/.bin/next", ["start", "--port", String(PORT)], { env: { ...process.env, DATABASE_URL: DB, BETTER_AUTH_SECRET: "temoin-v3-better-auth-au-moins-32-octets", BETTER_AUTH_URL: BASE, CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 7).toString("base64"), CLAIRIERE_SUJET_SECRET: "temoin-sujet", CLAIRIERE_BILLET_SECRET: "temoin-billet", CLAIRIERE_AVIS_SECRET: "temoin-avis", CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1" }, stdio: ["ignore", log, log] })
let fini = false
const nettoyer = () => { if (fini) return; fini = true; try { site.kill("SIGTERM") } catch {} ; try { psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`) } catch {} }
process.on("exit", nettoyer)
for (let i = 0; i < 120; i++) { try { if ((await fetch(`${BASE}/inscription`)).status < 500) break } catch {} ; await pause(500) }

const nav = await chromium.launch()
const ctx = await nav.newContext({ viewport: { width: W, height: H } })
const p = await ctx.newPage()
const erreurs = []
p.on("pageerror", (e) => erreurs.push(String(e)))
p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
let n = 0
const capture = async (nom) => { await pause(700); await p.screenshot({ path: join(OUT, `${String(++n).padStart(2, "0")}-${nom}.png`) }) }
const adresse = () => { const u = new URL(p.url()); return u.pathname + u.search }
const EMAIL = `temoin.v3.${process.pid}@exemple.fr`
// /api/dev/courriels rend le plus récent d'abord (lireCourriels : ORDER BY id DESC) ; un code déjà servi ne compte pas.
const servis = new Set()
const code = async () => {
  for (let i = 0; i < 30; i++) {
    const r = await (await fetch(`${BASE}/api/dev/courriels?a=${encodeURIComponent(EMAIL)}`)).json()
    const m = JSON.stringify(r.courriels?.[0] ?? "").match(/\b(\d{6})\b/)
    if (m && !servis.has(m[1])) { servis.add(m[1]); return m[1] }
    await pause(500)
  }
  throw new Error("aucun code")
}
const ordi = W >= 1280
// Mon compte : « Se déconnecter » ouvre une confirmation (feuille_out), dont le bouton du même nom ferme la session.
const deconnecter = async () => {
  await p.locator("button.co-b:visible", { hasText: "Se déconnecter" }).first().click()
  await p.locator('[role="dialog"]:visible button', { hasText: "Se déconnecter" }).first().click()
  await capture("confirmation-deconnexion").catch(() => {})
}
try {
  // 1. Accueil, visiteur.
  await p.goto(`${BASE}/`); await p.locator("h1.salut:visible").first().waitFor(); await capture("accueil-visiteur")
  note(ordi ? await p.locator('.cq-ordi[data-version="3"] .r3').count() === 1 : true, "accueil visiteur : les trois cartes de la V3 à l'ordinateur")
  // 2. Inscription, depuis la barre latérale : l'invitation, puis le parcours.
  if (ordi) {
    await p.locator(".cq-ordi .side").getByText("Se connecter").first().click()
    await p.locator(".vi-creer").first().waitFor(); await capture("invitation")
    note((await p.locator(".vi-fond, [data-parcours] p").allInnerTexts()).join(" ").includes("compte gratuit"), "invitation : texte de la porte « visite »")
    await p.locator(".vi-creer").first().click()
  } else await p.goto(`${BASE}/inscription`)
  await p.waitForURL("**/inscription**"); await p.locator("#courriel").waitFor(); await capture("inscription")
  await p.locator("#courriel").fill(EMAIL); await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code**"); await capture("code")
  note((await p.locator("main").innerText()).includes(EMAIL), "code : « Envoyé à » l'adresse saisie")
  await p.getByLabel("Code à 6 chiffres").fill(await code())
  await p.waitForURL("**/bienvenue/naissance**"); await capture("naissance")
  await p.getByLabel(/Date de naissance/).fill("14032005")
  await p.waitForURL("**/bienvenue/classe**"); await pause(800); await capture("classe")
  await p.getByRole("button", { name: "Licence 2" }).click()
  await p.waitForURL("**/bienvenue/filiere**"); await pause(800); await capture("filiere")
  await p.getByRole("button", { name: "Droit", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom**"); await capture("prenom")
  await p.getByLabel("Votre prénom").fill("Camille"); await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres**"); await pause(1200); await capture("offres")
  const offres = await p.locator("body").innerText()
  note(!ordi || offres.includes("Pas encore en vente"), "offres Licence 2 : la carte Mon Master dit « Pas encore en vente »", ordi ? "" : "téléphone : comportement de main")
  // 3. Continuer gratuitement : retour au site.
  await p.locator('a.of-b:visible, button.of-b:visible').filter({ hasText: "Continuer gratuitement" }).first().click()
  await p.waitForURL((u) => !/offres|bienvenue|inscription/.test(u.pathname), { timeout: 15000 }); await pause(1500); await capture("retour-site")
  note(true, "sortie du parcours vers", adresse())
  const salut = await p.locator(ordi ? ".cq-ordi h1.salut" : ".cq-tel h1.salut").first().innerText().catch(() => "")
  note(salut.startsWith("Bonjour Camille"), "accueil connecté : le prénom du compte", salut.split("\n")[0])
  // 4. Offres puis Retour (décision 11) : arrivé du mur (seul cas où la flèche existe), elle ramène à la page d'origine.
  await p.goto(`${BASE}/offres?depuis=mur&retour=%2Fecheances`); await pause(1200); await capture("offres-depuis-mur")
  await p.locator("button.retour:visible").first().click()
  await p.waitForURL("**/echeances**", { timeout: 15000 }).catch(() => {}); await pause(1500); await capture("apres-retour")
  note(adresse().startsWith("/echeances"), "Retour des offres : la page d'origine", adresse())
  note(ordi ? (await p.locator('.cq-ordi [data-ecran="echeances"], .cq-ordi[data-ecran="echeances"]').count()) > 0 : true, "Échéances au style V3 à l'ordinateur")
  // 5. Mon compte, puis déconnexion.
  await p.goto(`${BASE}/compte`); await p.locator("button.co-b:visible", { hasText: "Se déconnecter" }).first().waitFor({ timeout: 15000 }); await pause(800); await capture("compte")
  note((await p.locator("body").innerText()).includes(EMAIL), "Mon compte : l'adresse du compte")
  await deconnecter()
  await p.waitForURL((u) => u.pathname === "/", { timeout: 15000 }).catch(() => {}); await pause(1500); await capture("deconnecte")
  const moi = await p.evaluate(async () => (await fetch("/api/v1/moi", { cache: "no-store" })).json())
  note(moi.connecte === false, "déconnecté : /api/v1/moi dit connecte=false", adresse())
  // 6. Connexion du même compte, depuis /connexion, puis Mon compte et déconnexion.
  await p.goto(`${BASE}/connexion?retour=%2Fcompte`); await p.locator("#courriel").fill(EMAIL); await capture("connexion")
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/connexion/code**"); await pause(600)
  await p.getByLabel("Code à 6 chiffres").fill(await code())
  await p.waitForURL("**/compte**", { timeout: 15000 }).catch(() => {}); await p.locator("button.co-b:visible", { hasText: "Se déconnecter" }).first().waitFor({ timeout: 15000 }).catch(() => {}); await capture("compte-apres-connexion")
  note(adresse().startsWith("/compte") && (await p.locator("body").innerText()).includes(EMAIL), "connexion : retour sur Mon compte, même compte", adresse())
  await deconnecter(); await pause(2000)
  const moi2 = await p.evaluate(async () => (await fetch("/api/v1/moi", { cache: "no-store" })).json())
  note(moi2.connecte === false, "seconde déconnexion")
} catch (e) {
  note(false, "parcours interrompu", `${e.message.split("\n")[0]} (adresse ${adresse()})`)
  await capture("interruption").catch(() => {})
}
note(erreurs.length === 0, "0 erreur console (relevé complet, sans filtre)", erreurs.slice(0, 4).join(" | "))
writeFileSync(join(OUT, "releve.json"), JSON.stringify({ taille: `${W}x${H}`, releve, erreurs }, null, 2))
await nav.close(); nettoyer()
console.log(`${releve.filter((r) => r.ok).length} sur ${releve.length}`)
process.exit(releve.every((r) => r.ok) ? 0 : 1)
