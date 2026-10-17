/**
 * Le corps de la fiche 2.4 défile (lot2.css ; défaut trouvé par Claudette le 16/10 : contenu coupé, molette sans effet).
 * Ordinateur 1280 x 800 et téléphone 375 x 667, fiches du contrat C5 (jamais retapées) : pour la fiche qui dépasse le
 * plus, la molette, le clavier (Tab depuis Fermer, puis Page suivante) et, au téléphone, un vrai geste tactile
 * (Input.synthesizeScrollGesture de Chromium) font défiler le corps ; après défilement jusqu'en bas, le dernier élément
 * est entièrement visible dans le corps ; l'en-tête et la barre d'actions n'ont pas bougé. Une mesure sur une fiche qui
 * ne dépasse pas ne prouverait rien : le vecteur exige un dépassement.
 *
 * Levier VK_FICHE_DEFILE=hidden : remet le corps en overflow hidden (l'atelier) ; tout doit rougir.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/fiche-defile.verif.mjs
 */
import { readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { finAnimations } from "./etats.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const { check, done } = makeCheck()
const C5 = JSON.parse(readFileSync(new URL("../../docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json", import.meta.url), "utf8"))
const fiches = C5.vecteurs.map((v) => v.fiche)
const t = "2027-02-10T10:00:00.000Z"

async function ouvrir(p, vue, f) {
  const it = [{ id: f.id, ajoute_le: t, maj_le: t, instantane: { nom: f.nom, etablissement: f.etablissement, commune: f.commune, espace: f.espace, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine } }]
  await p.evaluate((x) => localStorage.setItem("orientai_possibilites_v1", JSON.stringify({ version: 1, items: x })), it)
  await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [f], inconnus: [] }) }))
  await p.goto(BASE + "/mes-possibilites")
  await p.waitForSelector('html[data-coquille="prete"]')
  const mise = vue === "ordi" ? ".cq-ordi" : ".cq-tel"
  await p.locator(vue === "ordi" ? `${mise} .frise-p button.barre` : `${mise} .ligne-p button`).first().click()
  await p.locator(`${mise} .fiche .fiche-pied`).waitFor()
  await p.locator(`${mise} .fiche .note-chiffres, ${mise} .fiche .f-vide`).first().waitFor({ state: "attached" })
  await p.evaluate(() => document.fonts.ready)
  // Ordinateur : la fiche entre depuis la droite (fiche-ouverture.css) ; mesurée avant la fin, son en-tête « bougeait »
  // pendant le défilement parce que toute la fiche glissait encore (17/10).
  await finAnimations(p)
  if (process.env.VK_FICHE_DEFILE === "hidden") await p.addStyleTag({ content: ".fiche-corps2{overflow:hidden!important}" })
  await p.unroute("**/api/v2/fiches**")
  return p.locator(`${mise} .fiche`)
}

for (const [vue, taille] of [["ordi", { width: 1280, height: 800 }], ["tel", { width: 375, height: 667 }]]) {
  const s = await launchPage({ device: taille, hasTouch: vue === "tel" })
  const p = s.page
  await p.goto(BASE + "/accessibilite")

  // Fiche du contrat qui dépasse le plus dans cette vue (mesuré, pas choisi à la main).
  let pire = null
  for (const f of fiches) {
    const fiche = await ouvrir(p, vue, f)
    const d = await fiche.locator(".fiche-corps2").evaluate((c) => c.lastElementChild.getBoundingClientRect().bottom - c.getBoundingClientRect().bottom)
    if (!pire || d > pire.d) pire = { f, d }
  }
  check(pire.d > 1, `${vue} : une fiche du contrat dépasse le corps (${pire.f.id}, ${Math.round(pire.d)} px) : la mesure porte sur un vrai dépassement`)

  const fiche = await ouvrir(p, vue, pire.f)
  const corps = fiche.locator(".fiche-corps2")
  const fixes = () => Promise.all([".fiche-tete", ".fiche-pied"].map((x) => fiche.locator(x).boundingBox()))
  const avant = await fixes()
  const haut = () => corps.evaluate((c) => c.scrollTop)
  const b = await corps.boundingBox()

  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await p.mouse.wheel(0, 300)
  await p.waitForFunction((sel) => document.querySelector(sel).scrollTop > 0, `${vue === "ordi" ? ".cq-ordi" : ".cq-tel"} .fiche .fiche-corps2`, { timeout: 2000 }).catch(() => {})
  check((await haut()) > 0, `${vue} : la molette fait défiler le corps (scrollTop ${await haut()})`)

  // Clavier : depuis le bouton Fermer (focus d'ouverture), Tab mène au corps, puis Page suivante le fait défiler.
  await corps.evaluate((c) => (c.scrollTop = 0))
  await fiche.getByRole("button", { name: "Fermer la fiche" }).focus()
  await p.keyboard.press("Tab")
  check(await corps.evaluate((c) => document.activeElement === c), `${vue} : au clavier, Tab depuis Fermer mène au corps de la fiche`)
  await p.keyboard.press("PageDown")
  await p.waitForFunction((sel) => document.querySelector(sel).scrollTop > 0, `${vue === "ordi" ? ".cq-ordi" : ".cq-tel"} .fiche .fiche-corps2`, { timeout: 2000 }).catch(() => {})
  check((await haut()) > 0, `${vue} : au clavier, Page suivante fait défiler le corps (scrollTop ${await haut()})`)

  if (vue === "tel") {
    await corps.evaluate((c) => (c.scrollTop = 0))
    const cdp = await p.context().newCDPSession(p)
    await cdp.send("Input.synthesizeScrollGesture", { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height * 0.7), yDistance: -250, gestureSourceType: "touch", speed: 800 })
    check((await haut()) > 0, `tel : un geste tactile fait défiler le corps (scrollTop ${await haut()})`)
  }

  // Jusqu'en bas par la molette seulement : un scrollTop posé par programme passe aussi en overflow hidden (mesuré le
  // 16/10 : ce contrôle restait vert sous le levier), il ne prouverait pas qu'un utilisateur atteint le bas.
  await corps.evaluate((c) => (c.scrollTop = 0))
  for (let i = 0, prec = -1; i < 30; i++) {
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await p.mouse.wheel(0, 400)
    await p.waitForTimeout(80)
    const h = await haut()
    if (h === prec) break
    prec = h
  }
  const manque = await corps.evaluate((c) => c.lastElementChild.getBoundingClientRect().bottom - c.getBoundingClientRect().bottom)
  check(manque <= 1, `${vue} : en bas du défilement, le dernier élément du corps est visible (dépassement restant ${Math.round(manque)} px)`)
  const apres = await fixes()
  check(JSON.stringify(apres) === JSON.stringify(avant), `${vue} : en-tête et barre d'actions n'ont pas bougé pendant le défilement`)
  check(s.consoleErrors.length === 0, `${vue} : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

done()
