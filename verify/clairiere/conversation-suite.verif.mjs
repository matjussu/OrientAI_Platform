/**
 * Suite d'une conversation (lot 1b) : une 2e et une 3e question posées dans la conversation ouverte reçoivent leur
 * réponse. Défaut trouvé au 1c (15/10) : la page rappelait setActiveId à chaque changement de la conversation, et
 * setActiveId annule le tour en cours (conversations-context) ; toute question posée après la première était annulée
 * dès son ajout. Témoin : rejoué sur la version fautive, les deux contrôles de suite rougissent (lot1b/README.md).
 *
 * Trames : F-R16 du palier 0 (trames réelles), relais doublé dans la page, aucun appel au moteur ni à Mistral.
 *   BASE=http://localhost:3141 node verify/clairiere/conversation-suite.verif.mjs
 */
import { readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:3141"
const { check, done } = makeCheck()
const tour = readFileSync(new URL("../../src/lib/api/__fixtures__/trames_palier0_v2f.jsonl", import.meta.url), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .find((t) => t.id === "F-R16" && t.turn === 0)
const sse = tour.trames.map((t) => `data: ${JSON.stringify(t)}\n\n`).join("")

for (const [nom, device, mise] of [
  ["ordinateur", { width: 1280, height: 860 }, ".cq-ordi"],
  ["téléphone", { width: 390, height: 844 }, ".cq-tel"],
]) {
  const s = await launchPage({ device })
  const p = s.page
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Licences de maths près de Rennes" }) }))
  // Chaque tour reçoit les trames réelles en entier, 400 ms après la requête, comme un moteur réel qui met des secondes
  // (un flux rendu d'un coup se termine avant que l'annulation du défaut ne l'atteigne : témoin vert sur la version
  // fautive, mesure du 16/10) ; le flux se ferme après `done`, et l'annulation de la page le coupe.
  await p.addInitScript((corps) => {
    const vrai = window.fetch.bind(window)
    window.__tours = 0
    window.fetch = (e, i) => {
      if (!String(e instanceof Request ? e.url : e).includes("/api/v1/ask/stream")) return vrai(e, i)
      window.__tours++
      const flux = new ReadableStream({
        start(c) {
          const t = setTimeout(() => {
            c.enqueue(new TextEncoder().encode(corps))
            c.close()
          }, 400)
          i?.signal?.addEventListener("abort", () => {
            clearTimeout(t)
            c.error(new DOMException("Aborted", "AbortError"))
          })
        },
      })
      return Promise.resolve(new Response(flux, { headers: { "content-type": "text/event-stream" } }))
    }
  }, sse)
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  const poser = async (q) => {
    await p.locator(mise).getByLabel("Votre question").fill(q)
    await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  }
  const reponses = () => p.locator(`${mise} .claire .actions-rep`).count()
  await poser(tour.question)
  await p.waitForURL(/\/conversation\//)
  await p.locator(`${mise} .claire .actions-rep`).first().waitFor()
  check((await reponses()) === 1, `${nom} : la 1re question reçoit sa réponse`)
  for (const [rang, q] of [[2, "Et en alternance ?"], [3, "Et à Lyon ?"]]) {
    await poser(q)
    await p.waitForFunction(([m, n]) => document.querySelectorAll(`${m} .claire .actions-rep`).length >= n, [mise, rang], { timeout: 8000 }).catch(() => {})
    const stockees = await p.evaluate(() => JSON.parse(localStorage.getItem("orientai_history_v2")).conversations[0].messages.filter((m) => m.role === "assistant").length)
    check((await reponses()) === rang && stockees === rang, `${nom} : la ${rang}e question, posée dans la conversation, reçoit sa réponse (${await reponses()} à l'écran, ${stockees} enregistrées)`)
  }
  check((await p.evaluate(() => window.__tours)) === 3, `${nom} : 3 tours partis, pas de relance en double`)
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors[0]})` : ""}`)
  await s.close()
}
done()
