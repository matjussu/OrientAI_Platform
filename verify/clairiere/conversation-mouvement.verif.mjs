/**
 * Mouvement de la conversation, mesuré image par image sur un tour joué en direct (charte du prototype, l. 170,
 * 252-275, 1404-1410 ; tableau l. 994-996) : apparition des étapes, repli des étapes à l'arrivée, cascade de la
 * réponse ; en mouvement réduit, ni repli ni décalage ni cascade, un fondu.
 *
 * Tour : F-R16 du palier 0 (trames réelles rejouées, src/lib/api/__fixtures__/trames_palier0_v2f.jsonl), précédé de
 * deux étapes ajoutées pour voir la cascade des étapes. Le flux est piloté depuis le script (window.__pousser).
 * Depuis l'ordre 2026-10-17-1610, le site montre les étapes à son pas (rythme-etapes.ts) : les contrôles s'ancrent sur
 * l'apparition de chaque étape (première image où elle existe), pas sur l'instant où le script la pousse.
 *
 * Symbole qui voyage (SymboleVoyageur.tsx, arbitrage Jarvis 15/10 22h14) : trajet d'étape en étape, repos exact sur la
 * place de l'étape en cours, pose sur l'image du badge Vérifié, puis disparition ; éclosion jusqu'à la pose.
 *
 * Témoin : CLAIRIERE_TEMOIN=sans_mouvement coupe les animations CSS et Element.animate ; chaque contrôle de mouvement
 * doit alors rougir.
 *   BASE=http://localhost:3141 node verify/clairiere/conversation-mouvement.verif.mjs
 */
import { readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const TEMOIN = process.env.CLAIRIERE_TEMOIN === "sans_mouvement"
const { check, done } = makeCheck()

const tour = readFileSync(new URL("../../src/lib/api/__fixtures__/trames_palier0_v2f.jsonl", import.meta.url), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .find((t) => t.id === "F-R16" && t.turn === 0)
const ajoutees = [
  { type: "etape", n: 101, texte: "je cherche la commune Rennes" },
  { type: "etape_fin", n: 101, trouve: null, erreur: null, texte: "" },
  { type: "etape", n: 102, texte: "je lis 3 fiches" },
  { type: "etape_fin", n: 102, trouve: null, erreur: null, texte: "" },
]
const avant = [...ajoutees, ...tour.trames.filter((t) => t.type === "etape" || t.type === "etape_fin")]
const apres = tour.trames.filter((t) => t.type !== "etape" && t.type !== "etape_fin")
const sse = (ts) => ts.map((t) => `data: ${JSON.stringify(t)}\n\n`).join("")

async function jouer(reducedMotion) {
  const s = await launchPage({ device: { width: 1280, height: 860 }, reducedMotion })
  const p = s.page
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
  await p.addInitScript((temoin) => {
    const vrai = window.fetch.bind(window)
    window.fetch = (entree, init) => {
      const url = entree instanceof Request ? entree.url : String(entree)
      if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
      const flux = new ReadableStream({ start: (c) => (window.__flux = c) })
      return Promise.resolve(new Response(flux, { status: 200, headers: { "content-type": "text/event-stream" } }))
    }
    window.__pousser = (texte, fin) => {
      window.__flux.enqueue(new TextEncoder().encode(texte))
      if (fin) window.__flux.close()
    }
    // Relevé à chaque image : étapes (opacité, décalage, hauteur de la liste), réponse montrée et ses blocs.
    window.__trace = []
    const releve = () => {
      const ol = document.querySelector(".cq-ordi .etapes")
      const lis = [...document.querySelectorAll(".cq-ordi .etapes .etape")]
      const montre = document.querySelector(".cq-ordi .claire.montre")
      const lire = (el) => {
        const cs = getComputedStyle(el)
        return { o: Number(cs.opacity), t: cs.transform }
      }
      const boite = (el) => {
        if (!el) return null
        const b = el.getBoundingClientRect()
        return { x: b.x, y: b.y, w: b.width }
      }
      const sym = document.querySelector(".cq-ordi .symbole-voyageur")
      window.__trace.push({
        t: performance.now(),
        sym: sym && getComputedStyle(sym).opacity !== "0" ? boite(sym) : null,
        nsym: document.querySelectorAll(".cq-ordi .symbole-voyageur").length,
        eclot: sym ? sym.getAnimations({ subtree: true }).filter((a) => a.animationName === "eclot" && a.playState === "running").length : 0,
        place: boite(document.querySelector(".cq-ordi .etape.cours .place-symbole")),
        img: boite([...document.querySelectorAll(".cq-ordi .claire.montre .verifie img")].at(-1)),
        ol: ol ? ol.getBoundingClientRect().height : null,
        etapes: lis.map(lire),
        montre: montre ? [...montre.children].map(lire) : null,
        cartes: montre ? [...montre.querySelectorAll(".carte-f")].map(lire) : null,
      })
      requestAnimationFrame(releve)
    }
    requestAnimationFrame(releve)
    if (temoin) {
      Element.prototype.animate = function () {
        return { cancel() {}, finish() {}, pause() {}, play() {}, onfinish: null, finished: Promise.resolve() }
      }
      document.addEventListener("DOMContentLoaded", () => {
        const st = document.createElement("style")
        st.textContent = "*,*::before,*::after{animation:none !important}"
        document.head.append(st)
      })
    }
  }, TEMOIN)
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  const champ = p.locator(".cq-ordi").getByLabel("Votre question")
  await champ.fill(tour.question)
  await p.locator(".cq-ordi").getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  await p.waitForFunction(() => Boolean(window.__flux))
  // Fin de la scène du passage depuis l'accueil (page-conversation.tsx, 420 ms) : avant, rien de Claire ne s'affiche, et
  // une étape poussée plus tôt n'apparaîtrait qu'à la fin de la scène (16/10 : opacité 0,999997 au relevé de 300 ms). Le
  // symbole du tour n'est rendu qu'une fois la scène finie.
  await p.waitForSelector(".cq-ordi .symbole-voyageur", { state: "attached" })
  // Étapes une par une, 400 ms d'écart ; puis la réponse.
  const t0 = []
  for (let i = 0; i < avant.length; i += 2) {
    t0.push(await p.evaluate(() => performance.now()))
    await p.evaluate(([a]) => window.__pousser(a, false), [sse(avant.slice(i, i + 2))])
    await p.waitForTimeout(400)
  }
  // La réponse part une fois toutes les étapes montrées à leur pas (rythme-etapes.ts) : poussée plus tôt, elle ferait
  // passer les dernières au pas pressé (240 ms), et les contrôles du symbole ci-dessous, qui supposent une étape en
  // cours stable plus de 350 ms, perdaient leur témoin (CLAIRIERE_TEMOIN=sans_mouvement restait vert, 17/10). Le pas
  // pressé est couvert par rythme-etapes.test.ts et mesuré par rythme.mesure.mjs (CADENCE).
  const nEtapes = avant.filter((t) => t.type === "etape").length
  await p.waitForFunction((n) => document.querySelectorAll(".cq-ordi .etapes .etape").length >= n, nEtapes, { timeout: 20000 })
  await p.waitForTimeout(600)
  const tDone = await p.evaluate(() => performance.now())
  await p.evaluate(([a]) => window.__pousser(a, true), [sse(apres)])
  await p.waitForSelector(".cq-ordi .claire.montre")
  await p.waitForTimeout(900)
  const trace = await p.evaluate(() => window.__trace)
  await s.close()
  return { trace, t0, tDone }
}

const translateY = (t) => (t === "none" ? 0 : Number(t.match(/matrix\(([^)]+)\)/)?.[1].split(",")[5] ?? 0))
/** Instant d'apparition de la k-ième étape (première image où la liste en compte k + 1). */
const apparitions = (trace) => [0, 1, 2].map((k) => trace.find((f) => f.etapes.length >= k + 1 && f.place)?.t ?? Infinity)

// ── Mouvement normal ──────────────────────────────────────────────────────────────────────────────
{
  const { trace, tDone } = await jouer("no-preference")
  const t0 = apparitions(trace)
  // Apparition d'une étape : la première image où elle existe est en dessous de son état final, puis elle y arrive.
  const premiere = trace.find((f) => f.t >= t0[1] && f.etapes.length >= 2)
  const e2 = premiere?.etapes[1]
  check(Boolean(e2) && e2.o < 0.9 && translateY(e2.t) > 0.5, `étape qui arrive : première image opacité ${e2?.o.toFixed(2)}, décalage ${translateY(e2?.t ?? "none").toFixed(2)} px (attendu < 0,9 et > 0,5)`)
  const tard = trace.find((f) => f.t > t0[1] + 300 && f.etapes.length >= 2)?.etapes[1]
  check(Boolean(tard) && tard.o === 1 && translateY(tard.t) === 0, `étape arrivée 300 ms après : opacité ${tard?.o}, décalage ${translateY(tard?.t ?? "none")} (attendu 1 et 0)`)
  // Repli : la liste rétrécit après le done, sans que la réponse soit montrée, jusqu'à disparaître.
  const apresDone = trace.filter((f) => f.t > tDone)
  const repli = apresDone.filter((f) => f.ol !== null && f.montre === null)
  const hauteurs = repli.map((f) => f.ol)
  const max = Math.max(...hauteurs)
  const min = Math.min(...hauteurs)
  check(repli.length >= 5 && max > 100 && min < max * 0.25, `repli : ${repli.length} images, hauteur de ${max.toFixed(0)} à ${min.toFixed(0)} px (attendu au moins 5 images, de plus de 100 px à moins du quart)`)
  check(apresDone.every((f) => !(f.ol !== null && f.montre !== null)), "repli : liste des étapes et réponse jamais montrées ensemble")
  // Cascade : à la première image de la réponse, le premier bloc commence, le quatrième attend encore.
  const m0 = apresDone.find((f) => f.montre)
  check(Boolean(m0) && m0.montre.length >= 4 && m0.montre[3].o === 0, `cascade : à l'arrivée, ${m0?.montre.length} blocs, le 4e à l'opacité ${m0?.montre[3]?.o} (attendu 0, il attend 320 ms)`)
  const mFin = apresDone.at(-1)
  const restes = mFin.montre.map((b, i) => ({ i, ...b })).filter((b) => b.o !== 1 || b.t !== "none")
  check(restes.length === 0, `cascade : tous les blocs à l'opacité 1, sans décalage, à la fin (restes : ${JSON.stringify(restes)})`)
  const cartes = apresDone.find((f) => f.cartes?.length >= 3 && f.cartes[0].o > 0 && f.cartes[2].o < f.cartes[0].o)
  check(Boolean(cartes), "cascade : la 3e carte en retard sur la 1re")

  // Symbole : un seul ; il voyage de la place de l'étape 1 à celle de l'étape 2, en passant entre les deux.
  check(trace.every((f) => f.nsym <= 1), "symbole : jamais plus d'un")
  const p1 = trace.find((f) => f.t > t0[0] + 300 && f.t < t0[1] && f.place)?.place
  // Pas des étapes (rythme-etapes.ts, RYTHME.pasEtape) : la 2e étape vient au moins 1 500 ms après la 1re, même poussée
  // 400 ms après elle par le script.
  check(t0[1] - t0[0] >= 1490, `pas : la 2e étape apparaît ${(t0[1] - t0[0]).toFixed(0)} ms après la 1re (attendu au moins 1 500 ms)`)
  const p2 = trace.find((f) => f.t > t0[1] + 350 && f.place)?.place
  const entre = trace.filter((f) => f.t > t0[1] && f.t < t0[1] + 300 && f.sym && p1 && p2 && f.sym.y > p1.y + 1 && f.sym.y < p2.y - 1)
  check(entre.length >= 3, `symbole : trajet de l'étape 1 à l'étape 2, ${entre.length} images entre les deux places (attendu au moins 3)`)
  const repos = trace.find((f) => f.t > t0[1] + 350 && f.sym && f.place)
  check(Boolean(repos) && Math.abs(repos.sym.x - repos.place.x) < 0.5 && Math.abs(repos.sym.y - repos.place.y) < 0.5 && Math.abs(repos.sym.w - 26) < 0.5, `symbole : au repos sur la place de l'étape en cours (écart ${repos ? [repos.sym.x - repos.place.x, repos.sym.y - repos.place.y].map((v) => v.toFixed(2)).join(", ") : "?"} px)`)
  const attente = trace.filter((f) => f.t < tDone && f.sym)
  check(attente.length > 0 && attente.every((f) => f.eclot > 0), "symbole : éclot pendant tout le tour")
  const pose = apresDone.find((f) => f.sym && f.img && Math.abs(f.sym.x - f.img.x) < 0.5 && Math.abs(f.sym.y - f.img.y) < 0.5 && Math.abs(f.sym.w - f.img.w) < 0.5)
  check(Boolean(pose) && pose.eclot === 0, `symbole : posé sur l'image du badge Vérifié (${pose ? `${pose.sym.w.toFixed(2)} px, éclosion ${pose.eclot}` : "jamais"})`)
  check(mFin.nsym === 0, "symbole : laisse la place à l'image du badge")
}

// ── Mouvement réduit ──────────────────────────────────────────────────────────────────────────────
if (!TEMOIN) {
  const { trace, tDone } = await jouer("reduce")
  const t0 = apparitions(trace)
  const e2 = trace.find((f) => f.t >= t0[1] && f.etapes.length >= 2)?.etapes[1]
  check(Boolean(e2) && translateY(e2.t) === 0, `réduit : étape qui arrive sans décalage (${translateY(e2?.t ?? "none")} px)`)
  const apresDone = trace.filter((f) => f.t > tDone)
  const m = apresDone.filter((f) => f.montre)
  // Après le done, les étapes encore en file arrivent au pas pressé : la liste peut grandir, jamais rétrécir.
  const avantMontre = apresDone.filter((f) => f.t < (m[0]?.t ?? Infinity) && f.ol !== null).map((f) => f.ol)
  const retrecit = avantMontre.some((h, i) => i > 0 && h < avantMontre[i - 1] - 0.5)
  check(m.length > 0 && !retrecit && m.every((f) => f.ol === null), `réduit : pas de repli des étapes (hauteurs avant la réponse : ${[...new Set(avantMontre)].join(", ") || "aucune"})`)
  check(m.length > 0 && m.every((f) => f.montre.every((b) => b.t === "none")), "réduit : aucun bloc décalé")
  check(Boolean(m[0]) && m[0].montre[0].o < 0.9 && m.at(-1).montre.every((b) => b.o === 1), `réduit : la réponse arrive en fondu (1re image ${m[0]?.montre[0].o.toFixed(2)}, attendu < 0,9 ; puis 1)`)
  const m0 = m[0]
  check(Boolean(m0) && m0.montre.length >= 4 && Math.abs(m0.montre[0].o - m0.montre[3].o) < 0.15, `réduit : pas de cascade (1er bloc ${m0?.montre[0].o.toFixed(2)}, 4e ${m0?.montre[3]?.o.toFixed(2)})`)
  // Symbole posé sans trajet : à chaque image, sur une place d'étape (ou absent).
  const places = trace.filter((f) => f.place).map((f) => f.place)
  const hors = trace.filter((f) => f.t < tDone && f.sym && !places.some((p) => Math.abs(p.x - f.sym.x) < 0.5 && Math.abs(p.y - f.sym.y) < 0.5))
  check(trace.some((f) => f.sym) && hors.length === 0, `réduit : symbole posé sans trajet (${hors.length} image(s) hors d'une place)`)
  check(trace.every((f) => f.eclot === 0), "réduit : pas d'éclosion")
}
done()
