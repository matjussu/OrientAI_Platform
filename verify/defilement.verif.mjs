/**
 * Défilement et apparition de la réponse (OrientIA ordre 2026-10-02-1541, finitions de la réponse, plan validé par
 * Matteo 11210). Chaîne réelle : navigateur -> relais Hono -> faux back local qui rejoue les trames réelles des 72
 * tours v2f (src/lib/api/__fixtures__/trames_v2f_72.jsonl), avec de vraies pauses entre les étapes. 0 appel au modèle.
 *
 * Mesures, chiffrées :
 *   1. à l'envoi, la question monte en haut de la vue (±8 px sous le haut de la zone qui défile) ;
 *   2. à l'arrivée de la réponse, la vue ne bouge pas (écart de scrollTop ≤ 2 px) et le début de la réponse est visible ;
 *   3. « Aller à la fin » présent quand la fin est hors écran, absent quand elle est visible ;
 *   4. si l'élève défile pendant l'attente, la vue reste où il l'a mise à l'arrivée de la réponse ;
 *   5. réouverture : la page rechargée se place sur la dernière question ;
 *   6. sources : ligne « Textes officiels » avec liens, plus de liste à puces ni de « Vérifié » hors absence ;
 *   7. axe dans Chromium (page et réponse), 0 erreur console.
 * Vidéo webm de tout le parcours (option `video` du harness) et captures, pour la recette de Matteo.
 *
 * Usage : node verify/defilement.verif.mjs  (racine du projet, après `next build`)
 *         APPAREIL=mobile pour 390 px ; SORTIE=<dossier> pour les captures et la vidéo (défaut verify/captures/defilement).
 */
import http from "node:http"
import { mkdirSync, readFileSync, renameSync } from "node:fs"
import { createRequire } from "node:module"

import { startPreview, launchPage, makeCheck, gotoWithRetry, settle, freePort } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const APPAREIL = process.env.APPAREIL === "mobile" ? "mobile" : "desktop"
const SORTIE = process.env.SORTIE ?? "verify/captures/defilement"
mkdirSync(SORTIE, { recursive: true })
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")

const TOURS = readFileSync("src/lib/api/__fixtures__/trames_v2f_72.jsonl", "utf-8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
const tour = (id, turn = 0) => TOURS.find((t) => t.id === id && t.turn === turn)
const LONGUE = tour("F-NINF-15") // 5 formations, 4 pages de procédure
const SANS_BLOC = tour("F-QSAN-18") // aucun bloc, 4 pages de procédure
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

let pauseEtape = 700
const portBack = await freePort(8796)
const back = http.createServer(async (req, res) => {
  let corps = ""
  for await (const bout of req) corps += bout
  const json = JSON.parse(corps || "{}")
  const t = TOURS.find((x) => x.question === json.question && x.turn === 0)
  if (!t) {
    res.writeHead(500, { "content-type": "application/json" })
    res.end(JSON.stringify({ error: "tour inconnu du faux back", code: "INTERNAL" }))
    return
  }
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" })
  for (const e of t.trames) {
    const x = e.type === "done" ? { ...e, conversation_id: json.conversation_id } : e
    res.write(`data: ${JSON.stringify(x)}\n\n`)
    if (e.type === "etape") await attendre(pauseEtape)
  }
  res.end()
})
await new Promise((r) => back.listen(portBack, "127.0.0.1", r))
const srv = await startPreview({
  command: `ORIENTIA_API_URL=http://127.0.0.1:${portBack} ORIENTIA_API_KEY= ./node_modules/.bin/next start -p {port}`,
  readyPath: "/api/health",
  timeoutMs: 60000,
})

const s = await launchPage({
  device: APPAREIL,
  hasTouch: APPAREIL === "mobile",
  video: SORTIE,
  initStorage: { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Recette", audience: "lyceen" } }) },
})
const p = s.page

/** Position de la dernière question et de la dernière réponse, relative au haut de la zone qui défile (<main>). */
const etat = () =>
  p.evaluate(() => {
    const main = document.querySelector("main")
    const haut = main.getBoundingClientRect().top
    const q = [...document.querySelectorAll('article[aria-label="Votre question"]')].at(-1)
    const r = [...document.querySelectorAll('article[aria-label="Réponse de Claire"]')].at(-1)
    return {
      scrollTop: main.scrollTop,
      question: q ? q.getBoundingClientRect().top - haut : null,
      reponse: r ? r.getBoundingClientRect().top - haut : null,
      hauteurVue: main.clientHeight,
    }
  })
const boutonFin = () => p.getByRole("button", { name: "Aller à la fin de la conversation" })
async function poser(t) {
  const zone = p.getByRole("textbox", { name: /question d'orientation/i })
  await zone.fill(t.question)
  await zone.press("Enter")
}
const reponseArrivee = async (n) => {
  await p.waitForFunction((k) => document.querySelectorAll('article[aria-label="Réponse de Claire"]').length >= k, n, { timeout: 60000 })
  await p.waitForFunction(() => !document.querySelector('[data-testid="etape-en-cours"]'), null, { timeout: 60000 })
  await attendre(900) // fin de l'apparition (0,6 s) et d'un éventuel défilement doux
}
async function axe(nom) {
  await p.addScriptTag({ path: AXE })
  const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] } })).violations.map((x) => `${x.id} (${x.nodes.length})`))
  check(v.length === 0, `${APPAREIL}, ${nom} : axe Chromium, 0 violation${v.length ? ` -> ${v.join(" | ")}` : ""}`)
}

