/**
 * Réglages, page de `main` (Matteo 14370), sur le vrai serveur et le faux moteur : ce que la page dit à un compte connecté est vrai.
 *   DATABASE_URL=... BASE=http://localhost:4421 BASE_NOM=clairiere_chaine [SORTIE=dossier] node verify/clairiere/reglages-compte.verif.mjs
 * Levier : SABOTAGE=annuler ne confirme pas « Tout effacer » : le retour de la question ne prouverait rien, le contrôle doit rougir.
 */
import { execFileSync } from "node:child_process"
import { mkdirSync } from "node:fs"

import { chromium } from "@playwright/test"

const BASE = process.env.BASE || "http://localhost:4421"
const BASE_NOM = process.env.BASE_NOM || "clairiere_chaine"
const SORTIE = process.env.SORTIE
if (SORTIE) mkdirSync(SORTIE, { recursive: true })
const sql = (q) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", BASE_NOM, "-Atc", q], { encoding: "utf8" }).trim()
let total = 0
let rouges = 0
const check = (ok, nom) => {
  total++
  if (!ok) rouges++
  console.log(`${ok ? "OK  " : "FAIL"} ${nom}`)
}
const nav = await chromium.launch()
const a = `reglages.${process.pid}@exemple.fr`
const ctx = await nav.newContext({ viewport: { width: 1536, height: 695 } })
const p = await ctx.newPage()
p.setDefaultTimeout(30000)

