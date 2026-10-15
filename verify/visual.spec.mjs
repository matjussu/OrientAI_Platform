/**
 * Regression visuelle quick wins confiance H0 (baselines commitees).
 * Les reponses backend sont mockees (hermetique, cf quickwins-h0.verif.mjs).
 *
 * Lancer depuis la racine du projet (apres build) :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4321 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4321' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs
 */
import { readFileSync } from "node:fs"

import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const CRISIS_TEXT = `Je perçois dans ton message une **détresse importante**. Avant tout, ta sécurité et ton bien-être passent avant les questions d'orientation.\n\n**Numéros d'écoute gratuits et anonymes** :\n\n- **3114** — Numéro national de **prévention du suicide** (24h/24, gratuit, confidentiel, professionnels formés)\n- **3919** — Violences faites aux femmes (24h/24, gratuit, anonyme)\n- **119** — Enfance en danger / maltraitance (24h/24)\n- **3018** — Harcèlement scolaire et cyberharcèlement (7j/7, 9h-23h)\n- **09 72 39 40 50** — SOS Amitié, écoute généraliste (anxiété, isolement, 24h/24)\n- **15** — SAMU si urgence vitale immédiate`

async function seedProfile(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "orientai_profile_v1",
      JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }),
    )
  })
}

function sseBody(text, faithfulness) {
  const events = [
    { type: "sources", sources: [] },
    { type: "token", content: text },
    { type: "faithfulness", ...faithfulness },
    { type: "done", latency_ms: 42 },
  ]
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")
}

async function ask(page, question) {
  const input = page.getByRole("textbox", { name: /votre question/i })
  await input.fill(question)
  await input.press("Enter")
}

test.use({ viewport: { width: 375, height: 812 } })

test("encart crise mobile", async ({ page }) => {
  await seedProfile(page)
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: sseBody(CRISIS_TEXT, { score: 1.0, verdict: "FIDELE" }),
    }),
  )
  await page.goto("/")
  await settle(page)
  await ask(page, "je n'en peux plus")
  await page
    .getByRole("note", { name: /soutien immédiat/i })
    .waitFor({ state: "visible", timeout: 15000 })
  await settle(page)
  await expect(
    page.getByRole("note", { name: /soutien immédiat/i }),
  ).toHaveScreenshot("crise-encart.png")
})

test("faithfulness warning sous seuil", async ({ page }) => {
  await seedProfile(page)
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: sseBody(
        "Pour devenir infirmier, la voie principale est l'**IFSI** via Parcoursup.",
        { score: 0.88, verdict: "FIDELE" },
      ),
    }),
  )
  await page.goto("/")
  await settle(page)
  await ask(page, "comment devenir infirmier ?")
  await page
    .getByRole("note", { name: /avertissement sur la fidélité/i })
    .waitFor({ state: "visible", timeout: 15000 })
  await settle(page)
  await expect(
    page.getByRole("note", { name: /avertissement sur la fidélité/i }),
  ).toHaveScreenshot("faithfulness-warning.png")
})

