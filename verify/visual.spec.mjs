/**
 * Regression visuelle quick wins confiance H0 (baselines commitees).
 * Les reponses backend sont mockees (hermetique, cf quickwins-h0.verif.mjs).
 * Lot 1b de la refonte Clairière : les tests qui pilotaient l'ancienne conversation sur « / » (encart crise,
 * avertissement de fidélité, formes du lot B) sont retirés avec elle ; la conversation est couverte par
 * verify/clairiere (conformité au seuil 0 contre l'atelier).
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

async function seedProfile(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "orientai_profile_v1",
      JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }),
    )
  })
}

test.use({ viewport: { width: 375, height: 812 } })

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
