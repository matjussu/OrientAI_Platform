/**
 * Vérif de la PROD du front (ordre 2026-09-28-1525, lot 2, gestes G10 et G11 ; OrientIA docs/prod/GESTES-lot2.md).
 *
 * ATTENDU=v1 (après G10) ou ATTENDU=v2 (après G11). Sans QUESTION, rien de payant : accueil, console, sonde refusée.
 * Avec QUESTION, UN tour réel (payant, compté dans la conversation de Matteo) : en-tête x-orientia-backend, étape
 * affichée par le loader (v2), réponse non vide, aucun bloc d'erreur.
 *
 * Leçons de la fumée G7 (28/09) :
 * - le role=status du loader commence par l'avatar « O » : le motif d'étape n'est PAS ancré ;
 * - une page vierge compte déjà un role=alert (annonceur de route de Next.js, shadow DOM) : on cherche le bloc d'erreur
 *   par son texte, jamais un compte brut de role=alert ;
 * - l'anti-bot de Vercel rend 429 à un client sans JavaScript : vrai navigateur, second chargement si 429.
 *
 * Usage : ATTENDU=v1 node verify/v2-prod.verif.mjs
 *         ATTENDU=v2 QUESTION="..." node verify/v2-prod.verif.mjs
 */
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const PROD = process.env.PROD_URL ?? "https://orientai-platform.fr"
const ATTENDU = process.env.ATTENDU
const QUESTION = process.env.QUESTION
// FORME=1 (lot B « forme », OrientIA ordre 2026-10-01-1750) : après le tour, bloc de formations, ligne « Vérifié »,
// aucun marqueur [[id]] à l'écran. Captures sous un autre nom (forme-prod-*), pour ne pas écraser celles du lot 2.
const FORME = process.env.FORME === "1"
const PREFIXE = FORME ? "forme-prod" : `${ATTENDU}-prod`
const ETAPE = /Je (cherche|lis|retrouve|compare|regarde|note|utilise)/
if (!["v1", "v2"].includes(ATTENDU)) {
  console.error("ATTENDU=v1 ou ATTENDU=v2")
  process.exit(2)
}
const { check, done } = makeCheck()
const s = await launchPage({
  device: process.env.APPAREIL === "mobile" ? "mobile" : "desktop",
  initStorage: { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Verif", audience: "lyceen" } }) },
})
const flux = []
s.page.on("response", (r) => {
  if (r.url().includes("/api/v1/ask/stream")) flux.push({ statut: r.status(), backend: r.headers()["x-orientia-backend"] ?? null })
})
try {
  let r = await s.page.goto(`${PROD}/`, { waitUntil: "networkidle", timeout: 90000 })
  if (r.status() === 429) {
    await s.page.waitForTimeout(8000)
    r = await s.page.reload({ waitUntil: "networkidle" })
  }
  check(r.status() === 200, `accueil 200 (reçu ${r.status()})`)
  await settle(s.page)

  check(s.consoleErrors.length === 0, `0 erreur console au chargement (${JSON.stringify(s.consoleErrors).slice(0, 300)})`)
  const sonde = await s.page.evaluate(async () => (await fetch("/api/v1/sonde-duree?duree=1")).status)
  check(sonde === 404, `sonde de durée refusée en production (reçu ${sonde})`)
  // Le 404 provoqué laisse exactement UNE ligne réseau dans la console : compte exact, jamais un filtre (un autre 404
  // ferait deux lignes et rougirait).
  const apresSonde = s.consoleErrors.splice(0)
  check(
    apresSonde.length === 1 && /status of 404/.test(String(apresSonde[0])),
    `après la sonde : exactement la ligne du 404 provoqué (${JSON.stringify(apresSonde).slice(0, 300)})`,
  )

  if (QUESTION) {
    const zone = s.page.getByRole("textbox", { name: /question d'orientation/i })
    await zone.fill(QUESTION)
    await zone.press("Enter")
    if (ATTENDU === "v2") {
      const etape = s.page.getByRole("status").filter({ hasText: ETAPE }).first()
      const vue = await etape.waitFor({ timeout: 60000 }).then(() => true).catch(() => false)
      check(vue, "v2 : une étape du cerveau affichée par le loader pendant l'attente")
      if (vue) await s.page.screenshot({ path: `verify/captures/${FORME ? "forme-prod" : "v2-prod"}-loader.png` })
    }
    await s.page.getByRole("button", { name: /Envoyer ·/i }).waitFor({ timeout: 190000 })
    await settle(s.page)
    await s.page.screenshot({ path: `verify/captures/${PREFIXE}-reponse.png`, fullPage: FORME })
    check(flux.length === 1 && flux[0].statut === 200, `relais 200 (${JSON.stringify(flux)})`)
    check(flux[0]?.backend === ATTENDU, `x-orientia-backend = ${ATTENDU} (reçu ${flux[0]?.backend})`)
    const erreur = await s.page.getByText("Une erreur est survenue").count()
    check(erreur === 0, "aucun bloc d'erreur affiché")
    const log = s.page.getByRole("log", { name: /Conversation avec OrientAI/i })
    const texte = (await log.innerText()).replace(QUESTION, "").trim()
    check(texte.length > 50, `réponse affichée (${texte.length} caractères hors question)`)
    if (FORME) {
      const article = s.page.getByRole("article", { name: "Réponse OrientAI" }).last()
      const blocs = await article.getByTestId("formations").count()
      const formes = await article.locator("[data-forme]").evaluateAll((els) => els.map((e) => e.getAttribute("data-forme")))
      check(blocs === 1, `lot B : bloc de formations affiché (${formes.join(", ") || "aucun"})`)
      const verifie = article.getByRole("button", { name: /Vérifié sur|recherches? faites?/ })
      check((await verifie.count()) === 1, `lot B : ligne « ${(await verifie.first().textContent().catch(() => "")) ?? ""} »`)
      check(!/\[\[(psup|psup_app|mm):/.test((await article.innerText()) ?? ""), "lot B : aucun marqueur [[id]] à l'écran")
    }
  }
  check(s.consoleErrors.length === 0, `0 erreur console après le tour (${JSON.stringify(s.consoleErrors).slice(0, 300)})`)
} finally {
  await s.close()
}
done()
