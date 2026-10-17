/**
 * Rythme des transitions entre pages et de la scène de Claire, image par image (ordre Jarvis 2026-10-17-1610, morceau 2
 * de la fluidité ; retours de Matteo du 16/10 : « l'animation quand on pose une question ou que Claire réfléchit est
 * bien mais tout est un peu saccadé ou trop rapide » ; « les transitions entre pages sont assez brusques »). Chromium à
 * l'ordinateur seulement (décision Matteo 12995). Relevé, pas verdict : chaque passage écrit un JSON dans SORTIE.
 *
 * A. pages : cinq navigations par la barre latérale (accueil, Échéances, Mes possibilités, Rendez-vous, Réglages,
 *    accueil). Pour chacune, depuis l'appui (pointerdown, heure de l'événement) : début de la transition de vue
 *    (startViewTransition), ready (première image animée), fin ; intervalles entre images (requestAnimationFrame) ;
 *    tâches longues et images longues (long-animation-frame) ; l'à-coup de départ est l'intervalle le plus long entre
 *    l'appui et ready.
 * B. claire : question posée à l'accueil, moteur doublé (CADENCE, ci-dessous), jusqu'à la réponse posée. À chaque
 *    image : étapes affichées (texte, en cours ou faite), symbole de Claire (position, opacité), bloc des étapes (hauteur),
 *    réponse montrée. On en tire la frise des états (combien de temps chacun reste à l'écran), les sauts du symbole et
 *    les images longues, avec l'événement du moteur qui les précède.
 *
 * Moteur doublé : trames réelles de L-fiche (fixtures/trames-L-fiche.json, moteur de prod du 16/10) rejouées selon une
 * cadence. Ce qui est mesuré de la cadence réelle (traces du moteur, ~/projets/OrientIA/results/multiversion/
 * 2026-10-01_v2f_juge/v2f__gatef.jsonl, 10 premiers tours, relevé du 17/10) : un outil dure 0 à 48 ms, donc chaque étape
 * et sa fin arrivent ensemble, et les outils d'un même appel du modèle s'enchaînent sans attente (src/v2/pipeline.py,
 * boucle sur m.tool_calls) ; filtre 0,52 à 1,08 s, puis 2,6 à 22 s de modèle et de vérification. Ce qui n'est PAS mesuré :
 * le découpage des appels du modèle en tours d'outils, et la durée de chacun ; la cadence par défaut est un modèle
 * (deux tours de deux outils) et se change par CADENCE.
 *
 *   BASE=http://localhost:4410 SORTIE=<dossier> [ETIQUETTE=apres] [SCENES=pages,claire] [PASSES=2] [LENT=1]
 *     [CADENCE="3000:1,2;6500:3,4;11000:fin"] node verify/clairiere/rythme.mesure.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { cpus, loadavg } from "node:os"
import { join } from "node:path"

import { launchPage } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const SORTIE = process.env.SORTIE
const ETIQUETTE = process.env.ETIQUETTE || "mesure"
const SCENES = (process.env.SCENES || "pages,claire").split(",")
const PASSES = Number(process.env.PASSES || 2)
const LENT = process.env.LENT || ""
const CADENCE = process.env.CADENCE || "3000:1,2;6500:3,4;11000:fin"
if (!SORTIE) throw new Error("SORTIE requis")
mkdirSync(SORTIE, { recursive: true })

const TAILLE = { width: 1280, height: 800 }
const STOCKAGE = { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }) }
const REEL = JSON.parse(readFileSync(new URL("./fixtures/trames-L-fiche.json", import.meta.url), "utf8"))

/** Cadence « t:n,n;t:fin » en lots de trames : étapes n (début et fin), puis tout le reste à « fin ». */
function lots() {
  return CADENCE.split(";").map((morceau) => {
    const [t, quoi] = morceau.split(":")
    const trames = quoi === "fin"
      ? REEL.trames.filter((x) => x.type !== "etape" && x.type !== "etape_fin")
      : quoi.split(",").map(Number).flatMap((n) => REEL.trames.filter((x) => (x.type === "etape" || x.type === "etape_fin") && x.n === n))
    return { t: Number(t), trames }
  })
}

