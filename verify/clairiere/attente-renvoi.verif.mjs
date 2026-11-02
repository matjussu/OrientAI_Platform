/**
 * B364 et B365 (ordre 2026-11-02-1820, décision de Matteo 14073), joué en temps réel dans le navigateur contre le site construit.
 *
 * Partie A, relais doublé dans la page : un silence de 66 s après la première étape (montrée 1,5 s après le début : son pas, rythme-etapes.ts).
 *   Les deux phrases paraissent à 20 s et 60 s, jamais avant ; l'étape suivante retire la phrase ; rien ne reste à la fin du tour.
 *   À l'ordinateur, au téléphone, et en mouvement réduit au téléphone. Phrase visible au-dessus du champ, pas de débordement, axe.
 * Partie B, chaîne réelle (si MOTEUR est posé) : navigateur, relais du site, vraie route du moteur et vrai verrou, pipeline doublé
 *   (moteur_double.py, à côté de ce fichier). L'élève arrête, relance : ligne d'attente, aucune panne, la question part seule.
 *   Puis arrêt PENDANT l'attente, ligne « Vous avez arrêté ».
 *
 *   BASE=http://localhost:4420 MOTEUR=1 CAPTURES=verify/captures node verify/clairiere/attente-renvoi.verif.mjs
 * Témoin : sur la version sans correctif (eaf345f), les contrôles de phrase et d'attente doivent rougir.
 */
import { mkdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4420"
const CAPTURES = process.env.CAPTURES
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })
const { check, done } = makeCheck()
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")

const SOURCES = readFileSync(new URL("../../src/lib/clairiere/attente-tour.ts", import.meta.url), "utf8")
const lireTexte = (motif) => {
  const m = SOURCES.match(motif)
  if (!m) throw new Error(`texte introuvable : ${motif}`)
  return m[1]
}
// Attendus écrits ici, relus contre la source : le contrôle ne prend pas pour vrai ce que le code dit de lui-même.
const T1 = "Claire travaille encore. Cela peut prendre une minute."
const T2 = "Cette question lui demande plus de temps, parfois jusqu'à 4 minutes. Gardez cette page ouverte."
const LIGNE_REPRISE = "Claire termine votre question précédente"
const T_REPRISE = "La vôtre partira juste après, vous n'avez rien à faire."
if (!process.env.FAUTIVE) {
  check(lireTexte(/premier: "([^"]+)"/) === T1 && lireTexte(/second: "([^"]+)"/) === T2 && lireTexte(/ETAPE_REPRISE = "([^"]+)"/) === LIGNE_REPRISE && lireTexte(/PHRASE_REPRISE = "([^"]+)"/) === T_REPRISE, "les textes de la source sont ceux transmis à Jarvis")
}

const QUESTION = "Quelles licences d'informatique près de Lille ?"
const fin = { type: "done", latency_ms: 63000, conversation_id: "x", version: "v2v", secours: "aucun", court_circuit: false, tour_id: "tour-a" }

/** Partie A : un flux qui se tait 66 s après sa première étape (temps réel). */
function doublureSilence({ fin, silence }) {
  const vrai = window.fetch.bind(window)
  window.fetch = (entree, init) => {
    const url = String(entree instanceof Request ? entree.url : entree)
    if (url.includes("/api/v1/titre")) return Promise.resolve(new Response(JSON.stringify({ titre: "Licences à Lille" }), { status: 200, headers: { "content-type": "application/json" } }))
    if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
    const enc = new TextEncoder()
    const trame = (x) => enc.encode(`data: ${JSON.stringify(x)}\n\n`)
    const flux = new ReadableStream({
      start(c) {
        window.__t0 = performance.now()
        c.enqueue(trame({ type: "etape", n: 1, texte: "je cherche les formations", outil: "chercher_formations" }))
        setTimeout(() => c.enqueue(trame({ type: "etape", n: 2, texte: "je lis la fiche", outil: "lire_fiche" })), silence)
        setTimeout(() => {
          c.enqueue(trame({ type: "sources", sources: [] }))
          c.enqueue(trame({ type: "token", content: "Voici ma réponse après ce long silence." }))
          c.enqueue(trame(fin))
          c.close()
        }, silence + 4000)
      },
    })
    return Promise.resolve(new Response(flux, { status: 200, headers: { "content-type": "text/event-stream" } }))
  }
}