test("consentement resume conseiller", async ({ page }) => {
  await seedProfile(page)
  await page.addInitScript(() => {
    localStorage.setItem(
      "orientai_history_v2",
      JSON.stringify({
        version: 2,
        conversations: [
          {
            id: "conv-verif-1",
            title: "Prépa ou BUT info ?",
            messages: [
              {
                id: "m1",
                role: "user",
                content: "Je suis en terminale, j'hésite entre prépa et BUT info",
                createdAt: "2026-07-10T10:00:00.000Z",
              },
              {
                id: "m2",
                role: "assistant",
                content: "Les deux voies ont des profils différents...",
                createdAt: "2026-07-10T10:00:30.000Z",
              },
            ],
            createdAt: "2026-07-10T10:00:00.000Z",
            updatedAt: "2026-07-10T10:05:00.000Z",
          },
        ],
      }),
    )
  })
  await page.goto("/rendez-vous")
  await settle(page)
  const btn = page.getByRole("button", { name: /j'accepte, générer le résumé/i })
  await btn.waitFor({ state: "visible", timeout: 15000 })
  await settle(page)
  await expect(
    btn.locator("xpath=ancestor::div[contains(@class,'rounded-[12px]')][1]"),
  ).toHaveScreenshot("consentement-resume.png")
})

// ─────────────────────────── Lot B « forme » (OrientIA ordre 2026-10-01-1750) ───────────────────────────
// Trames réelles du palier 0 (v2f), rejouées par la route du back : src/lib/api/__fixtures__/trames_palier0_v2f.jsonl.
// Baselines générées avec --update-snapshots=missing, jamais par une mise à jour de toute la suite.
const TOURS_FORME = readFileSync(new URL("../src/lib/api/__fixtures__/trames_palier0_v2f.jsonl", import.meta.url), "utf-8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))

async function jouerTour(page, id, turn, largeur) {
  if (largeur) await page.setViewportSize(Array.isArray(largeur) ? { width: largeur[0], height: largeur[1] } : { width: largeur, height: 900 })
  const t = TOURS_FORME.find((x) => x.id === id && x.turn === turn)
  await seedProfile(page)
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: t.trames.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""),
    }),
  )
  await page.goto("/")
  await settle(page)
  await ask(page, t.question)
  const article = page.getByRole("article", { name: "Réponse de Claire" }).last()
  await article.getByTestId("formations").waitFor({ state: "visible", timeout: 15000 })
  await settle(page)
  return article
}

for (const [nom, id, turn, largeur] of [
  ["forme-liste-mobile", "F-R16", 0, null],
  ["forme-fiche-mobile", "F-HSAN-21", 0, null],
  // Tableau de 13 lignes : fenêtre haute, pour que la capture d'élément ne soit pas recollée sous l'en-tête fixe.
  ["forme-tableau-mobile", "G5-08", 1, [375, 2600]],
  ["forme-deux-plateformes-desktop", "V-INF-01", 0, 1280],
  ["forme-tableau-desktop", "G5-08", 1, 1280],
]) {
  test(`forme ${nom}`, async ({ page }) => {
    const article = await jouerTour(page, id, turn, largeur)
    await expect(article.getByTestId("formations")).toHaveScreenshot(`${nom}.png`)
  })
}

test("forme verifie ouvert sur absence", async ({ page }) => {
  const article = await jouerTour(page, "G5-08", 2, null)
  await expect(article.getByTestId("verifie")).toHaveScreenshot("forme-verifie-absence-mobile.png")
})

// ─────────────── Marche M2 des domaines : frise par domaine principal (OrientIA contrat du panneau, 17) ───────────────
const CAS_DOMAINES = JSON.parse(readFileSync(new URL("../src/lib/api/__fixtures__/fiches_domaines_cas.json", import.meta.url), "utf-8"))

function instantaneDomaines(f) {
  const vs = (c) => (c ? { valeur: c.valeur, session: c.session } : null)
  const p = f.rubriques.places
  return {
    nom: f.nom, specialite: f.specialite, etablissement: f.etablissement, commune: f.commune, espace: f.espace,
    apprentissage: f.apprentissage, lien: f.lien, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine,
    domaines: f.domaines ?? null, taux_acces: vs(f.rubriques.taux_acces), places: p ? { ...vs(p), libelle: p.libelle } : null,
  }
}

for (const [nom, largeur] of [["domaines-frise-desktop", 1280], ["domaines-frise-mobile", 390]]) {
  test(nom, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: largeur > 600 ? 1300 : 2400 })
    const stock = JSON.stringify({
      version: 1,
      items: CAS_DOMAINES.fiches.map((f) => ({ id: f.id, ajoute_le: "2026-10-03T09:00:00Z", maj_le: "2026-10-03T09:00:00Z", instantane: instantaneDomaines(f) })),
    })
    await page.addInitScript((s) => {
      localStorage.setItem("orientai_profile_v1", JSON.stringify({ version: 1, profile: { firstName: "Frise", audience: "lyceen" } }))
      localStorage.setItem("orientai_possibilites_v1", s)
    }, stock)
    await page.route("**/api/v2/fiches**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAS_DOMAINES) }))
    await page.goto("/mes-possibilites")
    await page.getByRole("heading", { level: 2, name: /^Arts, design et image/ }).waitFor()
    await settle(page)
    await expect(page.locator("main")).toHaveScreenshot(`${nom}.png`)
  })
}