/** Instrumentation commune, posée avant les scripts de la page : images, tâches longues, transitions de vue. */
function instrumenter() {
  window.__images = []
  window.__longues = []
  window.__loaf = []
  window.__vt = []
  window.__appuis = []
  const boucle = (t) => {
    window.__images.push(t)
    if (window.__echantillon) window.__echantillon(t)
    requestAnimationFrame(boucle)
  }
  requestAnimationFrame(boucle)
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longues.push({ t: e.startTime, d: e.duration }) }).observe({ type: "longtask", buffered: true })
  } catch {}
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__loaf.push({ t: e.startTime, d: e.duration, bloquant: e.blockingDuration, rendu: e.renderStart ? e.startTime + e.duration - e.renderStart : null, scripts: (e.scripts || []).slice(0, 3).map((s) => ({ d: Math.round(s.duration), source: (s.sourceFunctionName || "") + " " + (s.sourceURL || "").split("/").pop() + ":" + s.sourceCharPosition, invoker: s.invoker })) })
    }).observe({ type: "long-animation-frame", buffered: true })
  } catch {}
  addEventListener("pointerdown", (e) => window.__appuis.push(e.timeStamp), true)
  const orig = document.startViewTransition?.bind(document)
  if (orig) {
    document.startViewTransition = (arg) => {
      const e = { t0: performance.now() }
      window.__vt.push(e)
      const t = orig(arg)
      t.ready.then(() => { e.ready = performance.now() }, (err) => { e.err = String(err) })
      t.finished.then(() => { e.fin = performance.now() }, (err) => { e.err = String(err) })
      return t
    }
  }
}

/** Moteur doublé : flux ouvert à l'appel, chaque lot de trames envoyé à son instant ; l'instant d'envoi est noté. */
function doublure(lots) {
  window.__trames = []
  const vrai = window.fetch.bind(window)
  window.fetch = (entree, init) => {
    const url = String(entree instanceof Request ? entree.url : entree)
    if (url.includes("/api/v1/titre")) return Promise.resolve(new Response(JSON.stringify({ titre: "BUT Informatique à Blagnac" }), { status: 200, headers: { "content-type": "application/json" } }))
    if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
    const enc = new TextEncoder()
    const t0 = performance.now()
    window.__flux = t0
    return Promise.resolve(new Response(new ReadableStream({
      start(c) {
        lots.forEach((lot, i) => setTimeout(() => {
          window.__trames.push({ t: performance.now(), types: lot.trames.map((x) => x.type + (x.n ? x.n : "")) })
          lot.trames.forEach((x) => c.enqueue(enc.encode(`data: ${JSON.stringify(x)}\n\n`)))
          if (i === lots.length - 1) c.close()
        }, lot.t))
      },
    }), { status: 200, headers: { "content-type": "text/event-stream" } }))
  }
}

// Variantes d'étude (CSS injectée), pour attribuer un coût : VARIANTE=sans-flou, etc.
const VARIANTES = {
  "sans-flou": "@keyframes vt-sortie-accueil { to { opacity: 0; transform: scale(.985) } }",
  "sans-echelle": "@keyframes vt-sortie-accueil { to { opacity: 0; filter: blur(4px) } }",
  "sans-flou-ni-echelle": "@keyframes vt-sortie-accueil { to { opacity: 0 } }",
  "sans-sortie-accueil": "html[data-passage=question]::view-transition-old(.vt-contenu) { animation: none !important; opacity: 0 }",
  "sans-eclosion": ".anim-eclosion circle, .anim-eclosion .soleil, .etape.cours .reflet { animation: none !important; }",
}
const VARIANTE = process.env.VARIANTE || ""
if (VARIANTE && !VARIANTES[VARIANTE]) throw new Error(`variante inconnue : ${VARIANTE}`)
const cssEtude = (LENT ? `:root { --lent: ${LENT} !important; }` : "") + (VARIANTE ? VARIANTES[VARIANTE] : "")

async function ouvrir(extra) {
  const s = await launchPage({ device: TAILLE, navigateur: "chromium", initStorage: STOCKAGE })
  await s.page.addInitScript(instrumenter)
  if (extra) await s.page.addInitScript(extra.fn, extra.arg)
  if (cssEtude) await s.page.addInitScript((css) => { addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = css; document.head.append(st) }) }, cssEtude)
  return s
}

