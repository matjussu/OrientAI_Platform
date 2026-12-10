/**
 * M1 sur la fiche (ordre 2026-12-05-1405) : régression visuelle (verify-kit, étape 3) et mesures du rendu réel.
 *
 * Données : réponses réelles de GET /v2/fiches de la prod (aucun appel de modèle), relevées le 05/12 :
 * 4 fiches témoins (`fiches_m1_prod_2026-12-05.json`) et 7 cas limites (`fiches_m1_limites_2026-12-05.json`). La
 * conversation est simulée dans la page (fluxOuvert, aucun tour payant) ; ses cartes pointent vers ces 11 fiches.
 *
 * Par fiche, au téléphone en 375 px :
 * - le texte des sections d'insertion et d'apprentissage est celui du moteur, à l'octet (rouge sur main 69214c0, qui ne
 *   lit pas ces champs : témoin) ;
 * - aucun « en emploi 12 mois après » sur une fiche InserSup qui porte ses phrases ;
 * - nombre de lignes rendues de chaque chaîne, écrit dans `M1_MESURES` (JSON) pour la comparaison à la sonde de la
 *   conception (OrientIA docs/verite/m1-phrases/lignes_375.json) ;
 * - 0 erreur console, 0 exception de page, rien n'est écarté.
 * Plus : les 4 fiches témoins à l'ordinateur, le badge à 1 et à 16 formations.
 *
 * M1 BTS (ordre 2026-12-10-1755) : 5 fiches de BTS (`fiches_m1_bts_contrat_2026-12-10.json`, relevé de prod du 10/12
 * plus les phrases du contrat de la PR moteur #394), à 1, 2 et 3 séries ; chaque série est vérifiée à l'octet, dans
 * l'ordre, et sa phrase en deux lignes au plus. Bobigny (`psup_app:46220`) y remplace son relevé du 05/12 (sans phrases).
 *
 * `M1_CAPTURES=<dossier>` écrit en plus les captures avant / après pour Matteo (même spec, jouée sur le build de main
 * puis sur celui de la branche, avec `M1_PHASE=avant|apres`) ; le texte n'y est pas exigé.
 *
 * Lancer depuis la racine du projet, après `next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4410 VK_SERVER='./node_modules/.bin/next start -p 4410' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs fiche-m1
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { test as base, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./etats-lot1.mjs"
import { finAnimations } from "./etats.mjs"

const lire = (n) => JSON.parse(readFileSync(new URL(`../../src/lib/api/__fixtures__/${n}`, import.meta.url), "utf8"))
const FICHES_IDS_05_12 = new Set([...lire("fiches_m1_prod_2026-12-05.json").fiches, ...lire("fiches_m1_limites_2026-12-05.json").fiches].map((f) => f.id))
const BTS = lire("fiches_m1_bts_contrat_2026-12-10.json").fiches
const FICHES = [...lire("fiches_m1_prod_2026-12-05.json").fiches, ...lire("fiches_m1_limites_2026-12-05.json").fiches]
  .map((f) => BTS.find((b) => b.id === f.id) ?? f)
  .concat(BTS.filter((b) => !FICHES_IDS_05_12.has(b.id)))
const TEMOINS = ["psup:2032", "mm:1801081AVB4N", "psup_app:46220", "mm:1402045MUZX6"]
/** Captures avant / après pour Matteo au téléphone : les témoins du 05/12, et pour M1 BTS Bobigny et Castres. */
const A_CAPTURER_TEL = [...TEMOINS, "psup:10270"]
const CAPTURES = process.env.M1_CAPTURES || null
const PHASE = process.env.M1_PHASE || "apres"
const MESURES = process.env.M1_MESURES || null
const TEMOIN_MAIN = PHASE === "avant"
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })

const CARTE = (f) => ({
  ...Object.fromEntries(["id", "espace", "nom", "specialite", "etablissement", "commune", "apprentissage", "lien", "type", "type_libelle", "domaine", "domaines"].map((k) => [k, f[k] ?? null])),
  selectivite: f.selectivite ?? null,
  chiffres: [],
})
const blocs = ["parcoursup", "monmaster"]
  .map((plateforme) => ({ plateforme, forme: "liste", groupe_par_etablissement: false, formations: FICHES.filter((f) => f.plateforme === plateforme).map(CARTE) }))
  .filter((b) => b.formations.length)
const trames = (fiches) => [
  { type: "sources", sources: [] },
  { type: "formations", blocs, tableaux_remplaces: [] },
  { type: "token", content: "Voici les formations dont tu m'as parlé.\n\nSources :\n" },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2x", secours: "aucun", court_circuit: false, aide: null, tour_id: "tour-m1",
    verification: { etapes: [], chiffres_verifies: 3, fiches, pages_procedure: 0, ouvrir: false } },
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

async function ouvrirConversation(page, coquille, fiches = 16) {
  await fluxOuvert(page, trames(fiches))
  await page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Après le diplôme" }) }))
  await page.route("**/api/v2/fiches**", (r) => {
    const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
    const fiches = FICHES.filter((f) => ids.includes(f.id))
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)), base_sha_fichier: "06178b961537" }) })
  })
  await page.goto("/")
  await page.waitForSelector('html[data-coquille="prete"]')
  await page.locator(coquille).getByLabel("Votre question").fill("Que deviennent les diplômés ?")
  await page.locator(coquille).getByRole("button", { name: "Envoyer" }).click()
  await page.waitForURL(/\/conversation\//)
}

async function ouvrirFiche(page, coquille, id) {
  await page.locator(`${coquille} a[href="#fiche-${id}"]`).first().click()
  const fiche = page.locator(`${coquille} .fiche`)
  await fiche.locator(".fiche-pied").waitFor()
  await finAnimations(page)
  return fiche
}

