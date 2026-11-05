/**
 * Oracle à l'oeil (consigne de Matteo 14300) : les états importants du parcours réel à côté de l'atelier, mouvement réduit, écrits en planches.
 * Vrai serveur, faux moteur, Stripe de test. Ne compare rien au pixel.
 *   BASE=http://localhost:4421 SORTIE=docs/refonte-clairiere/captures-comptes node verify/clairiere/parcours-planche.mjs
 */
import { mkdirSync } from "node:fs"
import { join } from "node:path"

import { chromium } from "@playwright/test"

import { routerAtelier, urlAtelier } from "./parcours-reference.mjs"

const BASE = process.env.BASE || "http://localhost:4421"
const SORTIE = process.env.SORTIE || "docs/refonte-clairiere/captures-comptes"
mkdirSync(SORTIE, { recursive: true })
const nav = await chromium.launch()

async function atelier(ecran, w, h) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" })
  const p = await c.newPage()
  await routerAtelier(p)
  await p.goto(urlAtelier(ecran))
  await p.waitForTimeout(1200)
  await p.screenshot({ path: join(SORTIE, `${ecran}.atelier.png`) })
  await c.close()
}
const code = async (p, a) => {
  for (let i = 0; i < 20; i++) {
    const m = (await (await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(a)}`)).json()).courriels?.[0]?.sujet?.match(/^(\d{6}) /)
    if (m) return m[1]
    await p.waitForTimeout(300)
  }
  throw new Error("aucun code")
}

for (const [cote, w, h, zone] of [["tel", 390, 844, ".cq-tel"], ["ordi", 1280, 860, ".cq-ordi"]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" })
  const p = await ctx.newPage()
  const site = (nom) => p.screenshot({ path: join(SORTIE, `${nom}-${cote}.site.png`) })
  const barre = () => p.locator(zone).getByLabel("Votre question")
  const envoi = () => p.locator(zone).getByRole("button", { name: "Envoyer" })
  // Sans compte : la question, puis l'invitation.
  await p.goto(`${BASE}/`)
  await barre().fill("Quelles licences de maths à Rennes ?")
  await envoi().click()
  await p.waitForURL(/conversation/)
  await envoi().waitFor({ timeout: 30000 })
  await p.waitForTimeout(800)
  await site("I13-1")
  await barre().fill("Comment je demande une bourse Crous ?")
  await envoi().click()
  await p.getByRole("dialog", { name: "Inscrivez-vous" }).waitFor({ timeout: 30000 })
  await p.waitForTimeout(800)
  await site("I13-2")
  // Compte, onboarding, offres.
  const a = `planche.${process.pid}.${cote}@exemple.fr`
  await p.getByRole("button", { name: "Créez votre compte gratuitement" }).click()
  await p.waitForURL("**/inscription?*")
  await p.locator("#courriel").waitFor()
  await p.waitForTimeout(600)
  await site("I13-3")
  await p.locator("#courriel").fill(a)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code*")
  await p.waitForTimeout(600)
  await site("I13-5")
  await p.getByLabel("Code à 6 chiffres").fill(await code(p, a))
  await p.waitForURL("**/bienvenue/naissance*")
  await p.waitForTimeout(600)
  await site("I9-1")
  await p.getByLabel(/Date de naissance/).fill("14032005")
  await p.waitForURL("**/bienvenue/classe*")
  await p.waitForTimeout(600)
  await site("I9-2")
  await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere*")
  await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom*")
  await p.getByLabel("Votre prénom").fill("Léa")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres*")
  await p.waitForTimeout(900)
  await site("I9-5")
  await p.goto(`${BASE}/`)
  // Quatre questions de plus jusqu'au mur.
  await barre().fill("Question numéro une sur les licences ?")
  await envoi().click()
  await p.waitForURL(/conversation/)
  await envoi().waitFor({ timeout: 30000 })
  for (const n of ["deux", "trois", "quatre", "cinq"]) {
    await barre().fill(`Question numéro ${n} sur les licences ?`)
    await envoi().click()
    await p.waitForTimeout(800)
    await envoi().waitFor({ timeout: 30000 })
  }
  await p.waitForTimeout(1500)
  await site("I11-2")
  await barre().fill("Comment je demande une bourse Crous ?")
  await envoi().click()
  await p.locator(`${zone} .mu-barre[data-mur="oui"]`).waitFor({ timeout: 30000 })
  await p.waitForTimeout(1000)
  await site("I11-3")
  await p.goto(`${BASE}/compte`)
  await p.locator(`${zone} .co-page`).waitFor({ timeout: 20000 })
  await p.waitForTimeout(800)
  await site("Compte-1")
  await p.goto(`${BASE}/reglages`)
  await p.waitForTimeout(1500)
  await site("Reg-1")
  await p.goto(`${BASE}/rendez-vous`)
  await p.waitForTimeout(1500)
  await site("I15-23")
  await ctx.close()
  for (const e of ["I13-1", "I13-2", "I13-3", "I13-5", "I9-1", "I9-2", "I9-5", "I11-2", "I11-3", "Compte-1", "I15-23"]) await atelier(`${e}-${cote}`, w, h)
}
await nav.close()
console.log("planches écrites dans", SORTIE)
