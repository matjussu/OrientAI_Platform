/**
 * Témoins de prod qui exigent un vrai navigateur : la protection anti-robot de Vercel rend 429 à curl (mesuré le 05/11).
 * Lecture seule, sans compte, sans question posée, donc sans coût.
 *   ATTENDU=ferme node verify/comptes-ouverture.temoins.mjs    (ou ATTENDU=ouvert ; CIBLE=<url>, défaut https://clairiere.eu)
 */
import { launchPage } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const CIBLE = process.env.CIBLE ?? "https://clairiere.eu"
const ATTENDU = process.env.ATTENDU
if (ATTENDU !== "ferme" && ATTENDU !== "ouvert") throw new Error("ATTENDU : ferme ou ouvert")
const s = await launchPage({ device: "desktop" })
await s.page.goto(CIBLE, { waitUntil: "domcontentloaded", timeout: 60_000 })
await s.page.waitForFunction(() => document.title !== "" && !document.title.toLowerCase().includes("security"), null, { timeout: 60_000 })
const statut = (chemin) => s.page.evaluate(async (c) => (await fetch(c, { cache: "no-store" })).status, chemin)
const attendus = [["/api/v1/moi", ATTENDU === "ferme" ? 404 : 200], ["/api/dev/courriels?a=x", 404]]
// Contrôle positif : une route servie répond bien 200, et un 429 trahirait le défi, pas la route.
attendus.push(["/rendez-vous", 200])
let echecs = 0
for (const [chemin, voulu] of attendus) {
  const lu = await statut(chemin)
  if (lu !== voulu) echecs++
  console.log(`${lu === voulu ? "OK    " : "ECHEC "} ${chemin} : ${lu}, attendu ${voulu}`)
}
await s.browser?.close?.()
await s.close?.()
console.log(echecs ? `${echecs} ECHEC(S)` : `Tout passe, comptes ${ATTENDU === "ferme" ? "fermés" : "ouverts"}`)
process.exit(echecs ? 1 : 0)
