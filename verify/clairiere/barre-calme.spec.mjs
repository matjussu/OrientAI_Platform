/**
 * Barre latérale « Calme » en vert et avatar Paysage (ordre 2026-11-10-2320) : régression visuelle (verify-kit, étape 3)
 * de la barre de l'ordinateur dans les quatre états de l'ordre, à 1536x695 et 1920x840, et du menu du téléphone à
 * 390x844. Les mesures (structure, contrastes, chevauchement, focus) sont dans barre-calme.verif.mjs ; ici, le dessin.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` (la carte du compte suit les droits) :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4492 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4492' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs barre-calme
 * Levier de falsification : SABOTAGE=pale remet le bouton Nouvelle question au vert pâle du prototype ; les captures de
 * l'ordinateur doivent rougir.
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "eleve@exemple.fr", prenom: "léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const VISITEUR = { ...MOI, connecte: false, prenom: null, email: null }
const conv = (id, titre, quand) => ({ id, title: titre, createdAt: quand, updatedAt: quand, messages: [{ id: `${id}u`, role: "user", content: titre, createdAt: quand }, { id: `${id}a`, role: "assistant", content: "Réponse.", createdAt: quand }] })
const HISTORIQUE = JSON.stringify({ version: 2, conversations: [
  conv("c1", "Licence ou BUT en informatique ?", "2026-11-10T08:40:00+01:00"),
  conv("c2", "Quelles prépas scientifiques à Rennes ?", "2026-11-10T07:15:00+01:00"),
  conv("c3", "Comment marchent les vœux Parcoursup ?", "2026-11-08T18:00:00+01:00"),
  conv("c4", "BTS SIO ou BUT informatique, lequel choisir ?", "2026-11-06T17:30:00+01:00"),
  conv("c5", "Bourse sur critères sociaux : qui y a droit ?", "2026-10-21T09:00:00+02:00"),
] })

async function ouvrir(page, viewport, moi, stockage, chemin = "/") {
  await page.setViewportSize(viewport)
  await page.clock.setFixedTime(new Date("2026-11-10T10:00:00+01:00"))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(u === "/api/v1/moi" ? moi : { ok: true }) })
  })
  if (stockage) await page.addInitScript((h) => localStorage.setItem("orientai_history_v2", h), stockage)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(chemin)
  await page.waitForSelector('html[data-coquille="prete"]')
  if (process.env.SABOTAGE === "pale") await page.addStyleTag({ content: ".cq-ordi .side .btn-nouvelle { background: #CFEBD9 !important }" })
}

const ETATS = [
  ["visiteur", VISITEUR, null, "/"],
  ["connecte-vide", MOI, null, "/"],
  ["connecte-historique", MOI, HISTORIQUE, "/"],
  ["reglages", MOI, HISTORIQUE, "/reglages"],
]
for (const [largeur, hauteur] of [[1536, 695], [1920, 840]]) {
  for (const [nom, moi, stockage, chemin] of ETATS) {
    test(`barre-calme ordi ${largeur} ${nom}`, async ({ page }) => {
      await ouvrir(page, { width: largeur, height: hauteur }, moi, stockage, chemin)
      const barre = page.locator(".cq-ordi .side")
      await settle(page)
      await expect(barre).toHaveScreenshot(`barre-calme-ordi-${largeur}-${nom}.png`)
    })
  }
}

for (const [nom, moi] of [["connecte", MOI], ["visiteur", VISITEUR]]) {
  test(`barre-calme tel menu ${nom}`, async ({ page }) => {
    await ouvrir(page, { width: 390, height: 844 }, moi, null)
    await page.locator(".cq-tel").getByRole("button", { name: /menu/i }).first().click()
    const feuille = page.locator(".mt-feuille")
    await feuille.waitFor()
    await settle(page)
    await expect(feuille).toHaveScreenshot(`barre-calme-tel-menu-${nom}.png`)
  })
}
