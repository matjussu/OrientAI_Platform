// Mineur en attente du parent, de bout en bout (ordre 2026-11-11-2130, casses 1 et 1 bis) : build de la branche, vrai PostgreSQL
// (clairiere-dev, base jetable, migrations jouées dont 0011), vraie authentification (code lu par /api/dev/courriels, aucun e-mail envoyé),
// rien chez Stripe. Un mineur envoie le lien, voit l'adresse masquée et la vraie fin, renvoie, change d'adresse, annule ; le parent ouvre
// chaque ancien lien et tombe sur l'écran du lien périmé.
// Lancer depuis le worktree (build fait avec CLAIRIERE_COMPTES=on) : node verify/clairiere/mineur-attente.verif.mjs <sortie> [LxH]
// Leviers (règle 9), passés au serveur : SABOTAGE=annulation_inerte (Annuler ne ferme rien), SABOTAGE=adresse_parent_en_clair (l'adresse
// sort entière). Chacun doit faire rougir ses contrôles.
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, openSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"

const OUT = process.argv[2]
const [W, H] = (process.argv[3] || "390x844").split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const NOM = `clairiere_mineur_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const PORT = 3243, BASE = `http://localhost:${PORT}`
const psql = (base, sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", base, "-Atc", sql], { stdio: "pipe", encoding: "utf8" }).trim()
const releve = []
const note = (ok, nom, detail = "") => { releve.push({ ok, nom, detail }); console.log(`${ok ? "OK  " : "FAIL"} ${nom}${detail ? " : " + detail : ""}`) }
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

psql("postgres", `CREATE DATABASE ${NOM}`)
execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
note(psql(NOM, "SELECT count(*) FROM _migrations WHERE nom = '0011_lien_parent_annule.sql'") === "1", "migration 0011 jouée sur la base jetable")
const log = openSync(join(OUT, "site.log"), "a")
const env = { ...process.env, DATABASE_URL: DB, BETTER_AUTH_SECRET: "temoin-mineur-better-auth-au-moins-32-octets", BETTER_AUTH_URL: BASE, CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 7).toString("base64"), CLAIRIERE_CLE_CODES: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_SUJET_SECRET: "temoin-sujet", CLAIRIERE_BILLET_SECRET: "temoin-billet", CLAIRIERE_AVIS_SECRET: "temoin-avis", CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1" }
if (process.env.SABOTAGE) env.CLAIRIERE_SABOTAGE_COMPTES = process.env.SABOTAGE
const site = spawn("./node_modules/.bin/next", ["start", "--port", String(PORT)], { env, stdio: ["ignore", log, log] })
let fini = false
const nettoyer = () => { if (fini) return; fini = true; try { site.kill("SIGTERM") } catch {} ; try { psql("postgres", `DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`) } catch {} }
process.on("exit", nettoyer)
for (let i = 0; i < 120; i++) { try { if ((await fetch(`${BASE}/inscription`)).status < 500) break } catch {} ; await pause(500) }

const nav = await chromium.launch()
// L'inscription se joue au téléphone, comme parcours-chaine.verif.mjs : à 1536, le clic sur « Terminale » n'avançait pas (12/11, animation
// d'entrée de la scène, hors du lot). La largeur demandée est posée avant Mon compte, où sont les gestes du lot.
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } })
const p = await ctx.newPage()
const erreurs = []
p.on("pageerror", (e) => erreurs.push(String(e)))
p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
const parent = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage()
let n = 0
const capture = async (page, nom) => { await pause(600); await page.screenshot({ path: join(OUT, `${String(++n).padStart(2, "0")}-${nom}.png`) }) }
const EMAIL = `lea.mineure.${process.pid}@exemple.fr`
const PARENT_1 = `papa.durand.${process.pid}@exemple.fr`
const PARENT_2 = `maman.durand.${process.pid}@exemple.fr`
const courriels = async (a) => (await (await fetch(`${BASE}/api/dev/courriels?a=${encodeURIComponent(a)}`)).json()).courriels ?? []
const servis = new Set()
const code = async () => {
  for (let i = 0; i < 30; i++) {
    const m = JSON.stringify((await courriels(EMAIL))[0] ?? "").match(/\b(\d{6})\b/)
    if (m && !servis.has(m[1])) { servis.add(m[1]); return m[1] }
    await pause(500)
  }
  throw new Error("aucun code")
}
/** Le lien du n-ième e-mail envoyé à `a` (1 : le premier). */
const lien = async (a, rang) => {
  for (let i = 0; i < 30; i++) {
    const c = await courriels(a)
    if (c.length >= rang) return c[c.length - rang].texte.match(/https?:\/\/\S*\/parent\/[A-Za-z0-9_-]+/)[0]
    await pause(500)
  }
  throw new Error(`pas de ${rang}e e-mail pour ${a}`)
}
const titreParent = async (url) => {
  await parent.goto(url)
  const h = parent.locator("main h1").first()
  await h.waitFor({ timeout: 20000 })
  await pause(400)
  return (await h.innerText()).trim()
}
const bandeau = () => p.locator(".co-avis:visible").filter({ hasText: "En attente de votre parent" })
const texteBandeau = async () => ((await bandeau().count()) ? (await bandeau().first().innerText()).replace(/\s+/g, " ") : "")
const jour = (d) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(d)
const masque = (a) => `${a[0]}•••@${a.split("@")[1]}`
const compte = async () => { await p.goto(`${BASE}/compte`); await p.locator(".co-page:visible").first().waitFor({ timeout: 30000 }); await pause(800) }

