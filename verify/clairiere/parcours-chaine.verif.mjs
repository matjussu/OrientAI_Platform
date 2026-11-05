/**
 * LB sur le vrai serveur : Better Auth, PostgreSQL local, e-mail affiché sans envoi, dans Chromium, sur un build. Rien de payant.
 *   DATABASE_URL=... BASE=http://localhost:4421 node verify/clairiere/parcours-chaine.verif.mjs
 * Levier de falsification : SABOTAGE=suppression cherche un compte qui existe, le contrôle doit rougir. La suppression elle-même est falsifiée au serveur (L2).
 */
import { execFileSync } from "node:child_process"

import { chromium } from "@playwright/test"

const BASE = process.env.BASE || "http://localhost:4421"
const BASE_NOM = process.env.BASE_NOM || "clairiere_ecran"
const sql = (q) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", BASE_NOM, "-Atc", q], { encoding: "utf8" }).trim()
let echecs = 0
let total = 0
const check = (ok, nom) => {
  total++
  if (!ok) echecs++
  console.log(`${ok ? "OK  " : "FAIL"} ${nom}`)
}
const nav = await chromium.launch()
const ouvrir = async (device = { width: 390, height: 844 }) => {
  const ctx = await nav.newContext({ viewport: device })
  const page = await ctx.newPage()
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  return { ctx, page, erreurs }
}
const titre = (p, t) => p.locator("main h1").filter({ hasText: t }).waitFor({ timeout: 20000 })
const adresse = (n) => `lea.${process.pid}.${n}@exemple.fr`

async function lireCode(p, a) {
  for (let i = 0; i < 20; i++) {
    const r = await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(a)}`)
    if (r.ok()) {
      // Le sujet commence par le code (gabarits.ts) : le reste du corps porte des dates et des numéros.
      const m = (await r.json()).courriels?.[0]?.sujet?.match(/^(\d{6}) /)
      if (m) return m[1]
    }
    await p.waitForTimeout(300)
  }
  throw new Error(`aucun code pour ${a}`)
}
async function jusquAuCode(p, a, depart = "/inscription") {
  await p.goto(`${BASE}${depart}`)
  await p.locator("#courriel").fill(a)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL(/\/code/, { timeout: 20000 })
  await p.getByLabel("Code à 6 chiffres").fill(await lireCode(p, a))
}

// 1. Inscription complète, sur le vrai serveur.
const a1 = adresse(1)
{
  const { ctx, page: p, erreurs } = await ouvrir()
  await jusquAuCode(p, a1)
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  check(true, "1. un vrai code ouvre l'onboarding")
  await p.getByLabel(/Date de naissance/).fill("14032005")
  await p.waitForURL("**/bienvenue/classe", { timeout: 20000 })
  await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 })
  // Reprise après abandon : le serveur sait où on en est, même après un rechargement.
  await p.goto(`${BASE}/offres`)
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 })
  check(true, "1. rechargement au milieu : retour à l'étape manquante, dite par le serveur")
  await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom", { timeout: 20000 })
  await p.getByLabel("Votre prénom").fill("Léa")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres", { timeout: 20000 })
  await titre(p, "Bienvenue, Léa.")
  check(true, "1. le prénom clôt l'onboarding, les offres s'ouvrent")
  const moi = await (await p.request.get(`${BASE}/api/v1/moi`)).json()
  check(moi.connecte === true && moi.onboarding === null && moi.classe === "Terminale" && moi.voie === "Générale" && moi.prenom === "Léa" && moi.mineur === false, `1. /moi le confirme (${moi.classe}, ${moi.voie})`)
  check(!erreurs.length, `1. aucune erreur de page (${erreurs[0] ?? ""})`)
  await ctx.close()
}

// 2. Connexion d'un compte qui existe : pas d'onboarding, retour d'où l'on venait.
{
  const { ctx, page: p } = await ouvrir({ width: 1280, height: 860 })
  await jusquAuCode(p, a1, `/connexion?retour=${encodeURIComponent("/echeances")}`)
  await p.waitForURL("**/echeances", { timeout: 20000 })
  check(true, "2. connexion d'un compte connu : retour à l'écran d'origine, sans onboarding")
  await ctx.close()
}

// 3. Moins de 15 ans : compte supprimé, session révoquée.
const a3 = adresse(3)
{
  const { ctx, page: p } = await ouvrir()
  await jusquAuCode(p, a3)
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  const annee = new Date().getFullYear() - 10
  await p.getByLabel(/Date de naissance/).fill(`0101${annee}`)
  await p.waitForURL("**/bienvenue/refus", { timeout: 20000 })
  await titre(p, "Il faut avoir 15 ans")
  // Le levier cherche le compte du scénario 1, qui existe : le contrôle doit rougir. Il prouve qu'une ligne présente se voit.
  const cible = process.env.SABOTAGE === "suppression" ? a1 : a3
  const nb = Number(sql(`select count(*) from comptes where lower(email) = '${cible}'`))
  check(nb === 0, `3. compte supprimé en base (${nb} ligne)`)
  const moi = await (await p.request.get(`${BASE}/api/v1/moi`)).json()
  check(moi.connecte === false, "3. la session ne vaut plus rien")
  await p.getByRole("button", { name: "Compris" }).click()
  await p.waitForURL(`${BASE}/`, { timeout: 20000 })
  check(true, "3. Compris mène à l'accueil")
  await ctx.close()
}

// 4. Mauvais code, vrai refus du serveur.
{
  const { ctx, page: p } = await ouvrir()
  const a = adresse(4)
  await p.goto(`${BASE}/inscription`)
  await p.locator("#courriel").fill(a)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code", { timeout: 20000 })
  const vrai = await lireCode(p, a)
  await p.getByLabel("Code à 6 chiffres").fill(vrai === "000000" ? "111111" : "000000")
  await p.getByText("Ce code ne marche pas").waitFor({ timeout: 10000 })
  check(new URL(p.url()).pathname === "/inscription/code", "4. un mauvais code : on reste, le message s'affiche")
  await ctx.close()
}

await nav.close()
if (!total) throw new Error("aucun contrôle joué")
console.log(`${total - echecs} verts sur ${total}`)
process.exit(echecs ? 1 : 0)
