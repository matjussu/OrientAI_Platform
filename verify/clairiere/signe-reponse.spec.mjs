/**
 * La réponse ne se perd plus, lot S3 (ordre 2026-11-16-1105 ; contrat docs/reponse-retrouvee/CONTRACT.md, 7.4 et 7.7) : régression
 * visuelle (verify-kit) des états nouveaux. Le signe dans « Vos questions » pendant que Claire répond (point qui respire) et après
 * (« Nouvelle réponse »), le point sur le menu du téléphone et sa carte, et les deux lignes neuves sous la question.
 *
 * Le moteur est simulé par les routes du relais : un flux qui ne répond jamais (Claire répond encore), un flux qui répond après 1,5 s
 * (la réponse arrive pendant que l'élève est sur Échéances), une reprise qui rend 404 ou que le réseau coupe. Build avec la reprise :
 *   CLAIRIERE_COMPTES=on CLAIRIERE_REPRISE=on next build, puis
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4493 VK_SERVER='./node_modules/.bin/next start -p 4493' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test --config ~/projets/.claude/verify-kit/visual.config.mjs signe-reponse
 * Leviers : SABOTAGE=sans_signe retire les points (feuille de style) : les captures des signes doivent rougir ; SABOTAGE=console pose
 * une erreur console dans chaque page : tous les tests doivent rougir.
 */
import { test as base, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

/**
 * 0 erreur console et 0 exception de page, contrôlés après chaque test. Seule exception, nommée : les échecs VOULUS de la reprise
 * (404 et coupure simulés par ces tests eux-mêmes), que le navigateur journalise en « Failed to load resource ». Rien d'autre n'est écarté.
 */
const test = base.extend({
  page: async ({ page }, utiliser) => {
    const erreurs = []
    page.on("pageerror", (e) => erreurs.push(`exception : ${e.message}`))
    page.on("console", (m) => {
      if (m.type() !== "error") return
      const voulue = m.text().startsWith("Failed to load resource") && m.location().url.includes("/api/v1/ask/reprise")
      if (!voulue) erreurs.push(`console : ${m.text()} (${m.location().url})`)
    })
    // Levier : SABOTAGE=console pose une erreur dans chaque page ; ce contrôle doit rougir.
    if (process.env.SABOTAGE === "console") await page.addInitScript(() => console.error("levier de falsification"))
    await utiliser(page)
    expect(erreurs, "0 erreur console hors échecs voulus de la reprise").toEqual([])
  },
})

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "eleve@exemple.fr", prenom: "léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const QUESTION = "Quelles licences d'informatique près de Lille ?"
const trame = (o) => `data: ${JSON.stringify(o)}\n\n`
const FLUX = [
  trame({ type: "etape", texte: "Je cherche les formations", n: 1 }),
  trame({ type: "etape_fin", n: 1, texte: "" }),
  trame({ type: "sources", sources: [] }),
  trame({ type: "token", content: "Trois licences d'informatique sont proposées près de Lille." }),
  trame({ type: "done", latency_ms: 1500, conversation_id: "c", tour_id: "tourSigneReponse0001" }),
].join("")
const t = "2026-11-10T08:40:00+01:00"
/** Une question en attente rangée avec la clé de son tour : la page ouvre une reprise dès le chargement. */
const EN_ATTENTE = JSON.stringify({ version: 2, conversations: [{ id: "conv-attente-0001", title: "Conversation", createdAt: t, updatedAt: t, messages: [{ id: "q1", role: "user", content: QUESTION, createdAt: t, tour_cle: "cleSigneReponse0001" }] }] })

/** `flux` : `pend` (jamais de réponse) ou `differe` (réponse après 1,5 s). `reprise` : `introuvable` (question rendue), `perdue` (décompte inconnu) ou `reseau`. */
async function ouvrir(page, viewport, { flux = "pend", reprise = "introuvable", stockage = null, chemin = "/" } = {}) {
  await page.setViewportSize(viewport)
  await page.clock.setFixedTime(new Date("2026-11-10T10:00:00+01:00"))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(u === "/api/v1/moi" ? MOI : u === "/api/v1/titre" ? { titre: "Licences d'informatique près de Lille" } : { ok: true }) })
  })
  await page.route("**/api/v1/ask/stream", async (r) => {
    if (flux === "pend") return // jamais de réponse : Claire répond encore
    await new Promise((f) => setTimeout(f, 1500))
    return r.fulfill({ status: 200, contentType: "text/event-stream", body: FLUX }).catch(() => {})
  })
  await page.route("**/api/v1/ask/reprise", (r) =>
    reprise === "reseau"
      ? r.abort("failed")
      : r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "x", code: "TOUR_INCONNU", compte: reprise === "introuvable" ? false : null }) }),
  )
  if (stockage) await page.addInitScript((h) => localStorage.setItem("orientai_history_v2", h), stockage)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(chemin)
  await page.waitForSelector('html[data-coquille="prete"]')
  if (process.env.SABOTAGE === "sans_signe") await page.addStyleTag({ content: ".signe-point { display: none !important }" })
}

