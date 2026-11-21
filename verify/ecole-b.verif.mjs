/**
 * Fiche d'école, variante B (ordre 2026-11-21-1625) : harness verify-kit sur les sorties RÉELLES de la route
 * (src/lib/api/__fixtures__/fiches_ecole_b.json, écrit par OrientIA docs/catalogue/v3b/fiche_ecole_b/fixtures_front.py).
 *
 * Ordinateur 1280 px et téléphone 390 x 844, Chromium seulement (WebKit fige WSL sur cette machine, 17/10) :
 * - les fiches des vecteurs (version 2, 14) : titre, étiquette de reconnaissance et tuiles du bandeau EXACTEMENT ceux de l'oracle du contrat
 *   (fiche_ecole_b_vecteurs.json, `affichage`) ; aucun « RNCP » lu hors des sources ; la fiche RNCP citée en source ;
 *   sections valeur, places, devenir présentes ; plus de section en phrases ;
 * - psup:25821 (sans couche 1) : pas de bandeau, la ligne « Pas encore de chiffres d'insertion » reste ;
 * - 0 erreur de page, 0 message d'erreur à la console ; aucun débordement horizontal au téléphone.
 * Levier VK_SANS_ECOLE=1 : la donnée perd son bloc `ecole` ; les contrôles de la variante B doivent ROUGIR.
 *
 *   BASE=http://localhost:4410 [CAPTURES=dossier] node verify/ecole-b.verif.mjs
 */
import { mkdirSync, readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./clairiere/etats-lot1.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const CAPTURES = process.env.CAPTURES || null
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })
const { check, done } = makeCheck()
const lire = (n) => JSON.parse(readFileSync(new URL(`../src/lib/api/__fixtures__/${n}`, import.meta.url), "utf8"))
const REPONSE = lire("fiches_ecole_b.json")
const TRAME = lire("trame_ecole_b.json")
const ORACLE = Object.fromEntries(lire("fiche_ecole_b_vecteurs.json").vecteurs.map((v) => [v.id, v.affichage]))
delete REPONSE._origine
delete TRAME._origine
if (process.env.VK_SANS_ECOLE) for (const f of REPONSE.fiches) delete f.ecole
const PUBLIQUE = "psup:25821"
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...TRAME },
  { type: "token", content: "Voici des écoles et une licence pour comparer.\n\nSources :\n" },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2w", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-ecole-b" },
]
const finies = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))