try {
  await gotoWithRetry(p, `${srv.baseUrl}/`, () => !!document.querySelector("textarea"))
  await settle(p)

  // Tour 1 : réponse longue, avec blocs et pages de procédure.
  await poser(LONGUE)
  await p.getByTestId("etape-en-cours").waitFor({ timeout: 10000 })
  await attendre(700)
  const pendant = await etat()
  await p.screenshot({ path: `${SORTIE}/${APPAREIL}-1-attente.png` })
  check(pendant.question !== null && Math.abs(pendant.question) <= 8, `${APPAREIL} 1. à l'envoi, la question en haut de la vue (${pendant.question?.toFixed(0)} px)`)
  await reponseArrivee(1)
  const apres = await etat()
  await p.screenshot({ path: `${SORTIE}/${APPAREIL}-2-reponse.png` })
  check(Math.abs(apres.scrollTop - pendant.scrollTop) <= 2, `${APPAREIL} 2. la vue ne bouge pas à l'arrivée (scrollTop ${pendant.scrollTop.toFixed(0)} -> ${apres.scrollTop.toFixed(0)})`)
  check(apres.reponse !== null && apres.reponse >= 0 && apres.reponse < apres.hauteurVue / 2, `${APPAREIL} 2b. le début de la réponse est visible (${apres.reponse?.toFixed(0)} px)`)
  check(await boutonFin().isVisible(), `${APPAREIL} 3. « Aller à la fin » présent, la fin est hors écran`)
  const article = p.getByRole("article", { name: "Réponse de Claire" }).last()
  check((await article.getByText("Textes officiels").count()) === 1, `${APPAREIL} 6. ligne « Textes officiels » (réponse avec bloc et procédures)`)
  check((await article.locator('a[href^="http"]').filter({ hasNotText: /Fiche officielle/ }).count()) > 0, `${APPAREIL} 6b. ses liens`)
  check((await article.getByText("Sources", { exact: true }).count()) === 0, `${APPAREIL} 6c. plus de liste « Sources »`)
  check((await article.getByRole("button", { name: /^Vérifié sur/ }).count()) === 0, `${APPAREIL} 6d. pas de « Vérifié » (pas d'absence)`)
  await axe("réponse longue")
  await boutonFin().click()
  await attendre(900)
  check(!(await boutonFin().isVisible()), `${APPAREIL} 3b. à la fin, le bouton disparaît`)
  await p.screenshot({ path: `${SORTIE}/${APPAREIL}-3-fin.png` })

  // Tour 2 : l'élève remonte pendant l'attente ; à l'arrivée, on ne reprend pas la main.
  pauseEtape = 1500
  await poser(SANS_BLOC)
  await p.getByTestId("etape-en-cours").waitFor({ timeout: 10000 })
  await attendre(900)
  await p.mouse.move(640, 300)
  await p.mouse.wheel(0, -600)
  await attendre(700)
  const remonte = await etat()
  await reponseArrivee(2)
  const arrivee = await etat()
  check(Math.abs(arrivee.scrollTop - remonte.scrollTop) <= 2, `${APPAREIL} 4. défilement de l'élève respecté (${remonte.scrollTop.toFixed(0)} -> ${arrivee.scrollTop.toFixed(0)})`)
  const article2 = p.getByRole("article", { name: "Réponse de Claire" }).last()
  check((await article2.getByText("Textes officiels").count()) === 1, `${APPAREIL} 6e. réponse sans bloc : ligne « Textes officiels »`)
  await p.screenshot({ path: `${SORTIE}/${APPAREIL}-4-eleve-a-defile.png` })

  // Réouverture : la page rechargée ouvre une conversation neuve (l'identifiant actif n'est pas gardé) ; l'élève rouvre
  // la sienne depuis « Récents ». La dernière question doit être en haut.
  await p.reload({ waitUntil: "networkidle" })
  await p.locator("textarea").waitFor({ timeout: 20000 })
  if (APPAREIL === "mobile") await p.getByRole("button", { name: "Ouvrir la navigation" }).click()
  await p.getByRole("navigation", { name: "Conversations récentes" }).getByRole("link").first().click()
  await p.waitForFunction(() => document.querySelectorAll('article[aria-label="Réponse de Claire"]').length >= 2, null, { timeout: 20000 })
  await attendre(900)
  const rouvert = await etat()
  check(rouvert.question !== null && Math.abs(rouvert.question) <= 8, `${APPAREIL} 5. réouverture sur la dernière question (${rouvert.question?.toFixed(0)} px)`)
  await p.screenshot({ path: `${SORTIE}/${APPAREIL}-5-reouverture.png` })
  await axe("conversation rouverte")
} catch (e) {
  check(false, `${APPAREIL} : scénario interrompu : ${String(e).split("\n")[0]}`)
}
check(s.consoleErrors.length === 0, `${APPAREIL} : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
const video = await s.close()
if (video) renameSync(video, `${SORTIE}/${APPAREIL}-parcours.webm`)
srv.stop()
back.close()
done()
