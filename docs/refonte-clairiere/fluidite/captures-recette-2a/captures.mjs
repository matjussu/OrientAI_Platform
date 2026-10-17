// Captures avant / après de la recette 2a (ordre 2026-10-17-1220), WebKit, 390 x 844, DPR 2.
// BASE=<serveur> SORTIE=<dossier> node captures.mjs   (lancé depuis la racine du worktree, pour les états)
import { launchPage, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const RACINE = process.env.RACINE || process.cwd()
const { ETATS: E3 } = await import(RACINE + "/verify/clairiere/etats-lot3.mjs")
const { ETATS: E1 } = await import(RACINE + "/verify/clairiere/etats-lot1.mjs")
const BASE = process.env.BASE || "http://localhost:4410"
const SORTIE = process.env.SORTIE
mkdirSync(SORTIE, { recursive: true })

const CAS = [
  ["rdv-menu", E3["Rdv-4-equipe-tel.dc.html"], true],
  ["echeances-menu", E3["Ech-1-annee-tel.dc.html"], true],
  ["accueil", E1["Home-2-retour-tel.dc.html"], false],
  ["accueil-menu", E1["Home-2-retour-tel.dc.html"], true],
]
const canevasDe = {}
for (const [nom, etat, avecMenu] of CAS) {
  const s = await launchPage({ navigateur: "webkit", device: { width: 390, height: 844, deviceScaleFactor: 2 }, hasTouch: true })
  const p = s.page
  await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
  await p.clock.setFixedTime(new Date(etat.jour))
  const st = await etat.stockage(p)
  await p.goto(BASE + "/accessibilite")
  await p.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v)) }, st)
  await p.goto(BASE + etat.route)
  await p.waitForSelector('html[data-coquille="prete"]')
  if (etat.geste) await etat.geste(p)
  await settle(p)
  if (avecMenu) {
    await p.locator('.cq-tel button[aria-label="Menu"]').filter({ visible: true }).first().click()
    await p.getByRole("navigation", { name: "Menu" }).waitFor()
    await p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity))
  }
  canevasDe[nom] = await p.evaluate(() => {
    const h = getComputedStyle(document.documentElement).backgroundColor
    return h === "rgba(0, 0, 0, 0)" ? getComputedStyle(document.body).backgroundColor : h
  })
  await p.screenshot({ path: `${SORTIE}/${nom}.png` })
  await s.close()
}
writeFileSync(`${SORTIE}/canevas.json`, JSON.stringify(canevasDe, null, 2))
console.log(canevasDe)
