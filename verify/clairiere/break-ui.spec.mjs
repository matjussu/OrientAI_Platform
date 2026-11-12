/**
 * Pires cas corrigés (ordre 2026-11-11-2131, rapport break-ui de Claudette 1) : régression visuelle (verify-kit, étape 3)
 * des casses et décisions une fois corrigées. Les données des pires cas entrent par les mêmes portes que dans la bascule
 * de la maquette (branche locale maquette/break-ui, jamais poussée) : le stockage du navigateur, les réponses de /api et
 * le jour du navigateur (clock), sans la bascule. La mesure des 212 cas avant / après est faite par la bascule
 * (break-ui.capture.mjs) et comparée par break-ui.compare.py ; ici, le dessin corrigé est gardé.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4490 VK_SERVER='./node_modules/.bin/next start -p 4490' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs break-ui
 * Levier de falsification SABOTAGE=avant : pour chaque casse corrigée par la feuille de style, une feuille ajoutée remet
 * la règle de main (AVANT, plus bas) ; chacune de ces captures doit rougir. Les décisions qui changent un comportement
 * (D1, D2, D3, D6, casse 7) ont leur levier dans leurs tests unitaires (dates.test.ts, echelle.test.ts,
 * echeances-pires-cas.test.ts) ; ici, leur dessin seul.
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const TOLERANCE = { maxDiffPixelRatio: 0.002 }
const PRENOM_30 = "Marie-Clémentine-Bernadette-Louna"
const MAIL_60 = "mariaclementinebernadettelouisedelacroixdupon2009@outlook.fr"
const moiDe = (o = {}) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "lea.martin@gmail.com", prenom: "Léa", classe: "Terminale", voie: "Générale", notifications: true, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const conv = (id, question, quand) => ({ id, title: question.length <= 60 ? question : `${question.slice(0, 57)}…`, messages: [{ id: `${id}-q`, role: "user", content: question, createdAt: quand }, { id: `${id}-r`, role: "assistant", content: "Réponse.", createdAt: quand }], createdAt: quand, updatedAt: quand })
const ETAPES = ["parcoursup-voeux-2027", "parcoursup-confirmation-2027", "dse-2027", "parcoursup-phase-principale-2027", "parcoursup-classement-attente-2027", "parcoursup-apprentissage-2027", "crous-logement-2027", "parcoursup-phase-complementaire-2027", "cvec-2027", "inscription-admin-2027", "aide-mobilite-parcoursup-2027"]

const stockage = ({ prenom = "Léa", historique = [], faites = [], rdv = null, lecture = "normale" } = {}) => ({
  ...(prenom ? { orientai_profile_v1: { version: 1, profile: { firstName: prenom, audience: "lyceen" } } } : {}),
  orientai_history_v2: { version: 2, conversations: historique },
  orientai_calendar_completions_v1: { version: 1, completions: Object.fromEntries(faites.map((id, i) => [id, { completedAt: new Date(Date.UTC(2027, 3, 14 - i, 9)).toISOString() }])) },
  ...(rdv ? { clairiere_rendez_vous_v1: rdv } : {}),
  orientai_a11y_prefs_v1: lecture === "tres-grand-dys" ? { version: 2, dyslexiaMode: true, tailleTexte: "tres-grand" } : { version: 2, dyslexiaMode: false, tailleTexte: "normal" },
})

// Règles de main remises par SABOTAGE=avant, une par casse corrigée par la feuille.
const AVANT = {
  compte: '[data-compte="ordi"] .regl-ligne { flex-wrap: nowrap !important } [data-compte="ordi"] .regl-ligne > span { min-width: 0 !important; overflow-wrap: anywhere !important }',
  adresse: "[data-compte] .regl-ligne > div:has(> div + button.co-l) { white-space: nowrap !important } [data-compte] .regl-ligne > div:has(> div + button.co-l) > div { overflow-wrap: normal !important }",
  reglages: ".segment-r { flex-wrap: nowrap !important } .segment-r button, .resume-actions .btn-r { white-space: nowrap !important } .prenom-r { min-width: auto !important }",
  // La casse 6 : la zone du milieu de main, et le salut à sa taille de main (D5 le réduit, ce qui suffirait sinon à
  // cacher le défaut à 30 lettres ; mesuré le 11/11 : sans cette seconde règle, la capture restait verte).
  accueil: "#main-tel > div:has(> .salut) { min-height: auto !important; overflow: visible !important } #main-tel .salut { font-size: 40px !important }",
  barres: ".fe-barre-t { overflow: visible !important; text-overflow: clip !important }",
  lien: ".mt-question > span { overflow-wrap: normal !important }",
  // Même spécificité que la règle de v3-menu.css, sinon le levier perd (mesuré le 11/11 : capture restée verte).
  tuiles: '.cq-tel[data-version="3"] .mt-tuile { font-size: 13.5px !important } .cq-tel[data-version="3"] .mt-tuile .mt-sous { font-size: 12px !important }',
}

const QUESTIONS = ["https://www.parcoursup.gouv.fr/trouver-une-formation/fiche?g_ta_cod=32187&typeBac=1", "Est-ce que je peux faire une licence de psychologie à Lyon si j'ai pris SES et HGGSP en terminale ?", "BTS"]
const historique = (jour) => QUESTIONS.map((q, i) => conv(`q${i}`, q, new Date(Date.parse(`${jour}T09:00:00Z`) - i * 3600_000).toISOString()))

// Capture d'un élément plutôt que de la page quand le défaut est petit dans la page : à 0,2 % d'une page entière, les
// points de suspension des barres et la tuile « Très grand » restaient verts sous SABOTAGE=avant (mesuré le 11/11) ; pour
// les barres, même sur tout le calendrier : la cible est la première piste (Parcoursup).
const CIBLES = { "echeances-1024-demo": ".cq-ordi .fe-ligne:has(.fe-barre)", "reglages-1024-tres-grand-dys": ".cq-ordi .segment-r", "menu-320-tuiles": ".cq-tel .mt-feuille", "menu-390-lien-colle": ".cq-tel .mt-feuille" }

// nom, largeur, hauteur, chemin, heure, moi, stockage, menu, sabotage
const CAS = [
  ["compte-1024-demo", 1024, 768, "/compte", "2026-11-11T10:00:00+01:00", moiDe(), stockage(), false, "compte"],
  ["compte-390-adresse-60", 390, 844, "/compte", "2026-11-11T10:00:00+01:00", moiDe({ prenom: PRENOM_30, email: MAIL_60 }), stockage({ prenom: PRENOM_30 }), false, "adresse"],
  ["compte-1024-adresse-60", 1024, 768, "/compte", "2026-11-11T10:00:00+01:00", moiDe({ prenom: PRENOM_30, email: MAIL_60 }), stockage({ prenom: PRENOM_30 }), false, "adresse"],
  ["reglages-390-tres-grand-dys", 390, 844, "/reglages", "2026-11-11T10:00:00+01:00", moiDe(), stockage({ lecture: "tres-grand-dys" }), false, "reglages"],
  ["reglages-320-demo", 320, 640, "/reglages", "2026-11-11T10:00:00+01:00", moiDe(), stockage(), false, "reglages"],
  ["reglages-1024-tres-grand-dys", 1024, 768, "/reglages", "2026-11-11T10:00:00+01:00", moiDe(), stockage({ lecture: "tres-grand-dys" }), false, "reglages"],
  ["reglages-390-sans-prenom", 390, 844, "/reglages", "2026-11-11T10:00:00+01:00", moiDe({ prenom: null }), stockage({ prenom: null }), false, null],
  ["accueil-320-prenom-30", 320, 640, "/", "2027-01-18T10:00:00+01:00", moiDe({ prenom: PRENOM_30 }), stockage({ prenom: PRENOM_30 }), false, "accueil"],
  ["accueil-1536-meme-jour", 1536, 695, "/", "2027-01-18T10:00:00+01:00", moiDe({ prenom: PRENOM_30 }), stockage({ prenom: PRENOM_30, historique: historique("2027-01-18"), rdv: { date: "2027-01-18", libelle: "18 janv.", quoi: "Échange en visio avec Matteo", heure: "18:00", avec: "Matteo" } }), false, null],
  ["accueil-390-meme-jour", 390, 844, "/", "2027-01-18T10:00:00+01:00", moiDe(), stockage({ rdv: { date: "2027-01-18", libelle: "18 janv.", quoi: "Échange en visio avec Matteo", heure: "18:00", avec: "Matteo" } }), false, null],
  ["echeances-1024-demo", 1024, 768, "/echeances", "2026-11-11T10:00:00+01:00", moiDe(), stockage({ historique: historique("2026-11-11") }), false, "barres"],
  ["echeances-390-fermee-hier", 390, 844, "/echeances", "2027-03-12T10:00:00+01:00", moiDe(), stockage(), false, null],
  ["echeances-390-tout-fait", 390, 844, "/echeances", "2027-04-15T10:00:00+02:00", moiDe(), stockage({ faites: ETAPES }), false, null],
  ["menu-390-lien-colle", 390, 844, "/", "2027-01-18T10:00:00+01:00", moiDe(), stockage({ historique: historique("2027-01-18") }), true, "lien"],
  ["menu-320-tuiles", 320, 640, "/", "2027-01-18T10:00:00+01:00", moiDe(), stockage({ historique: historique("2027-01-18") }), true, "tuiles"],
]

for (const [nom, w, h, chemin, heure, moi, cles, menu, levier] of CAS) {
  test(`break-ui ${nom}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await page.clock.setFixedTime(new Date(heure))
    await page.route("**/api/v1/**", (r) => {
      const u = new URL(r.request().url()).pathname
      const corps = u === "/api/v1/moi" ? moi : u === "/api/v1/paiement/etat" ? { etat: "" } : u === "/api/v1/retractation" ? { possible: false } : u === "/api/v1/conversations" ? { conversations: [] } : { ok: true }
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corps) })
    })
    await page.addInitScript((c) => {
      for (const [k, v] of Object.entries(c)) localStorage.setItem(k, JSON.stringify(v))
    }, cles)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(chemin)
    await page.waitForSelector('html[data-coquille="prete"]')
    if (menu) await page.locator(".cq-tel button[aria-label='Menu']").first().click()
    if (process.env.SABOTAGE === "avant" && levier) await page.addStyleTag({ content: AVANT[levier] })
    await settle(page, { extraMs: 600 })
    const cible = CIBLES[nom] ? page.locator(CIBLES[nom]).first() : page
    await expect(cible).toHaveScreenshot(`break-ui-${nom}.png`, TOLERANCE)
  })
}
