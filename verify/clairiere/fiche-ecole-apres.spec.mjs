/**
 * B592 (ordre 2026-11-21-1155, recette de Matteo du 20/11 sur iPhone) : régression visuelle (verify-kit, étape 3) du bas de
 * la fiche au téléphone, là où se trouve le bloc « Après », sur trois fiches de la sortie réelle du back
 * (src/lib/api/__fixtures__/fiches_ecole_v3b.json, base 6c6761484548) :
 * - le bachelor de l'ESSEC (psup:26156), devenir des 596 diplômés dans la section de l'école : plus de ligne d'absence ;
 * - ASCENCIA en apprentissage (psup_app:48138), section d'école SANS devenir : plus de ligne d'absence non plus ;
 * - une fiche Parcoursup de Dauphine (psup:25821), sans section d'école ni chiffres : la ligne d'absence reste.
 * Témoin : les mêmes captures, jouées sur le build de main 960cdac5, doivent ROUGIR sur les deux premières et rester vertes
 * sur la troisième.
 *
 * Lancer depuis la racine du projet, après `next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4410 \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs fiche-ecole-apres
 */
import { readFileSync } from "node:fs"

import { test as base, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./etats-lot1.mjs"
import { finAnimations } from "./etats.mjs"

const lire = (n) => JSON.parse(readFileSync(new URL(`../../src/lib/api/__fixtures__/${n}`, import.meta.url), "utf8"))
const REPONSE = lire("fiches_ecole_v3b.json")
const TRAME = lire("trame_ecole_v3b.json")
delete REPONSE._origine
delete TRAME._origine
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...TRAME },
  { type: "token", content: "Voici des écoles et une licence pour comparer.\n\nSources :\n" },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2w", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-ecole" },
]

/** 0 erreur console et 0 exception de page, contrôlés après chaque test ; rien n'est écarté. */
const test = base.extend({
  page: async ({ page }, utiliser) => {
    const erreurs = []
    page.on("pageerror", (e) => erreurs.push(`exception : ${e.message}`))
    page.on("console", (m) => m.type() === "error" && erreurs.push(`console : ${m.text()}`))
    await utiliser(page)
    expect(erreurs, "0 erreur console").toEqual([])
  },
})

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true })

for (const [id, nom] of [["psup:26156", "bachelor-essec"], ["psup_app:48138", "ecole-sans-devenir"], ["psup:25821", "publique-sans-chiffres"]]) {
  test(`bas de la fiche au téléphone : ${nom}`, async ({ page }) => {
    await fluxOuvert(page, TRAMES)
    await page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Écoles de commerce" }) }))
    await page.route("**/api/v2/fiches**", (r) => {
      const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
      const fiches = REPONSE.fiches.filter((f) => ids.includes(f.id))
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)) }) })
    })
    await page.goto("/")
    await page.waitForSelector('html[data-coquille="prete"]')
    await page.locator(".cq-tel").getByLabel("Votre question").fill("Quelles écoles de commerce après le bac ?")
    await page.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).click()
    await page.waitForURL(/\/conversation\//)
    await page.locator(`.cq-tel a[href="#fiche-${id}"]`).click()
    const fiche = page.locator(".cq-tel .fiche")
    await fiche.locator(".fiche-pied").waitFor()
    await finAnimations(page)
    await fiche.locator(".fiche-corps2").evaluate((el) => { el.scrollTop = el.scrollHeight })
    await page.evaluate(() => document.activeElement?.blur())
    await settle(page)
    await finAnimations(page)
    await expect(fiche).toHaveScreenshot(`fiche-ecole-apres-390-${nom}.png`)
  })
}