async function poser(page, mise, question) {
  await page.goto(`${BASE}/`)
  await page.waitForSelector('html[data-coquille="prete"]')
  await page.locator(mise).getByLabel("Votre question").fill(question)
  await page.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await page.waitForURL(/\/conversation\//)
}
const texte = (page, mise) => page.locator(`${mise} .attente-claire`).allInnerTexts()
const ecoule = (page) => page.evaluate(() => (performance.now() - window.__t0) / 1000)
const jusque = async (page, s) => {
  const reste = s - (await ecoule(page))
  if (reste > 0) await page.waitForTimeout(reste * 1000)
}

async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png` })
}

async function geometrie(page, mise) {
  return page.evaluate((m) => {
    const racine = document.querySelector(m)
    const p = racine.querySelector(".attente-claire")?.getBoundingClientRect()
    const champ = racine.querySelector("textarea, input")?.closest("form")?.getBoundingClientRect()
    const fil = racine.querySelector(".fil")
    return {
      visible: Boolean(p && champ && p.bottom <= champ.top && p.top >= 0),
      debordePage: document.documentElement.scrollWidth > window.innerWidth,
      debordeFil: fil ? fil.scrollWidth > fil.clientWidth : true,
    }
  }, mise)
}

async function axe(page, nom) {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)))
  await page.addScriptTag({ path: AXE })
  const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } })).violations.map((x) => `${x.id} (${x.nodes.length})`))
  check(v.length === 0, `${nom} : axe ${v.length ? v.join(", ") : "0 violation"}`)
}

async function partieA([nom, device, mise, options]) {
  const s = await launchPage({ device, ...options })
  const p = s.page
  await p.addInitScript(doublureSilence, { fin, silence: 66000 })
  await poser(p, mise, QUESTION)
  await p.waitForFunction(() => window.__t0)
  await jusque(p, 19)
  check((await texte(p, mise)).length === 0, `${nom} : aucune phrase à ${(await ecoule(p)).toFixed(1)} s`)
  await jusque(p, 22)
  const t1 = await texte(p, mise)
  check(t1.length === 1 && t1[0] === T1, `${nom} : première phrase à ${(await ecoule(p)).toFixed(1)} s (${JSON.stringify(t1)})`)
  const g1 = await geometrie(p, mise)
  check(g1.visible && !g1.debordePage && !g1.debordeFil, `${nom} : phrase à l'écran au-dessus du champ, sans débordement (${JSON.stringify(g1)})`)
  await capture(p, `attente-${nom}-20s`)
  await axe(p, `${nom}, première phrase`)
  await jusque(p, 58)
  check((await texte(p, mise))[0] === T1, `${nom} : toujours la première phrase à ${(await ecoule(p)).toFixed(1)} s`)
  await jusque(p, 63)
  const t2 = await texte(p, mise)
  check(t2.length === 1 && t2[0] === T2, `${nom} : seconde phrase à ${(await ecoule(p)).toFixed(1)} s (${JSON.stringify(t2)})`)
  const g2 = await geometrie(p, mise)
  check(g2.visible && !g2.debordePage && !g2.debordeFil, `${nom} : seconde phrase à l'écran, sans débordement (${JSON.stringify(g2)})`)
  await capture(p, `attente-${nom}-60s`)
  await axe(p, `${nom}, seconde phrase`)
  await jusque(p, 69)
  check((await texte(p, mise)).length === 0, `${nom} : l'étape suivante retire la phrase`)
  await p.locator(`${mise} .claire .actions-rep`).last().waitFor({ timeout: 20000 })
  check((await texte(p, mise)).length === 0, `${nom} : aucune phrase une fois la réponse arrivée`)
  check((await p.locator(`${mise} .fil`).innerText()).includes("Voici ma réponse"), `${nom} : la réponse est là`)
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console (${JSON.stringify(s.consoleErrors).slice(0, 200)})`)
  await s.close()
}

/** Partie B : relais du site et vraie route du moteur (verrou réel), pipeline doublé de 40 s. */
async function partieB([nom, device, mise]) {
  const s = await launchPage({ device })
  const p = s.page
  await p.addInitScript(() => {
    window.__ask = []
    const vrai = window.fetch.bind(window)
    window.fetch = async (entree, init) => {
      const url = String(entree instanceof Request ? entree.url : entree)
      if (url.includes("/api/v1/titre")) return new Response(JSON.stringify({ titre: "Licences à Lille" }), { status: 200, headers: { "content-type": "application/json" } })
      const r = await vrai(entree, init)
      if (url.includes("/api/v1/ask/stream")) window.__ask.push({ t: performance.now(), statut: r.status })
      return r
    }
  })
  await poser(p, mise, `${QUESTION} ${nom}`)
  const champ = p.locator(mise)
  await p.locator(`${mise} .etape.cours`).waitFor()
  await p.waitForTimeout(3000)
  await champ.getByRole("button", { name: /Arrêter/ }).click()
  await p.locator(`${mise} .panne`).waitFor()
  check((await p.locator(`${mise} .panne`).innerText()).includes("Vous avez arrêté la réponse"), `${nom} : ligne d'arrêt`)
  await p.locator(`${mise} .panne`).getByRole("button", { name: "Relancer" }).click()

  // Relance immédiate : le tour abandonné tient le verrou.
  await p.locator(`${mise} .attente-claire`).waitFor({ timeout: 5000 })
  const ligne = await p.locator(`${mise} .etape.cours`).innerText()
  check(ligne.trim() === LIGNE_REPRISE, `${nom} : ligne d'attente (${JSON.stringify(ligne)})`)
  check((await texte(p, mise))[0] === T_REPRISE, `${nom} : phrase d'attente`)
  check((await p.locator(`${mise} .panne`).count()) === 0, `${nom} : aucune ligne de panne pendant l'attente`)
  const g = await geometrie(p, mise)
  check(g.visible && !g.debordePage && !g.debordeFil, `${nom} : attente à l'écran, sans débordement (${JSON.stringify(g)})`)
  // axe attend la fin des fondus : la capture vient après, sinon elle prend la phrase à moitié opaque (vu le 02/11).
  await axe(p, `${nom}, attente`)
  await capture(p, `renvoi-${nom}-attente`)

  // Arrêt pendant l'attente, puis relance : la main reste à l'élève.
  await champ.getByRole("button", { name: /Arrêter/ }).click()
  await p.locator(`${mise} .panne`).waitFor()
  check((await p.locator(`${mise} .panne`).innerText()).includes("Vous avez arrêté la réponse"), `${nom} : arrêter pendant l'attente rend la ligne d'arrêt`)
  const avant = await p.evaluate(() => window.__ask.length)
  await p.waitForTimeout(16000)
  check((await p.evaluate(() => window.__ask.length)) === avant, `${nom} : aucune tentative après cet arrêt`)
  await p.locator(`${mise} .panne`).getByRole("button", { name: "Relancer" }).click()

  // Le verrou se libère (40 s), la question part seule, sa réponse arrive sans geste.
  await p.locator(`${mise} .claire .actions-rep`).last().waitFor({ timeout: 120000 })
  const fil = await p.locator(`${mise} .fil`).innerText()
  check(fil.includes("Réponse du moteur doublé"), `${nom} : la réponse du renvoi arrive sans autre geste`)
  check((await p.locator(`${mise} .panne`).count()) === 0, `${nom} : aucune panne à la fin`)
  check((await texte(p, mise)).length === 0, `${nom} : aucune phrase à la fin`)
  const ask = await p.evaluate(() => window.__ask)
  const statuts = ask.map((x) => x.statut)
  const occupe = statuts.filter((x) => x === 409).length
  check(statuts[0] === 200 && statuts.at(-1) === 200 && occupe >= 2, `${nom} : 200, puis des 409, puis 200 (${statuts.join(", ")})`)
  const reprises = ask.slice(2)
  const pas = reprises.slice(1).map((x, i) => x.t - reprises[i].t)
  check(pas.every((d) => d >= 14500), `${nom} : au moins 15 s entre deux tentatives (${pas.map((d) => Math.round(d / 1000)).join(", ")} s)`)
  // Le navigateur journalise toute réponse non 2xx : exactement une ligne par 409 reçu (compte exact, pas un filtre).
  const lignes409 = s.consoleErrors.filter((e) => /status of 409/.test(String(e))).length
  check(lignes409 === occupe && s.consoleErrors.length === occupe, `${nom} : console, une ligne réseau par 409 et rien d'autre (${s.consoleErrors.length} lignes, ${occupe} 409)`)
  await capture(p, `renvoi-${nom}-fin`)
  await s.close()
}

const ORDI = ["ordinateur", { width: 1280, height: 860 }, ".cq-ordi"]
const TEL = ["telephone", { width: 390, height: 844 }, ".cq-tel"]
const TEL_REDUIT = ["telephone-reduit", { width: 390, height: 844 }, ".cq-tel", { reducedMotion: "reduce" }]

await Promise.all([ORDI, TEL, TEL_REDUIT].map(partieA))
if (process.env.MOTEUR) {
  for (const cas of [ORDI, TEL]) await partieB(cas)
}
done()
