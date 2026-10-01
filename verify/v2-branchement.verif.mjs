/**
 * Vérif d'interactions du branchement v2 (ordre 2026-09-28-1525, lot 2 ; OrientIA docs/prod/CONTRAT-interface-v2.md).
 *
 * Chaîne réelle navigateur -> relais Hono (/api/v1/ask/stream) -> faux backend v2 local. Depuis le lot 3 (retrait du v1,
 * 01/10/2026), le relais ne lit plus ORIENTIA_BACKEND_VERSION : elle n'est plus posée ici, ce qui prouve qu'il sert le v2 sans elle ;
 * qui envoie ses trames avec de vraies pauses (Playwright route.fulfill ne sait pas étaler un flux). Aucun appel payant.
 *   1. le loader affiche la phrase d'étape du backend pendant l'attente ;
 *   2. le relais appelle /v2/answer/stream avec l'id de conversation, le même aux deux tours ;
 *   3. un 409 du backend (conversation occupée) s'affiche comme une erreur lisible ;
 *   4. 0 erreur console.
 *
 * Usage : node verify/v2-branchement.verif.mjs   (depuis la racine du projet, après `next build`)
 */
import http from "node:http"

import {
  startPreview,
  launchPage,
  makeCheck,
  gotoWithRetry,
  settle,
  freePort,
} from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const CAPTURES = "verify/captures"
// APPAREIL=mobile rejoue le parcours en 375 px (front mobile-first) ; captures suffixées.
const APPAREIL = process.env.APPAREIL === "mobile" ? "mobile" : "desktop"
const SUFFIXE = APPAREIL === "mobile" ? "-mobile" : ""
const recus = []

const trame = (e) => `data: ${JSON.stringify(e)}\n\n`
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

const portBack = await freePort(8791)
const back = http.createServer(async (req, res) => {
  let corps = ""
  for await (const bout of req) corps += bout
  const json = JSON.parse(corps || "{}")
  recus.push({ chemin: req.url, corps: json })
  if (json.question?.includes("occupe")) {
    res.writeHead(409, { "content-type": "application/json" })
    res.end(JSON.stringify({ error: "Un tour de cette conversation est déjà en cours.", code: "CONVERSATION_OCCUPEE" }))
    return
  }
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" })
  res.write(trame({ type: "etape", texte: "je cherche la commune Lille" }))
  await attendre(1500)
  res.write(trame({ type: "etape", texte: "je cherche les formations licence informatique près de Lille (30 km)" }))
  await attendre(2500)
  res.write(trame({ type: "sources", sources: [{ source: "parcoursup:2025", id: "psup:12345", nom: "Licence Informatique", etablissement: "Université de Lille", ville: "Villeneuve-d'Ascq" }] }))
  res.write(trame({ type: "token", content: `Près de Lille, la **Licence Informatique** de l'Université de Lille (Villeneuve-d'Ascq) accueille les néo-bacheliers. Tour ${recus.length}.` }))
  res.write(trame({ type: "done", latency_ms: 4100, conversation_id: json.conversation_id, version: "v2e5", secours: "aucun", court_circuit: false }))
  res.end()
})
await new Promise((r) => back.listen(portBack, "127.0.0.1", r))

const srv = await startPreview({
  command: `ORIENTIA_API_URL=http://127.0.0.1:${portBack} ORIENTIA_API_KEY= ./node_modules/.bin/next start -p {port}`,
  readyPath: "/api/health",
  timeoutMs: 60000,
})

try {
  const s = await launchPage({
    device: APPAREIL,
    initStorage: { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Vdeux", audience: "lyceen" } }) },
  })
  await gotoWithRetry(s.page, `${srv.baseUrl}/`, () => !!document.querySelector("textarea"))
  await settle(s.page)
  const zone = s.page.getByRole("textbox", { name: /question d'orientation/i })

  await zone.fill("Je suis en terminale à Lille, quelles licences d'informatique ?")
  await zone.press("Enter")
  const loader = s.page.getByRole("status").filter({ hasText: /Je cherche la commune Lille/ })
  await loader.waitFor({ timeout: 10000 })
  check(await loader.isVisible(), "1. le loader affiche la phrase d'étape du backend")
  await s.page.screenshot({ path: `${CAPTURES}/v2-loader-etape${SUFFIXE}.png` })
  const loader2 = s.page.getByRole("status").filter({ hasText: /Je cherche les formations licence informatique/ })
  await loader2.waitFor({ timeout: 10000 })
  check(await loader2.isVisible(), "1b. le loader suit l'étape suivante")

  const log = s.page.getByRole("log", { name: /Conversation avec OrientAI/i })
  await log.getByText("Tour 1.", { exact: false }).waitFor({ timeout: 15000 })
  await settle(s.page)
  await s.page.screenshot({ path: `${CAPTURES}/v2-reponse${SUFFIXE}.png` })
  check(recus[0]?.chemin === "/v2/answer/stream", `2. le relais appelle /v2/answer/stream (reçu : ${recus[0]?.chemin})`)
  const id = recus[0]?.corps?.conversation_id
  check(typeof id === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(id), `2b. id de conversation envoyé (${id})`)

  await zone.fill("Et en alternance ?")
  await zone.press("Enter")
  await log.getByText("Tour 2.", { exact: false }).waitFor({ timeout: 20000 })
  check(recus[1]?.corps?.conversation_id === id, "2c. même id de conversation au second tour")
  check(Array.isArray(recus[1]?.corps?.history) && recus[1].corps.history.length === 2, "2d. historique (2 messages) transmis au v2")

  check(s.consoleErrors.length === 0, `4a. 0 erreur console avant le 409 provoqué (${JSON.stringify(s.consoleErrors).slice(0, 300)})`)

  await zone.fill("Question pendant que je suis occupe")
  await zone.press("Enter")
  const alerte = s.page.getByRole("alert").filter({ hasText: /déjà en cours/i })
  await alerte.waitFor({ timeout: 10000 })
  check(await alerte.isVisible(), "3. le 409 s'affiche comme une erreur lisible")
  await settle(s.page)
  await s.page.screenshot({ path: `${CAPTURES}/v2-409${SUFFIXE}.png` })

  // Le navigateur journalise toute réponse non 2xx : le 409 provoqué à l'étape 3 doit en laisser exactement UNE, et
  // aucune autre (compte exact, pas un filtre).
  check(
    s.consoleErrors.length === 1 && /status of 409/.test(String(s.consoleErrors[0])),
    `4b. après le 409 : exactement la ligne réseau du 409 (${JSON.stringify(s.consoleErrors).slice(0, 300)})`,
  )
  await s.close()
} finally {
  srv.stop()
  back.close()
}
done()
