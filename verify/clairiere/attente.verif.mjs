/**
 * Après l'envoi d'une question, avant la première étape du moteur (ordre 2026-10-16-2115 ; retour de Matteo du 16/10 :
 * « pendant quelques secondes il y a un écran blanc, on ne sait pas ce qu'il se passe »). Le moteur met 4 à 16 s à
 * envoyer son premier événement en prod (mesures du 16/10 citées par l'ordre) ; ici, relais doublé qui garde le flux
 * ouvert 4 s avant la première étape, puis rejoue la conversation réelle L-doux (trames du moteur de prod du 16/10,
 * fixtures/trames-L-doux.json).
 *
 * À l'ordinateur et au téléphone, Chromium et WebKit :
 *   1. (règle de la scène du passage, 420 ms sans rien de Claire : inchangée, mesurée par transitions.verif.mjs) ;
 *   2. sans aucun événement du moteur, moins de 2 s après le clic (temps relevé) : une étape en cours « Claire lit votre
 *      question » et le symbole de Claire posé dessus, visible (« Claire réfléchit ») ;
 *   3. la première étape du moteur la remplace à la même place : plus de « Claire lit votre question », l'étape du
 *      moteur en cours, le symbole toujours visible ;
 *   4. la réponse arrive comme avant (Vérifié, actions).
 * Témoin de version : sur main (2c18ffe), 2 rougit partout (rien avant la première étape du moteur, à 4,1 à 5 s ; symbole
 *   effacé ; 8 échecs, 16/10).
 *
 *   BASE=http://localhost:4410 [NAVIGATEURS=chromium,webkit] node verify/clairiere/attente.verif.mjs
 */
import { readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const NAVIGATEURS = (process.env.NAVIGATEURS || "chromium,webkit").split(",")
const { check, done } = makeCheck()

// Conversation réelle L-doux, recopiée telle quelle (fixtures/trames-L-doux.json, provenance dans le fichier).
const REEL = JSON.parse(readFileSync(new URL("./fixtures/trames-L-doux.json", import.meta.url), "utf8"))
const QUESTION = REEL.question
const [PREMIERE, ...SUITE] = REEL.trames
if (PREMIERE.type !== "etape") throw new Error(`première trame de L-doux : ${PREMIERE.type}, une étape attendue`)
const ATTENTE_MS = 4000

/** Flux doublé : rien pendant ATTENTE_MS, puis la première étape, puis le reste 1,5 s plus tard. */
function doublure({ premiere, suite, attente }) {
  const vrai = window.fetch.bind(window)
  window.fetch = (entree, init) => {
    const url = String(entree instanceof Request ? entree.url : entree)
    if (url.includes("/api/v1/titre")) return Promise.resolve(new Response(JSON.stringify({ titre: "BUT informatique et maths" }), { status: 200, headers: { "content-type": "application/json" } }))
    if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
    const enc = new TextEncoder()
    const trame = (x) => enc.encode(`data: ${JSON.stringify(x)}\n\n`)
    return Promise.resolve(
      new Response(
        new ReadableStream({
          start(c) {
            setTimeout(() => c.enqueue(trame(premiere)), attente)
            setTimeout(() => {
              suite.forEach((x) => c.enqueue(trame(x)))
              c.close()
            }, attente + 1500)
          },
        }),
        { status: 200, headers: { "content-type": "text/event-stream" } },
      ),
    )
  }
}

const lire = (p, mise) =>
  p.evaluate((m) => {
    const fil = document.querySelector(`${m} .fil`)
    const cours = fil?.querySelector(".etape.cours")
    const sym = fil?.querySelector(".symbole-voyageur")
    const place = cours?.querySelector(".place-symbole")?.getBoundingClientRect()
    const sb = sym?.getBoundingClientRect()
    return {
      claire: Boolean(fil?.querySelector(".claire")),
      cours: cours?.textContent ?? null,
      symboleVisible: sym ? Number(getComputedStyle(sym).opacity) === 1 : false,
      symboleNom: sym?.getAttribute("aria-label") ?? null,
      surPlace: place && sb ? Math.abs(place.left - sb.left) < 1.5 && Math.abs(place.top - sb.top) < 1.5 : false,
      fini: Boolean(fil?.querySelector(".claire .actions-rep")),
    }
  }, mise)

for (const navigateur of NAVIGATEURS) {
  for (const [app, device, mise] of [["ordi", { width: 1280, height: 860 }, ".cq-ordi"], ["tel", { width: 390, height: 844 }, ".cq-tel"]]) {
    const lieu = `${navigateur} ${app}`
    const s = await launchPage({ device, navigateur, hasTouch: app === "tel" })
    const p = s.page
    await p.addInitScript(doublure, { premiere: PREMIERE, suite: SUITE, attente: ATTENTE_MS })
    await p.goto(BASE + "/")
    await p.waitForSelector('html[data-coquille="prete"]')
    await p.locator(mise).getByLabel("Votre question").fill(QUESTION)
    const t0 = Date.now()
    await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
    await p.waitForURL(/\/conversation\//)
    // Apparition relevée, pas lue à un instant fixe : la scène (420 ms) part d'une minuterie qui peut partir en retard
    // quand le fil principal est occupé (BACKLOG « Minuterie de la scène »). Budget : bien avant le premier événement
    // du moteur (ATTENTE_MS), qui reste le seul repère réel de l'écran vide d'avant.
    await p.waitForFunction((m) => document.querySelector(`${m} .fil .etape.cours`)?.textContent === "Claire lit votre question", mise, { timeout: ATTENTE_MS }).catch(() => {})
    const apparition = Date.now() - t0
    // L'étape apparaît en montant de 6 px (240 ms, lot1.css) et le symbole se pose à sa place de mise en page : positions
    // comparées une fois l'apparition finie (bornée à 1 s), le symbole ensuite à sa place (ResizeObserver, une image).
    await p.evaluate((m) => Promise.race([Promise.all([...document.querySelectorAll(`${m} .fil .etape, ${m} .fil .symbole-voyageur`)].flatMap((e) => e.getAnimations()).filter((x) => x.effect?.getComputedTiming().iterations !== Infinity).map((x) => x.finished.catch(() => null))), new Promise((r) => setTimeout(r, 1000))]), mise)
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    const a = await lire(p, mise)
    check(a.cours === "Claire lit votre question" && apparition < 2000, `${lieu} 2. sans événement du moteur : étape en cours « ${a.cours} », ${apparition} ms après le clic (budget 2000 ms, moteur à ${ATTENTE_MS} ms)`)
    check(a.symboleVisible && a.surPlace && a.symboleNom === "Claire réfléchit", `${lieu} 2. le symbole de Claire est visible, posé sur l'étape (visible ${a.symboleVisible}, en place ${a.surPlace}, « ${a.symboleNom} »)`)
    await p.waitForFunction((m) => document.querySelector(`${m} .fil .etape.cours`)?.textContent?.startsWith("Je cherche les formations"), mise, { timeout: ATTENTE_MS + 3000 }).catch(() => {})
    await p.waitForTimeout(300)
    const b = await lire(p, mise)
    const lecture = await p.locator(mise).getByText("Claire lit votre question").count()
    check(b.cours?.startsWith("Je cherche les formations") && lecture === 0, `${lieu} 3. la première étape du moteur la remplace (« ${b.cours} », ${lecture} « Claire lit »)`)
    check(b.symboleVisible && b.surPlace, `${lieu} 3. le symbole reste visible, sur l'étape du moteur`)
    await p.waitForFunction((m) => document.querySelector(`${m} .claire .actions-rep`), mise, { timeout: 10000 }).catch(() => {})
    check((await lire(p, mise)).fini, `${lieu} 4. la réponse arrive`)
    check(s.consoleErrors.length === 0, `${lieu} : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
    await s.close()
  }
}
done()