async function lireCode() {
  for (let i = 0; i < 20; i++) {
    const r = await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(a)}`)
    if (r.ok()) {
      const m = (await r.json()).courriels?.[0]?.sujet?.match(/^(\d{6}) /)
      if (m) return m[1]
    }
    await p.waitForTimeout(300)
  }
  throw new Error("aucun code")
}
const voir = (nom) => (SORTIE ? p.screenshot({ path: `${SORTIE}/${nom}.png` }) : null)
const moi = async () => (await p.request.get(`${BASE}/api/v1/moi`)).json()
const zone = p.locator(".cq-ordi")
// Le titre de la barre n'est pas la question : on compte les liens de conversation, comme comptes-appareil-partage.verif.mjs.
const dansBarre = () => zone.locator('a[href^="/conversation/"]').count()

// Sans compte : la page de main.
await p.goto(`${BASE}/reglages`)
await zone.getByText("Vos questions, vos formations sauvegardées et vos réglages sont stockés sur votre appareil.").waitFor()
await p.waitForTimeout(800)
await voir("ordi-sans-compte")
check(true, "sans compte : la phrase de main")

// Un compte, une question.
await p.goto(`${BASE}/inscription`)
await p.locator("#courriel").fill(a)
await p.getByRole("button", { name: "Recevoir mon code" }).click()
await p.waitForURL(/\/code/)
await p.getByLabel("Code à 6 chiffres").fill(await lireCode())
await p.waitForURL("**/bienvenue/naissance")
await p.getByLabel(/Date de naissance/).fill(`1403${new Date().getFullYear() - 21}`)
await p.waitForURL("**/bienvenue/classe")
await p.getByRole("button", { name: "Terminale" }).click()
await p.waitForURL("**/bienvenue/filiere")
await p.getByRole("button", { name: "Générale", exact: true }).click()
await p.waitForURL("**/bienvenue/prenom")
await p.getByLabel("Votre prénom").fill("Léa")
await p.getByRole("button", { name: "Continuer" }).click()
await p.waitForURL("**/offres")
await p.goto(`${BASE}/`)
const Q = "Quelles licences de maths à Rennes ?"
await zone.getByLabel("Votre question").fill(Q)
await zone.getByRole("button", { name: "Envoyer" }).click()
await p.waitForURL(/\/conversation\//)
await zone.locator(".claire").first().waitFor()
await zone.getByRole("button", { name: "Envoyer" }).waitFor()
await p.waitForTimeout(1500)

// Connecté : mêmes blocs, phrase juste.
await p.goto(`${BASE}/reglages`)
await zone.getByText("Vos questions sont gardées sur votre compte.", { exact: false }).waitFor()
await p.waitForTimeout(800)
await voir("ordi-connecte")
check(await zone.getByText("VOTRE COMPTE", { exact: true }).count() === 0, "connecté : aucun bloc propre au compte")
// Contrôle du contrôle : la question se voit dans la barre, et elle est en base. Sans ça, « rien ne revient » plus bas ne prouverait rien.
const id = sql(`select id from comptes where lower(email) = '${a}'`)
const enBase = () => Number(sql(`select count(*) from conversations where compte_id = '${id}'`))
check((await dansBarre()) === 1, `contrôle : la question est dans la barre (${await dansBarre()})`)
check(enBase() === 1, `contrôle : la question est en base (${enBase()})`)
check(await zone.getByLabel("Prénom").inputValue() === "Léa", "connecté : le prénom vient du compte")

// Le prénom s'enregistre sur le compte.
await zone.getByLabel("Prénom").fill("Lou")
await zone.getByLabel("Prénom").blur()
await p.waitForTimeout(1200)
check((await moi()).prenom === "Lou", "connecté : le prénom est enregistré sur le compte")
await zone.getByRole("link", { name: /Lou/ }).first().waitFor()
check(true, "connecté : la barre latérale le montre, et ouvre Mon compte")

// « Vos questions restent sur votre compte » : on efface l'appareil, la question revient.
await zone.getByRole("button", { name: "Tout effacer sur cet appareil" }).click()
await zone.getByText("Vos questions et votre prénom restent sur votre compte.", { exact: false }).waitFor()
await voir("ordi-connecte-confirmation")
if (process.env.SABOTAGE !== "annuler") await zone.getByRole("button", { name: "Tout effacer", exact: true }).click()
await p.waitForTimeout(2500)

await p.goto(`${BASE}/reglages`)
await zone.getByText("Vos questions sont gardées", { exact: false }).waitFor()
await p.waitForTimeout(2500)
check(process.env.SABOTAGE !== "annuler" && (await dansBarre()) === 1 && enBase() === 1, "Tout effacer, connecté : la question revient du compte, comme la phrase le dit")

// Effacer l'historique : pas d'Annuler, et rien ne revient.
await zone.getByRole("button", { name: /Effacer l'historique/ }).click()
await zone.getByText("Historique effacé.").waitFor()
check(await zone.getByRole("button", { name: "Annuler" }).count() === 0, "Effacer l'historique, connecté : pas d'Annuler")
await p.waitForTimeout(1500)
check(enBase() === 0, "Effacer l'historique, connecté : plus rien en base")
await p.goto(`${BASE}/reglages`)
await p.waitForTimeout(2500)
check((await dansBarre()) === 0, "Effacer l'historique, connecté : rien ne revient au chargement")

// Téléphone : Mon compte s'ouvre depuis la ligne du menu.
await p.setViewportSize({ width: 390, height: 844 })
await p.goto(`${BASE}/reglages`)
const tel = p.locator(".cq-tel")
await tel.getByText("Vos questions sont gardées", { exact: false }).waitFor()
await p.waitForTimeout(800)
await voir("tel-connecte")
await tel.getByRole("button", { name: /menu/i }).first().click()
await p.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: /Mon compte/ }).click()
await p.waitForURL("**/compte")
check(true, "téléphone : Mon compte s'ouvre depuis le menu")

// Téléphone, sans compte.
const ctx2 = await nav.newContext({ viewport: { width: 390, height: 844 } })
const q = await ctx2.newPage()
await q.goto(`${BASE}/reglages`)
await q.locator(".cq-tel").getByText("Vos questions, vos formations", { exact: false }).waitFor()
await q.waitForTimeout(800)
if (SORTIE) await q.screenshot({ path: `${SORTIE}/tel-sans-compte.png` })
await q.locator(".cq-tel").getByRole("button", { name: /menu/i }).first().click()
await q.getByRole("navigation", { name: "Menu" }).getByRole("button", { name: /Se connecter/ }).waitFor()
check(true, "téléphone, sans compte : Se connecter dans le menu")
await nav.close()
if (!total) throw new Error("aucun contrôle joué")
console.log(`${total - rouges} verts sur ${total}`)
process.exit(rouges ? 1 : 0)