/** Texte rendu de chaque paragraphe et petit texte d'une section, et son nombre de lignes (hauteur / interligne). */
const relever = (fiche, sel) =>
  fiche.locator(sel).evaluateAll((els) =>
    els.flatMap((el) =>
      [...el.querySelectorAll("p, small")].map((x) => {
        const cs = getComputedStyle(x)
        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2
        return { texte: x.textContent, lignes: Math.round(x.getBoundingClientRect().height / lh), taille: cs.fontSize, largeur: Math.round(x.getBoundingClientRect().width) }
      }),
    ),
  )

const mesures = {}

test.describe("téléphone, 375 px", () => {
  test.use({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, hasTouch: true })
  for (const f of FICHES) {
    test(`fiche ${f.id}`, async ({ page }) => {
      await ouvrirConversation(page, ".cq-tel")
      const fiche = await ouvrirFiche(page, ".cq-tel", f.id)
      const ph = f.insertion?.phrases
      const series = ph ? [ph, ...(f.insertion.autres_phrases ?? [])] : []
      const ap = f.apprentissage_phrases
      const ins = await relever(fiche, '[data-section="insertion"] .f-phrases')
      const app = await relever(fiche, '[data-bloc="apprentissage"]')
      mesures[f.id] = { insertion: ins, apprentissage: app }
      if (!TEMOIN_MAIN) {
        expect(ins.map((x) => x.texte), "insertion à l'octet").toEqual(series.flatMap((s) => [s.phrase, s.precision, s.perimetre]).filter(Boolean))
        expect(app.map((x) => x.texte), "apprentissage à l'octet").toEqual(ap ? [ap.phrase, ap.note].filter(Boolean) : [])
        if (ph) expect(await fiche.textContent()).not.toContain("en emploi 12 mois après")
        // Une phrase principale tient en deux lignes au plus au téléphone (conception, section 6).
        for (const s of series) expect(ins.find((x) => x.texte === s.phrase).lignes, `phrase en deux lignes au plus : ${s.phrase}`).toBeLessThanOrEqual(2)
        expect(await fiche.locator('[data-section="insertion"] .f-phrases').count(), "un bloc par série").toBe(series.length)
      }
      // Bloc visé à l'écran : insertion, ou ADMISSION pour l'apprentissage, sauf quand l'insertion a plusieurs séries
      // (M1 BTS : la capture doit les montrer toutes). Visé par son titre, présent sur main comme sur la branche.
      const cible = fiche.locator(".f-section").filter({ has: page.locator("h4", { hasText: ap && series.length < 2 ? /^ADMISSION/ : /^APRÈS/ }) }).last()
      if (await cible.count()) await cible.scrollIntoViewIfNeeded()
      await page.evaluate(() => document.activeElement?.blur())
      await settle(page)
      await finAnimations(page)
      const nom = f.id.replace(/[:]/g, "-")
      if (CAPTURES && A_CAPTURER_TEL.includes(f.id)) await fiche.screenshot({ path: join(CAPTURES, `${PHASE}-tel-${nom}.png`) })
      if (!TEMOIN_MAIN) await expect(fiche).toHaveScreenshot(`fiche-m1-375-${nom}.png`)
    })
  }
  test("badge à 1 formation", async ({ page }) => {
    await ouvrirConversation(page, ".cq-tel", 1)
    const b = page.locator(".cq-tel button.verifie").first()
    await b.waitFor()
    if (!TEMOIN_MAIN) await expect(b).toHaveText("D'après les données officielles de la formation citée")
    await settle(page)
    if (CAPTURES) await b.screenshot({ path: join(CAPTURES, `${PHASE}-tel-badge-1.png`) })
    if (!TEMOIN_MAIN) await expect(b).toHaveScreenshot("fiche-m1-375-badge-1.png")
  })
  test("badge à 16 formations", async ({ page }) => {
    await ouvrirConversation(page, ".cq-tel", 16)
    const b = page.locator(".cq-tel button.verifie").first()
    await b.waitFor()
    if (!TEMOIN_MAIN) await expect(b).toHaveText("D'après les données officielles des 16 formations citées")
    await settle(page)
    if (CAPTURES) await b.screenshot({ path: join(CAPTURES, `${PHASE}-tel-badge-16.png`) })
    if (!TEMOIN_MAIN) await expect(b).toHaveScreenshot("fiche-m1-375-badge-16.png")
  })
})

test.describe("ordinateur", () => {
  test.use({ viewport: { width: 1440, height: 900 } })
  for (const id of TEMOINS) {
    test(`fiche ${id}`, async ({ page }) => {
      await ouvrirConversation(page, ".cq-ordi")
      const fiche = await ouvrirFiche(page, ".cq-ordi", id)
      const f = FICHES.find((x) => x.id === id)
      const cible = fiche.locator(".f-section").filter({ has: page.locator("h4", { hasText: f.apprentissage_phrases ? /^ADMISSION/ : /^APRÈS/ }) }).last()
      if (await cible.count()) await cible.scrollIntoViewIfNeeded()
      await page.evaluate(() => document.activeElement?.blur())
      await settle(page)
      await finAnimations(page)
      const nom = id.replace(/[:]/g, "-")
      if (CAPTURES) await fiche.screenshot({ path: join(CAPTURES, `${PHASE}-ordi-${nom}.png`) })
      if (!TEMOIN_MAIN) await expect(fiche).toHaveScreenshot(`fiche-m1-ordi-${nom}.png`)
    })
  }
})

test.afterAll(() => {
  if (MESURES) writeFileSync(MESURES, JSON.stringify(mesures, null, 1))
})