/** Pose la question à l'accueil, puis part sur Échéances par la navigation interne (le tour continue au-dessus des pages). */
async function poserPuisPartir(page, zone) {
  const z = page.locator(zone)
  await z.getByLabel("Votre question").fill(QUESTION)
  await z.getByRole("button", { name: "Envoyer" }).click()
  await page.waitForURL(/\/conversation\//)
  if (zone === ".cq-ordi") await page.locator('.cq-ordi .side .nav a[href="/echeances"]').first().click()
  else {
    await page.locator(".cq-tel").getByRole("button", { name: /menu/i }).first().click()
    await page.locator(".mt-feuille").getByRole("link", { name: /Échéances/ }).first().click()
  }
  await page.waitForURL(/\/echeances/)
}

for (const [etat, flux] of [["repond", "pend"], ["nouvelle", "differe"]]) {
  test(`signe-reponse ordi ${etat}`, async ({ page }) => {
    await ouvrir(page, { width: 1536, height: 695 }, { flux })
    await poserPuisPartir(page, ".cq-ordi")
    const lien = page.locator(`.cq-ordi .side .hist a[data-signe="${etat}"]`)
    await lien.waitFor()
    await expect(lien).toHaveAccessibleName(new RegExp(etat === "repond" ? "Claire répond" : "Nouvelle réponse"))
    await settle(page)
    await expect(page.locator(".cq-ordi .side")).toHaveScreenshot(`signe-reponse-ordi-${etat}.png`)
    // La barre entière tolère 1 % (config du kit), soit ~1 700 pixels : le point (~60 pixels) y passe inaperçu (levier sans_signe resté
    // vert le 16/11). Le lien seul, comparé à l'exact, porte la preuve du point.
    await expect(lien).toHaveScreenshot(`signe-reponse-ordi-lien-${etat}.png`, { maxDiffPixels: 0, maxDiffPixelRatio: 0 })
  })

  test(`signe-reponse tel ${etat}`, async ({ page }) => {
    await ouvrir(page, { width: 390, height: 844 }, { flux })
    await poserPuisPartir(page, ".cq-tel")
    const bouton = page.locator(".cq-tel").getByRole("button", { name: /menu/i }).first()
    await bouton.locator(`.signe-menu[data-signe="${etat}"]`).waitFor()
    await settle(page)
    await expect(bouton).toHaveScreenshot(`signe-reponse-tel-bouton-${etat}.png`)
    await bouton.click()
    const feuille = page.locator(".mt-feuille")
    await feuille.getByText(etat === "repond" ? "Claire répond" : "Nouvelle réponse").waitFor()
    await settle(page)
    await expect(feuille).toHaveScreenshot(`signe-reponse-tel-menu-${etat}.png`)
  })
}

test("signe-reponse : ouvrir la conversation efface « Nouvelle réponse »", async ({ page }) => {
  await ouvrir(page, { width: 1536, height: 695 }, { flux: "differe" })
  await poserPuisPartir(page, ".cq-ordi")
  const lien = page.locator('.cq-ordi .side .hist a[data-signe="nouvelle"]')
  await lien.waitFor()
  await lien.click()
  await page.waitForURL(/\/conversation\//)
  await expect(page.locator(".cq-ordi .side .hist a[data-signe]")).toHaveCount(0)
  await expect(page.locator(".cq-ordi").getByText("Trois licences d'informatique")).toBeVisible()
})

for (const [nom, reprise, phrase] of [
  ["introuvable", "introuvable", "Cette réponse n'a pas pu être retrouvée. Cette question ne compte pas."],
  // Le site ne sait pas si la question a compté : la ligne n'en dit rien (relecture du 16/11, constat 5).
  ["perdue", "perdue", "Cette réponse n'a pas pu être retrouvée."],
  ["attente-reseau", "reseau", "Connexion perdue. La réponse s'affichera au retour du réseau."],
]) {
  for (const [vue, viewport, zone] of [["ordi", { width: 1536, height: 695 }, ".cq-ordi"], ["tel", { width: 390, height: 844 }, ".cq-tel"]]) {
    test(`signe-reponse ligne ${nom} ${vue}`, async ({ page }) => {
      await ouvrir(page, viewport, { reprise, stockage: EN_ATTENTE, chemin: "/conversation/conv-attente-0001" })
      const ligne = page.locator(`${zone} .panne`).filter({ hasText: phrase })
      await ligne.waitFor()
      if (nom === "perdue") await expect(ligne).not.toContainText("ne compte pas")
      await expect(page.locator(`${zone}`).getByText("Connexion perdue. Vérifiez votre connexion")).toHaveCount(0)
      await settle(page)
      await expect(ligne).toHaveScreenshot(`signe-reponse-ligne-${nom}-${vue}.png`)
    })
  }
}