try {
  // 1. Un mineur s'inscrit et envoie le lien à son parent.
  await p.goto(`${BASE}/inscription`); await p.locator("#courriel").fill(EMAIL)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code**"); await p.getByLabel("Code à 6 chiffres").fill(await code())
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  await p.getByLabel(/Date de naissance/).fill(`1403${new Date().getFullYear() - 16}`)
  // Même chemin que parcours-chaine.verif.mjs (jusquAuxOffres) : Terminale, puis Générale.
  await p.waitForURL("**/bienvenue/classe", { timeout: 20000 }); await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 }); await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom", { timeout: 20000 })
  await p.getByLabel("Votre prénom").fill("Léa"); await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres", { timeout: 20000 })
  await p.getByRole("button", { name: "Choisir au mois" }).first().click()
  await p.waitForURL("**/offres/parent", { timeout: 20000 })
  await p.getByLabel("E-mail de votre parent").fill(PARENT_1); await p.getByRole("button", { name: "Envoyer le lien" }).click()
  await p.waitForURL("**/offres/parent/envoye", { timeout: 20000 })
  const envoyeLe = new Date()
  const lien1 = await lien(PARENT_1, 1)

  await p.setViewportSize({ width: W, height: H })
  // 2. Mon compte : l'adresse masquée, la vraie fin du lien ; jamais l'adresse en clair, ni à l'écran ni dans la page.
  await compte(); await capture(p, "compte-attente")
  const t1 = await texteBandeau()
  note(t1.includes(`Le lien est parti à ${masque(PARENT_1)}.`), "casse 1 : l'adresse masquée du vrai parent", t1.slice(0, 160))
  note(t1.includes(`Il reste valable jusqu'au ${jour(new Date(envoyeLe.getTime() + 7 * 864e5))}.`), "casse 1 : la vraie date de fin du lien")
  note(!t1.includes("parent@exemple.fr") && !t1.includes("7 jours"), "casse 1 : plus d'exemple écrit en dur")
  note(!(await p.content()).includes(PARENT_1), "casse 1 : l'adresse en clair n'est nulle part dans la page")
  note((await titreParent(lien1)) !== "Ce lien a expiré", "le premier lien est ouvert avant tout geste")

  // 3. Renvoyer : un nouveau lien à la même adresse, l'ancien ne marche plus.
  await bandeau().getByRole("button", { name: "Renvoyer" }).click()
  const lien2 = await lien(PARENT_1, 2)
  await pause(800); await capture(p, "compte-renvoye")
  note(lien2 !== lien1, "Renvoyer : un second e-mail, un autre lien, à la même adresse")
  note((await titreParent(lien1)) === "Ce lien a expiré", "Renvoyer : l'ancien lien mène à l'écran du lien périmé"); await capture(parent, "parent-ancien-lien")
  note((await titreParent(lien2)) !== "Ce lien a expiré", "Renvoyer : le nouveau lien est ouvert")

  // 4. Changer d'adresse : la saisie se rouvre ; l'envoi à la nouvelle adresse ferme le lien d'avant.
  await compte()
  await bandeau().getByRole("button", { name: "Changer d'adresse" }).click()
  await p.waitForURL("**/offres/parent**", { timeout: 20000 }); await capture(p, "changer-adresse-saisie")
  note((await titreParent(lien2)) !== "Ce lien a expiré", "Changer d'adresse : rien n'est fermé tant que rien n'est envoyé")
  await p.getByLabel("E-mail de votre parent").fill(PARENT_2); await p.getByRole("button", { name: "Envoyer le lien" }).click()
  await p.waitForURL(/\/offres\/parent\/envoye/, { timeout: 20000 }); await capture(p, "changer-adresse-envoye")
  const lien3 = await lien(PARENT_2, 1)
  note((await titreParent(lien2)) === "Ce lien a expiré", "Changer d'adresse : le lien à l'ancienne adresse est fermé")
  await compte(); await capture(p, "compte-nouvelle-adresse")
  note((await texteBandeau()).includes(`Le lien est parti à ${masque(PARENT_2)}.`), "Changer d'adresse : le bandeau montre la nouvelle adresse, masquée")

  // 5. Annuler la demande : le bandeau part, et ne revient pas à la visite suivante ; le lien ne marche plus.
  await bandeau().getByRole("button", { name: "Annuler la demande" }).click()
  await pause(1200); await capture(p, "compte-annule")
  note((await bandeau().count()) === 0, "Annuler : le bandeau part")
  await compte()
  note((await bandeau().count()) === 0, "Annuler : le bandeau ne revient pas au rechargement (avant le lot, il revenait)")
  note((await titreParent(lien3)) === "Ce lien a expiré", "Annuler : le lien envoyé au parent ne marche plus"); await capture(parent, "parent-lien-annule")
  note(psql(NOM, `SELECT string_agg(etat, ',' ORDER BY cree_le) FROM liens_parent`) === "annule,annule,annule", "en base : les trois liens annulés, aucun payé ni en attente")

  note(erreurs.length === 0, "0 erreur console", erreurs.slice(0, 3).join(" | "))
} catch (e) {
  note(false, "scénario interrompu", String(e).slice(0, 300))
  await capture(p, "interrompu").catch(() => {})
} finally {
  writeFileSync(join(OUT, "releve.json"), JSON.stringify({ largeur: W, sabotage: process.env.SABOTAGE ?? null, releve }, null, 1))
  await nav.close()
  nettoyer()
}
const ko = releve.filter((r) => !r.ok).length
console.log(`${releve.length - ko} verts sur ${releve.length}`)
process.exit(releve.length && !ko ? 0 : 1)
