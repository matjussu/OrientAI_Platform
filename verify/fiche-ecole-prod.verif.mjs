/**
 * B592, témoin de prod (ordre 2026-11-21-1155) : sur clairiere.eu, au téléphone (390 x 844, Chromium), la fiche entière.
 * Critère au fond, valable quel que soit le rendu de la fiche d'école :
 * - psup:26156 (bachelor de l'ESSEC, fiche d'école dont la section donne un devenir) : aucun élément de ligne d'absence
 *   (`.f-vide`), aucun texte « Pas encore de chiffres d'insertion », et le devenir présent en chiffres
 *   (`[data-section="ecole-devenir"]`, au moins une part en %) ;
 * - psup:25821 (Dauphine, fiche publique sans chiffres) : la ligne d'absence reste ;
 * - 0 erreur de la page, 0 message d'erreur à la console.
 * Aucun critère ne lit un titre de section. Version du 21/11 (avant la variante B) : elle cherchait la section en phrases
 * `selon-ecole` et refusait tout titre commençant par « APRÈS » ; caduque depuis la mise en ligne de la variante B le
 * 22/11 à 17h07 (le devenir y a son propre bloc, « Après le bachelor »). Voir le README des captures.
 * Discriminant (22/11) : rouge sur le déploiement de main 960cdac5 (avant #192), vert sur clairiere.eu.
 * Aucun tour payant : seul le flux de conversation est simulé dans la page (fluxOuvert), et le titre est simulé lui aussi.
 * Les fiches viennent de la VRAIE route /api/v2/fiches de la prod (lecture de la base, aucun modèle). Le script
 * vérifie qu'elles sont bien passées par le réseau et qu'elles portent ce qu'il attend : sinon le témoin ne prouve rien.
 *
 *   [BASE=https://clairiere.eu] [CAPTURES=dossier] node verify/fiche-ecole-prod.verif.mjs
 */
import { mkdirSync, readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./clairiere/etats-lot1.mjs"

const BASE = process.env.BASE || "https://clairiere.eu"
const CAPTURES = process.env.CAPTURES || null
const { check, done } = makeCheck()
const TRAME = JSON.parse(readFileSync(new URL("../src/lib/api/__fixtures__/trame_ecole_v3b.json", import.meta.url), "utf8"))
delete TRAME._origine
const BBA = "psup:26156"
const PUBLIQUE = "psup:25821"
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...TRAME },
  { type: "token", content: "Voici des écoles et une licence pour comparer.\n\nSources :\n" },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2w", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-ecole" },
]
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })
// Fin des animations FINIES seulement : la prod en porte une sans fin (le premier passage, avec finAnimations de
// etats.mjs qui les attend toutes, n'a jamais rendu la main en 5 minutes le 21/11).
const finAnimations = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))

const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, navigateur: "chromium" })
const p = s.page
p.setDefaultTimeout(30000)
const erreurs = []
const erreursPage = []
p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
p.on("pageerror", (e) => erreursPage.push(String(e)))
const recues = new Map()
p.on("response", async (r) => {
  if (!r.url().includes("/api/v2/fiches")) return
  try {
    for (const f of (await r.json()).fiches ?? []) recues.set(f.id, f)
  } catch {
    /* corps illisible : la vérification plus bas le dira */
  }
})
await fluxOuvert(p, TRAMES)
await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Écoles de commerce" }) }))
await p.goto(BASE + "/")
await p.waitForSelector('html[data-coquille="prete"]')
await p.locator(".cq-tel").getByLabel("Votre question").fill("Quelles écoles de commerce après le bac ?")
await p.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).click()
await p.waitForURL(/\/conversation\//)
const fiche = p.locator(".cq-tel .fiche")

for (const [id, ecole] of [[BBA, true], [PUBLIQUE, false]]) {
  if (await fiche.count()) {
    await p.keyboard.press("Escape")
    await finAnimations(p)
  }
  await p.locator(`.cq-tel a[href="#fiche-${id}"]`).click()
  await fiche.locator(".fiche-pied").waitFor()
  await finAnimations(p)
  const donnee = recues.get(id)
  check(Boolean(donnee), `${id} : fiche reçue de la route de prod /api/v2/fiches`)
  check(Boolean(donnee?.selon_ecole?.lignes?.length) === ecole, `${id} : section d'école ${ecole ? "présente" : "absente"} dans la donnée de prod`)
  const texte = await fiche.innerText()
  const vides = await fiche.locator(".f-vide").count()
  if (ecole) {
    check(vides === 0, `${id} : aucun élément de ligne d'absence (.f-vide : ${vides})`)
    check(!texte.includes("Pas encore de chiffres d'insertion"), `${id} : aucun texte « Pas encore de chiffres d'insertion »`)
    const parts = await fiche.locator('[data-section="ecole-devenir"] .fait strong').allInnerTexts()
    check(parts.some((v) => /^\d+\s?%$/.test(v.trim())), `${id} : devenir présent en chiffres (${parts.join(" | ") || "aucun"})`)
  } else {
    check(vides === 1 && texte.includes("Pas encore de chiffres d'insertion pour cette formation."), `${id} : la ligne d'absence reste (${vides})`)
  }
  if (CAPTURES) {
    await fiche.locator(".fiche-corps2").evaluate((el) => { el.scrollTop = el.scrollHeight })
    await finAnimations(p)
    await p.screenshot({ path: `${CAPTURES}/prod-tel-${id.replace(":", "-")}-bas.png` })
  }
}
check(erreursPage.length === 0, `0 erreur de la page (${erreursPage.slice(0, 2).join(" | ")})`)
check(erreurs.length === 0, `0 erreur à la console (${erreurs.slice(0, 2).join(" | ")})`)
await s.close()
done()
