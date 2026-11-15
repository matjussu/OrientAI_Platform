/**
 * « Ce que Claire sait de vous », version A « une liste à lire » (ordre 2026-11-15-1137, choix de Matteo, Telegram 15452) : régression
 * visuelle (verify-kit, étape 3). Les gestes réels, sur la vraie base, sont dans verify/memoire.verif.mjs ; ici, le dessin, sur une vue fixe.
 *   - Téléphone (390 de large, assez haut pour la feuille entière) : au repos, et une ligne ouverte (le champ, Enregistrer, Retirer, Annuler).
 *   - Ordinateur (1280 de large) : au repos.
 * Tolérance 0 pixel, comme mobile-native.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4490 VK_SERVER='./node_modules/.bin/next start -p 4490' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs memoire-feuille
 * Levier de falsification SABOTAGE=decale : la première ligne de la feuille décalée d'un pixel ; chaque capture doit rougir.
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

// Classe et voie comme `/moi` les rend : le libellé rangé (`verify/memoire.verif.mjs:106` les écrit ainsi), pas un code.
const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "Camille", classe: "Terminale", voie: "Générale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true, memoire_allumee: true }
const LE = "2026-11-15T09:00:00.000Z"
const el = (valeur, libelle = String(valeur)) => ({ valeur, libelle, origine: "eleve", le: LE })
const VUE = {
  allumee: true,
  annee_differe: false,
  retenus: 8,
  recents: 2,
  rubriques: [
    { champ: "commune", rubrique: "Ville", liste: false, elements: [el("Paris")] },
    { champ: "moyenne", rubrique: "Votre moyenne", liste: false, elements: [el(14, "14 sur 20")] },
    { champ: "interets", rubrique: "Ce qui vous intéresse", liste: true, elements: [el("informatique"), el("jeux vidéo"), el("robotique")] },
    { champ: "voeux", rubrique: "Vos vœux", liste: true, elements: [el("BUT Informatique à Nantes")] },
    { champ: "projet", rubrique: "Votre projet", liste: false, elements: [el("développeur web")] },
  ],
  resumes: [{ id: "r1", le: "2026-11-12T18:00:00.000Z", texte: "Vous cherchiez un BUT informatique en alternance, à Paris ou à Nantes." }],
  changements: [
    { id: "c1", le: LE, champ: "a_eviter", rubrique: "Ce que vous voulez éviter", type: "retrait", valeur: null, avant: "la chimie", par: "compte", annulable: true },
    { id: "c2", le: LE, champ: "commune", rubrique: "Ville", type: "modif", valeur: "Paris", avant: "Lyon", par: "compte", annulable: true },
  ],
}
const TOLERANCE = { maxDiffPixels: 0 }
const decaler = (page) => process.env.SABOTAGE === "decale" && page.evaluate(() => { const b = [...document.querySelectorAll("[role=dialog] [data-cle]")].find((e) => e.checkVisibility()); if (b) b.style.transform = "translateX(1px)" })

async function ouvrir(page, viewport) {
  await page.setViewportSize(viewport)
  await page.clock.setFixedTime(new Date("2026-11-15T12:00:00+01:00"))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    const corps = u === "/api/v1/moi" ? MOI : u === "/api/v1/memoire" ? VUE : u === "/api/v1/retractation" ? { possible: false } : u === "/api/v1/paiement/etat" ? { etat: "" } : { ok: true }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corps) })
  })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/compte")
  await page.waitForSelector('html[data-coquille="prete"]')
  const cote = viewport.width < 768 ? ".cq-tel" : ".cq-ordi"
  await page.locator(cote).getByRole("button", { name: "Consulter et modifier" }).first().click()
  const f = page.locator(`${cote} [role=dialog]`).filter({ hasText: "Ce que Claire sait de vous" })
  await f.waitFor()
  return f
}

for (const [nom, w, h, geste] of [
  ["tel-repos", 390, 1500, null],
  ["tel-ligne-ouverte", 390, 1600, async (f) => {
    await f.getByRole("button", { name: "Modifier jeux vidéo" }).click()
    await f.getByRole("textbox", { name: "Ce qui vous intéresse : jeux vidéo" }).waitFor()
  }],
  ["ordi-repos", 1280, 1300, null],
]) {
  test(`memoire-feuille ${nom}`, async ({ page }) => {
    const f = await ouvrir(page, { width: w, height: h })
    if (geste) await geste(f)
    await decaler(page)
    await settle(page)
    await expect(f).toHaveScreenshot(`memoire-feuille-${nom}.png`, TOLERANCE)
  })
}