const stats = (xs) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return { n: s.length, med: +s[Math.floor(s.length / 2)].toFixed(1), p95: +s[Math.min(s.length - 1, Math.floor(s.length * 0.95))].toFixed(1), max: +s.at(-1).toFixed(1), plus20: s.filter((x) => x > 20).length }
}
const intervalles = (images, de, a) => {
  const out = []
  for (let i = 1; i < images.length; i++) if (images[i] > de && images[i - 1] < a) out.push({ t: images[i - 1], d: images[i] - images[i - 1] })
  return out
}

// ───── A. Transitions entre pages ─────
const PARCOURS = [
  ["/echeances", (b) => b.getByRole("link", { name: "Échéances" })],
  ["/mes-possibilites", (b) => b.getByRole("link", { name: /Mes possibilités/ })],
  ["/rendez-vous", (b) => b.getByRole("link", { name: /Rendez-vous/ })],
  ["/reglages", (b) => b.locator('a[href="/reglages"]').first()],
  ["/", (b) => b.locator("a.btn-nouvelle")],
]

async function pages(passe) {
  const s = await ouvrir()
  const p = s.page
  await p.goto(`${BASE}/`, { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  // Une première visite de chaque page, hors relevé : la mesure porte sur une navigation dont le code est chargé.
  for (const [route, lien] of PARCOURS) {
    await lien(p.locator(".cq-ordi .side")).click()
    await p.waitForURL((u) => u.pathname === route)
    await p.waitForTimeout(700)
  }
  // Avancement visible de chaque image : progression (courbe appliquée) des images old et new du contenu. Le saut d'une
  // image à la suivante est ce que l'œil voit comme un à-coup, plus que l'intervalle lui-même.
  await p.evaluate(() => {
    window.__avance = []
    window.__echantillon = (t) => {
      const a = document.getAnimations().filter((x) => /contenu-ordi/.test(x.effect?.pseudoElement ?? ""))
      if (!a.length) return
      const lire = (re) => { const x = a.find((y) => re.test(y.effect.pseudoElement)); return x ? +(x.effect.getComputedTiming().progress ?? 1).toFixed(3) : null }
      window.__avance.push({ t, old: lire(/old/), neu: lire(/new/) })
    }
  })
  const navs = []
  for (const [route, lien] of PARCOURS) {
    const avant = await p.evaluate(() => ({ vt: window.__vt.length, appuis: window.__appuis.length }))
    await lien(p.locator(".cq-ordi .side")).click()
    await p.waitForURL((u) => u.pathname === route)
    await p.waitForFunction((n) => window.__vt.length > n && window.__vt.at(-1).fin, avant.vt, { timeout: 5000 }).catch(() => {})
    await p.waitForTimeout(400)
    const r = await p.evaluate((av) => ({ appui: window.__appuis[av.appuis], vt: window.__vt[av.vt] ?? null, images: window.__images, longues: window.__longues, loaf: window.__loaf, avance: window.__avance }), avant)
    const fin = r.vt?.fin ?? r.appui + 1000
    const depart = r.vt?.ready ?? fin
    const avantAnim = intervalles(r.images, r.appui, depart)
    const pendant = intervalles(r.images, depart, fin)
    navs.push({
      vers: route,
      appui_vers_debut: r.vt ? +(r.vt.t0 - r.appui).toFixed(1) : null,
      appui_vers_ready: r.vt?.ready ? +(r.vt.ready - r.appui).toFixed(1) : null,
      appui_vers_fin: r.vt?.fin ? +(r.vt.fin - r.appui).toFixed(1) : null,
      acoup_depart: avantAnim.length ? +Math.max(...avantAnim.map((x) => x.d)).toFixed(1) : null,
      images_avant_anim: avantAnim.map((x) => +x.d.toFixed(1)),
      pendant: stats(pendant.map((x) => x.d)),
      images_longues: [...avantAnim, ...pendant].filter((x) => x.d > 20).map((x) => ({ t: +(x.t - r.appui).toFixed(0), d: +x.d.toFixed(0) })),
      // Progression de la courbe à chaque image (new : contenu entrant, old : sortant), et le plus grand saut entre deux.
      avance: r.avance.filter((x) => x.t >= r.appui && x.t <= fin + 20).map((x) => ({ t: +(x.t - r.appui).toFixed(0), old: x.old, neu: x.neu })),
      longues: r.longues.filter((x) => x.t + x.d > r.appui && x.t < fin).map((x) => ({ t: +(x.t - r.appui).toFixed(0), d: +x.d.toFixed(0) })),
      loaf: r.loaf.filter((x) => x.t + x.d > r.appui && x.t < fin).map((x) => ({ t: +(x.t - r.appui).toFixed(0), d: +x.d.toFixed(0), bloquant: +x.bloquant.toFixed(0), rendu: x.rendu === null ? null : +x.rendu.toFixed(0), scripts: x.scripts })),
    })
  }
  const erreurs = s.consoleErrors
  await s.close()
  return { scene: "pages", passe, charge: loadavg()[0], navs, erreurs }
}

// ───── B. Scène de Claire ─────
function echantillonneur() {
  window.__frise = []
  window.__ligne1 = []
  // Minuteries de la scène (420 ms, page-conversation.tsx) et de l'arrivée (320 ms, use-tour.ts) : instant d'armement.
  window.__minuteries = []
  const vrai = window.setTimeout
  window.setTimeout = (f, ms, ...a) => {
    if (ms === 420 || ms === 320) window.__minuteries.push({ t: performance.now(), ms })
    return vrai(f, ms, ...a)
  }
  let dernier = ""
  window.__demarrerEchantillon = () => {
    window.__envoi = performance.now()
    window.__echantillon = (t) => {
      const fil = document.querySelector(".cq-ordi .fil")
      const etapes = fil ? [...fil.querySelectorAll(".etapes .etape")].map((li) => (li.classList.contains("cours") ? "C " : "F ") + li.textContent.trim().slice(0, 48)) : []
      const ol = fil?.querySelector(".etapes")
      const sym = fil?.querySelector(".symbole-voyageur")
      const sr = sym?.getBoundingClientRect()
      const etat = {
        bulle: Boolean(document.querySelector(".cq-ordi .bulle-moi")) && !document.querySelector(".cq-ordi .heros"),
        vt: Boolean(document.documentElement.dataset.passage),
        etapes,
        hEtapes: ol ? Math.round(ol.getBoundingClientRect().height) : null,
        oEtapes: ol ? +getComputedStyle(ol).opacity : null,
        sym: sr ? { x: Math.round(sr.left), y: Math.round(sr.top), o: +getComputedStyle(sym).opacity, w: Math.round(sr.width) } : null,
        reponse: fil ? fil.querySelectorAll(".claire.montre").length : 0,
        verifie: Boolean(fil?.querySelector(".claire .verifie")),
      }
      // Première ligne des étapes, à chaque image (hors signature) : son texte et son opacité rendue, pour voir si la
      // ligne de lecture disparaît avant que la première étape du moteur n'apparaisse.
      const li0 = fil?.querySelector(".etapes .etape")
      if (li0) window.__ligne1.push({ t, texte: li0.textContent.trim().slice(0, 24), o: +getComputedStyle(li0).opacity, oTexte: +getComputedStyle(li0.querySelector(".reflet") ?? li0).opacity })
      const sig = JSON.stringify(etat)
      window.__frise.push({ t, ...(sig === dernier ? { meme: 1 } : etat) })
      dernier = sig
    }
  }
}

async function claire(passe) {
  const s = await ouvrir({ fn: doublure, arg: lots() })
  await s.page.addInitScript(echantillonneur)
  const p = s.page
  await p.goto(`${BASE}/`, { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  const champ = p.locator(".cq-ordi form.champ").first()
  await champ.locator("textarea").fill(REEL.question)
  await p.evaluate(() => window.__demarrerEchantillon())
  await champ.locator("textarea").press("Enter")
  await p.waitForURL(/\/conversation\//)
  await p.waitForFunction(() => document.querySelector(".cq-ordi .claire.montre .actions-rep"), null, { timeout: 30000 })
  await p.waitForTimeout(1500)
  const r = await p.evaluate(() => ({ envoi: window.__envoi, flux: window.__flux, trames: window.__trames, frise: window.__frise, images: window.__images, longues: window.__longues, loaf: window.__loaf, vt: window.__vt, minuteries: window.__minuteries, ligne1: window.__ligne1 }))
  const erreurs = s.consoleErrors
  await s.close()

  // Frise des états : un état qui dure, de son apparition au suivant (images identiques fusionnées).
  const t0 = r.envoi
  const etats = []
  let cour = null
  for (const e of r.frise) {
    if (e.meme) continue
    const resume = { etapes: e.etapes, reponse: e.reponse, verifie: e.verifie, bulle: e.bulle, symVisible: e.sym ? e.sym.o > 0.5 : false }
    const cle = JSON.stringify(resume)
    if (cour && cour.cle === cle) continue
    if (cour) cour.duree = +(e.t - cour.t).toFixed(0)
    cour = { cle, t: e.t, ...resume }
    etats.push(cour)
  }
  if (cour) cour.duree = null
  // Sauts du symbole : déplacement d'une image à la suivante (sans animation, un saut ; en FLIP, la courbe donne au plus
  // ~1/4 du trajet par image au milieu de 240 ms).
  const deplacements = []
  let prec = null
  for (const e of r.frise) {
    if (e.meme) continue
    if (e.sym && prec?.sym) {
      const d = Math.hypot(e.sym.x - prec.sym.x, e.sym.y - prec.sym.y)
      if (d >= 1) deplacements.push({ t: +(e.t - t0).toFixed(0), d: +d.toFixed(0) })
    }
    if (e.sym?.o === 0 && prec?.sym?.o > 0) deplacements.push({ t: +(e.t - t0).toFixed(0), efface: true })
    prec = e
  }
  const fin = r.frise.at(-1)?.t ?? t0
  const imgs = intervalles(r.images, t0, fin)
  const rel = (t) => +(t - t0).toFixed(0)
  return {
    scene: "claire",
    passe,
    charge: loadavg()[0],
    cadence: CADENCE,
    flux_ouvert: r.flux ? rel(r.flux) : null,
    trames: r.trames.map((x) => ({ t: rel(x.t), types: x.types })),
    minuteries: r.minuteries.filter((x) => x.t > t0).map((x) => ({ t: rel(x.t), ms: x.ms })),
    transition: r.vt.map((v) => ({ debut: rel(v.t0), ready: v.ready ? rel(v.ready) : null, fin: v.fin ? rel(v.fin) : null })),
    etats: etats.map((e) => ({ t: rel(e.t), duree: e.duree, bulle: e.bulle, etapes: e.etapes, reponse: e.reponse, verifie: e.verifie, symVisible: e.symVisible })),
    symbole: deplacements,
    // Passage de la ligne de lecture à la première étape : opacité minimale de la ligne (ou de son texte) dans les
    // 300 ms qui suivent le changement de texte, et images où la ligne manque.
    lecture_vers_etape: (() => {
      const l = r.ligne1
      const i = l.findIndex((x, k) => k > 0 && x.texte !== l[k - 1].texte && /Claire lit/.test(l[k - 1].texte))
      if (i < 0) return null
      const fen = l.filter((x) => x.t >= l[i].t && x.t < l[i].t + 300)
      return { t: rel(l[i].t), opacite_min_ligne: Math.min(...fen.map((x) => x.o)), opacite_min_texte: Math.min(...fen.map((x) => x.oTexte)), avant: l[i - 1].o }
    })(),
    images: stats(imgs.map((x) => x.d)),
    images_longues: imgs.filter((x) => x.d > 20).map((x) => ({ t: rel(x.t), d: +x.d.toFixed(0) })),
    longues: r.longues.filter((x) => x.t > t0).map((x) => ({ t: rel(x.t), d: +x.d.toFixed(0) })),
    loaf: r.loaf.filter((x) => x.t > t0).map((x) => ({ t: rel(x.t), d: +x.d.toFixed(0), bloquant: +x.bloquant.toFixed(0), scripts: x.scripts })),
    erreurs,
  }
}

console.log(`${ETIQUETTE} : ${BASE}, charge ${loadavg()[0].toFixed(2)} (${cpus().length} cœurs)`)
for (let passe = 1; passe <= PASSES; passe++) {
  for (const scene of SCENES) {
    const r = scene === "pages" ? await pages(passe) : await claire(passe)
    const f = join(SORTIE, `${ETIQUETTE}-${scene}-${passe}.json`)
    writeFileSync(f, JSON.stringify(r, null, 1))
    console.log(`  ${scene} passe ${passe} -> ${f} (charge ${r.charge.toFixed(2)}, ${r.erreurs.length} erreur(s) console)`)
  }
}
