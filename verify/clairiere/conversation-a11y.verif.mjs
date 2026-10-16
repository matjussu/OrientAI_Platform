/**
 * Accessibilité de la conversation (lot 1b) : axe sur trois états d'un tour joué en direct, ordinateur et téléphone
 * (Claire réfléchit, réponse arrivée, Vérifié ouvert), plus les noms des contrôles que le 1b a branchés.
 * Tour : F-R16 du palier 0 (trames réelles rejouées, avec cartes), flux piloté comme conversation-mouvement.verif.mjs.
 *   BASE=http://localhost:3141 node verify/clairiere/conversation-a11y.verif.mjs
 */
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const { check, done } = makeCheck()

// Comme accueil.verif.mjs : axe après la fin des animations finies (il lit les couleurs rendues).
const axe = async (page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)))
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
}

const tour = readFileSync(new URL("../../src/lib/api/__fixtures__/trames_palier0_v2f.jsonl", import.meta.url), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .find((t) => t.id === "F-R16" && t.turn === 0)
const sse = (ts) => ts.map((t) => `data: ${JSON.stringify(t)}\n\n`).join("")

for (const [nom, device, mise] of [
  ["ordinateur", { width: 1280, height: 860 }, ".cq-ordi"],
  ["téléphone", { width: 390, height: 844 }, ".cq-tel"],
]) {
  const s = await launchPage({ device })
  const p = s.page
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Licences de maths près de Rennes" }) }))
  await p.addInitScript(() => {
    const vrai = window.fetch.bind(window)
    window.fetch = (e, i) =>
      String(e instanceof Request ? e.url : e).includes("/api/v1/ask/stream")
        ? Promise.resolve(new Response(new ReadableStream({ start: (c) => (window.__flux = c) }), { headers: { "content-type": "text/event-stream" } }))
        : vrai(e, i)
  })
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(mise).getByLabel("Votre question").fill(tour.question)
  await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  await p.waitForFunction(() => Boolean(window.__flux))
  await p.evaluate((a) => window.__flux.enqueue(new TextEncoder().encode(a)), sse(tour.trames.filter((t) => t.type.startsWith("etape"))))
  await p.locator(`${mise} .etape.cours`).waitFor()

  const zone = p.locator(mise)
  check((await zone.getByRole("img", { name: "Claire réfléchit" }).count()) === 1, `${nom} : un seul symbole annoncé « Claire réfléchit » pendant le tour`)
  check((await zone.getByRole("button", { name: "Arrêter la réponse" }).or(zone.getByRole("button", { name: "Arrêter" })).count()) === 1, `${nom} : bouton pour arrêter la réponse`)
  let v = await axe(p)
  check(v.length === 0, `${nom}, Claire réfléchit : axe ${v.length ? v.join(", ") : "0 violation"}`)

  await p.evaluate((a) => {
    window.__flux.enqueue(new TextEncoder().encode(a))
    window.__flux.close()
  }, sse(tour.trames.filter((t) => !t.type.startsWith("etape"))))
  await p.locator(`${mise} .claire.montre`).waitFor()
  await p.waitForTimeout(800)
  check((await zone.getByRole("img", { name: "Claire réfléchit" }).count()) === 0, `${nom} : plus de « Claire réfléchit » une fois la réponse arrivée`)
  check((await zone.getByRole("button", { name: "Écouter la réponse" }).count()) === 1, `${nom} : Écouter`)
  check((await zone.getByRole("button", { name: "Dicter la question" }).count()) === 1, `${nom} : dictée`)
  const noms = await zone.getByRole("button", { name: /^Sauvegarder .+ dans Mes possibilités$/ }).allTextContents()
  // Le nom ouvre la fiche 2.4 : feuille modale au téléphone (dialogue), colonne à l'ordinateur (aria-expanded, accord
  // Jarvis 16/10).
  const annonce = mise === ".cq-tel" ? ".carte-f a[aria-haspopup='dialog']" : ".carte-f a[aria-expanded='false']:not([aria-haspopup])"
  check(noms.length === 3 && (await zone.locator(annonce).count()) === 3, `${nom} : 3 cartes, signets nommés et noms qui annoncent la fiche (${mise === ".cq-tel" ? "dialogue" : "aria-expanded"})`)
  v = await axe(p)
  check(v.length === 0, `${nom}, réponse arrivée : axe ${v.length ? v.join(", ") : "0 violation"}`)

  await zone.locator(".verifie").last().click()
  await zone.locator(".verif-panneau").waitFor()
  v = await axe(p)
  check(v.length === 0, `${nom}, Vérifié ouvert : axe ${v.length ? v.join(", ") : "0 violation"}`)
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors[0]})` : ""}`)
  await s.close()
}
done()