for (const vue of ["ordi", "tel"]) {
  const s = await launchPage({ device: vue === "ordi" ? { width: 1280, height: 800 } : { width: 390, height: 844 }, hasTouch: vue === "tel", navigateur: "chromium" })
  const p = s.page
  p.setDefaultTimeout(30000)
  const erreurs = []
  p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  p.on("pageerror", (e) => erreurs.push(`page : ${e}`))
  await fluxOuvert(p, TRAMES)
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Écoles de commerce" }) }))
  await p.route("**/api/v2/fiches**", (r) => {
    const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
    const fiches = REPONSE.fiches.filter((f) => ids.includes(f.id))
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)) }) })
  })
  const mise = vue === "ordi" ? ".cq-ordi" : ".cq-tel"
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(mise).getByLabel("Votre question").fill("Quelles écoles de commerce après le bac ?")
  await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  await p.locator(`${mise} a[href^="#fiche-"]`).first().waitFor()
  const fiche = p.locator(`${mise} .fiche`)

  for (const f of lire("fiches_ecole_b.json").fiches) {
    if (await fiche.count()) {
      await p.keyboard.press("Escape")
      await fiche.waitFor({ state: "detached" }).catch(() => {})
    }
    await p.locator(`${mise} a[href="#fiche-${f.id}"]`).click()
    await fiche.locator(".fiche-pied").waitFor()
    await finies(p)
    await p.mouse.move(0, 0)
    const titre = (await fiche.locator("h3").innerText()).trim()
    const texte = await fiche.evaluate((el) => {
      const c = el.cloneNode(true)
      c.querySelectorAll('[data-section="ecole-sources"]').forEach((n) => n.remove())
      return c.innerText
    })
    if (f.id === PUBLIQUE) {
      check((await fiche.locator('[data-section="ecole-bandeau"]').count()) === 0, `${vue} : ${f.id}, pas de bandeau`)
      check(texte.includes("Pas encore de chiffres d'insertion pour cette formation."), `${vue} : ${f.id}, la ligne d'absence reste`)
    } else {
      const o = ORACLE[f.id]
      const tuiles = await fiche.locator('[data-section="ecole-bandeau"] .fait').evaluateAll((ts) =>
        ts.map((t) => ({ valeur: t.querySelector("strong").textContent, libelle: t.querySelector("span").textContent })))
      check(titre === o.titre, `${vue} : ${f.id}, titre « ${titre} »`)
      check(JSON.stringify(tuiles) === JSON.stringify(o.bandeau), `${vue} : ${f.id}, bandeau ${tuiles.map((t) => t.valeur).join(" | ")}`)
      check(!/RNCP/.test(texte), `${vue} : ${f.id}, aucun « RNCP » hors des sources`)
      check(/fiche RNCP\d+/.test(await fiche.locator('[data-section="ecole-sources"]').innerText().catch(() => "")), `${vue} : ${f.id}, fiche RNCP citée en source`)
      check((await fiche.locator('[data-section="selon-ecole"]').count()) === 0 && (await fiche.locator('[data-section="ecole-devenir"]').count()) === 1,
        `${vue} : ${f.id}, sections de la variante B à la place des phrases`)
      check(!texte.includes("Pas encore de chiffres"), `${vue} : ${f.id}, pas de ligne d'absence d'insertion`)
      if (o.etiquette) check((await fiche.locator(".etiq").allInnerTexts()).some((t) => t.trim() === o.etiquette), `${vue} : ${f.id}, étiquette « ${o.etiquette} »`)
      check(!/Peu suivi|diplômés suivis|Code de l'éducation/.test(texte), `${vue} : ${f.id}, ni « Peu suivi », ni « suivis », ni référence juridique hors des sources`)
    }
    if (vue === "tel" && f.id !== PUBLIQUE) {
      // Contre-relecture C6 : une étiquette du bandeau tient en deux lignes au téléphone (mesure du rendu, pas des caractères).
      const lignes = await fiche.locator('[data-section="ecole-bandeau"] .fait > span').evaluateAll((ss) =>
        ss.map((x) => Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x).lineHeight || "15"))))
      check(Math.max(...lignes) <= 2, `tel : ${f.id}, étiquettes du bandeau sur ${Math.max(...lignes)} lignes au plus (${lignes.join(" ")})`)
    }
    if (vue === "tel") {
      const deborde = await fiche.evaluate((el) => el.querySelector(".fiche-corps2").scrollWidth - el.querySelector(".fiche-corps2").clientWidth)
      check(deborde <= 0, `tel : ${f.id}, aucun débordement horizontal (${deborde} px)`)
    }
    if (CAPTURES) {
      const nom = f.id.replace(":", "-")
      if (vue === "ordi") {
        const h = await fiche.evaluate((el) => {
          const c = el.querySelector(".fiche-corps2")
          return Math.ceil(el.getBoundingClientRect().top + el.scrollHeight - c.clientHeight + c.scrollHeight + 40)
        })
        await p.setViewportSize({ width: 1280, height: Math.max(800, h) })
        await finies(p)
        const vide = await fiche.evaluate((el) => {
          const c = el.querySelector(".fiche-corps2")
          return Math.floor(c.getBoundingClientRect().bottom - c.lastElementChild.getBoundingClientRect().bottom - 24)
        })
        if (vide > 0) await p.setViewportSize({ width: 1280, height: Math.max(800, h - vide) })
        await finies(p)
        await fiche.screenshot({ path: `${CAPTURES}/ordi-${nom}.png` })
        await p.setViewportSize({ width: 1280, height: 800 })
      } else {
        await p.screenshot({ path: `${CAPTURES}/tel-${nom}-haut.png` })
        // Relecture E2 : le bas de la fiche au téléphone n'était pas capturé ; les sections le sont maintenant.
        if (f.id !== PUBLIQUE) {
          for (const [section, suffixe] of [["ecole-valeur", "sections"], ["ecole-places", "places"], ["ecole-devenir", "devenir"]]) {
            await fiche.locator(`[data-section="${section}"]`).evaluate((el) => el.scrollIntoView({ block: "start" }))
            await finies(p)
            await p.screenshot({ path: `${CAPTURES}/tel-${nom}-${suffixe}.png` })
          }
          await fiche.locator(".fiche-corps2").evaluate((el) => { el.scrollTop = 0 })
        }
      }
    }
  }
  check(erreurs.length === 0, `${vue} : 0 erreur de page ni de console (${erreurs.slice(0, 2).join(" | ")})`)
  await s.close()
}
done()
