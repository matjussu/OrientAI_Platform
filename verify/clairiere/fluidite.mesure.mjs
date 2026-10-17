/**
 * Diagnostic de fluidité (ordre 2026-10-16-2115, étape 1) : sépare « ça rame » (images perdues, tâches longues, coût de
 * peinture) de « ça manque de mouvement », page par page, au téléphone simulé (390 x 844, tactile, processeur ralenti
 * x4) et à l'ordinateur (1280 x 800). Chromium seul : les traces de performance (CDP) n'existent que là.
 *
 * Par scène et par variante :
 *   - images : intervalles entre deux requestAnimationFrame pendant le geste (p50, p95, max, part au-dessus de 20 ms,
 *     soit plus d'une image perdue à 60 Hz) ;
 *   - tâches longues (PerformanceObserver longtask) et CLS (layout-shift) pendant le geste ;
 *   - coût de peinture : durées Paint, RasterTask, Layerize, PrePaint, Layout, UpdateLayoutTree de la trace ;
 *   - dérive : pour les éléments du conteneur défilant (profondeur 1 à 3), écart maximal de leur position dans le
 *     contenu (haut de la boîte + défilement) pendant le geste. Un élément qui « bouge » au défilement a une dérive > 1 px.
 * Variantes d'attribution (leviers posés par une feuille injectée, jamais par le code) : base, sans-grain (.grain
 * masqué), sans-flou (filter et backdrop-filter retirés partout), sans-ombre, sans-fondu (fondus du bas et des bords),
 * sans-anim (animations CSS), sans-champ (champ flottant de la conversation), sans-degrade (images de fond), sans-melange
 * (mix-blend-mode : grain en overlay, halos dorés en screen), sans-ombre-feuille et sans-ombre-page (ombres de la feuille
 * du menu et de la page d'accueil du téléphone), calque-feuille, calque-voile, calques (will-change) ; ces six : étape 2a.
 *
 * Limite : navigateur sans écran sous WSL, tramage logiciel. Les chiffres comparent les pages et les variantes entre
 * elles ; ils ne disent pas ce que fait un iPhone (protocole de recette sur téléphone dans le rapport).
 *
 *   BASE=http://localhost:4410 SORTIE=<dossier> [APPAREILS=tel,ordi] [VARIANTES=base,sans-grain,sans-flou] \
 *     [SCENES=accueil,conversation,possibilites,echeances,rendez-vous,menu,barre] \
 *     [TRAMES=~/projets/_orientai-ref/clairiere-reel/sources/trames_live.jsonl] node verify/clairiere/fluidite.mesure.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

import { launchPage } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const SORTIE = process.env.SORTIE || "fluidite"
const APPAREILS = (process.env.APPAREILS || "tel,ordi").split(",")
// webkit : moteur de Safari, sans CDP (ni ralenti, ni trace) ; défilement à la molette, images et dérive seulement.
const NAVIGATEUR = process.env.NAVIGATEUR || "chromium"
const WK = NAVIGATEUR === "webkit"
const VARIANTES = (process.env.VARIANTES || "base,sans-grain,sans-flou").split(",")
const REF = join(homedir(), "projets/_orientai-ref/clairiere-reel/sources")
const TRAMES = process.env.TRAMES || join(REF, "trames_live.jsonl")
const FICHES = process.env.FICHES || join(REF, "fiches.json")
mkdirSync(SORTIE, { recursive: true })

const VARIANTE_CSS = {
  base: null,
  "sans-grain": ".grain { display: none !important; }",
  "sans-flou": "* { filter: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }",
  "sans-ombre": "* { box-shadow: none !important; text-shadow: none !important; }",
  "sans-fondu": ".fondu-bas, [data-fondu] { display: none !important; }",
  "sans-anim": "*, *::before, *::after { animation: none !important; }",
  "sans-champ": ".lecture form.champ { display: none !important; }",
  "sans-degrade": "* { background-image: none !important; }",
  // Scène « barre » (étape 2b) : coût du découpage arrondi des groupes du contenu, puis de tout découpage.
  "vt-sans-arrondi": "::view-transition-group(*) { border-radius: 0 !important; }",
  "vt-sans-decoupe": "::view-transition-group(*) { border-radius: 0 !important; overflow: visible !important; }",
  "vt-sans-fond": "::view-transition-group(*) { background: none !important; }",
  "vt-sans-taille": "::view-transition-group(contenu-barre), ::view-transition-group(contenu-centre), ::view-transition-group(logo) { animation: none !important; }",
  "sans-melange": "* { mix-blend-mode: normal !important; }",
  "sans-ombre-feuille": "nav[aria-label='Menu'] { box-shadow: none !important; }",
  "sans-ombre-page": ".heros, .heros * { box-shadow: none !important; }",
  "calque-feuille": "nav[aria-label='Menu'] { will-change: transform; }",
  "calque-voile": "button[aria-label='Fermer le menu'] { will-change: opacity; }",
  "calques": "nav[aria-label='Menu'] { will-change: transform; } button[aria-label='Fermer le menu'] { will-change: opacity; } .heros { will-change: transform; }",
}

// Données : une conversation réelle à 54 cartes (L-nombreux) et 12 formations réelles sauvegardées.
const tours = readFileSync(TRAMES, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((l) => l.id === "L-nombreux")
const fiches = Object.values(JSON.parse(readFileSync(FICHES, "utf8"))).flatMap((x) => x.corps?.fiches ?? []).filter((f) => f.espace === "psup")
const items = fiches.slice(0, 12).map((f) => ({
  id: f.id,
  ajoute_le: "2026-10-16T10:00:00.000Z",
  maj_le: "2026-10-16T10:00:00.000Z",
  instantane: {
    nom: f.nom, etablissement: f.etablissement, commune: f.commune, espace: f.espace, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine,
    places: f.rubriques?.places ? { valeur: f.rubriques.places.valeur, session: f.rubriques.places.session } : null,
    taux_acces: f.rubriques?.taux_acces ? { valeur: f.rubriques.taux_acces.valeur, session: f.rubriques.taux_acces.session } : null,
  },
}))
const t0 = new Date().toISOString()
const conversations = ["Licence ou BUT info à Toulouse", "Devenir kiné : le parcours", "Prépa MPSI : mes chances"].map((title, i) => ({
  id: `c${i}`, title, createdAt: t0, updatedAt: t0,
  messages: [{ id: `m${i}a`, role: "user", content: title, createdAt: t0 }, { id: `m${i}b`, role: "assistant", content: "Réponse.", createdAt: t0 }],
}))
const STOCKAGE = {
  orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }),
  orientai_history_v2: JSON.stringify({ version: 2, conversations }),
  orientai_possibilites_v1: JSON.stringify({ version: 1, items }),
}

/** Relais doublé : le flux du moteur est remplacé par les trames enregistrées (lecture seule sur le moteur). */
function doublure(files) {
  window.__files = files
  const vrai = window.fetch.bind(window)
  window.fetch = (entree, init) => {
    const url = String(entree instanceof Request ? entree.url : entree)
    const route = Object.keys(window.__files).find((r) => url.includes(r))
    if (!route) return vrai(entree, init)
    const sc = window.__files[route].shift()
    if (!sc) return Promise.resolve(new Response("{}", { status: 500, headers: { "content-type": "application/json" } }))
    if (sc.statut) return Promise.resolve(new Response(JSON.stringify(sc.corps), { status: sc.statut, headers: { "content-type": "application/json" } }))
    const corps = sc.sse.map((x) => `data: ${JSON.stringify(x)}\n\n`).join("")
    return Promise.resolve(new Response(new ReadableStream({ start(c) { setTimeout(() => { c.enqueue(new TextEncoder().encode(corps)); c.close() }, 300) } }), { status: 200, headers: { "content-type": "text/event-stream" } }))
  }
}

const finAnimations = (page) =>
  page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))), new Promise((r) => setTimeout(r, 5000))]))

/** Instrumentation dans la page : images, tâches longues, décalages, dérive des éléments du conteneur. */
function demarrer(selDefilant) {
  const m = { images: [], longues: [], cls: 0, clsHorsGeste: 0, derive: 0, deriveX: 0, pire: null, suivis: 0, defileMax: 0 }
  window.__m = m
  window.__run = true
  const c = selDefilant ? document.querySelector(selDefilant) : null
  const suivis = []
  if (c) {
    const parcourir = (el, d) => {
      for (const e of el.children) {
        if (suivis.length >= 80) return
        if (e.getClientRects().length) suivis.push(e)
        if (d < 3) parcourir(e, d + 1)
      }
    }
    parcourir(c, 1)
  }
  const pos = () => {
    const rc = c.getBoundingClientRect()
    return suivis.map((e) => {
      const r = e.getBoundingClientRect()
      return [r.top - rc.top + c.scrollTop, r.left - rc.left + c.scrollLeft]
    })
  }
  const depart = c ? pos() : []
  m.suivis = suivis.length
  let der = performance.now()
  const boucle = (t) => {
    m.images.push(t - der)
    der = t
    if (c) {
      m.defileMax = Math.max(m.defileMax, c.scrollTop)
      pos().forEach(([y, x], i) => {
        const dy = Math.abs(y - depart[i][0])
        const dx = Math.abs(x - depart[i][1])
        if (dy > m.derive) {
          m.derive = dy
          const e = suivis[i]
          m.pire = `${e.localName}.${String(e.className).slice(0, 40)}`
        }
        if (dx > m.deriveX) m.deriveX = dx
      })
    }
    if (window.__run) requestAnimationFrame(boucle)
  }
  requestAnimationFrame((t) => {
    der = t
    requestAnimationFrame(boucle)
  })
  // WebKit n'a ni longtask ni layout-shift : comptes à 0, signalés comme non mesurés dans le rapport.
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => m.longues.push(e.duration))).observe({ type: "longtask" })
    // cls : tous les décalages ; cls_hors_geste : sans ceux qui suivent un geste de moins de 500 ms (hadRecentInput), la
    // définition du CLS des navigateurs (étape 2b : la barre latérale se referme en 320 ms après le clic).
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { m.cls += e.value; if (!e.hadRecentInput) m.clsHorsGeste += e.value })).observe({ type: "layout-shift" })
  } catch {}
}

const NOMS_TRACE = ["Paint", "RasterTask", "Layerize", "PrePaint", "Layout", "UpdateLayoutTree", "FunctionCall"]

function lireTrace(buf) {
  const brut = JSON.parse(buf.toString())
  const ev = Array.isArray(brut) ? brut : (brut.traceEvents ?? [])
  const somme = Object.fromEntries(NOMS_TRACE.map((n) => [n, 0]))
  const nb = Object.fromEntries(NOMS_TRACE.map((n) => [n, 0]))
  for (const e of ev) {
    if (e.ph === "X" && e.name in somme) {
      somme[e.name] += (e.dur ?? 0) / 1000
      nb[e.name]++
    }
  }
  return { evenements: ev.length, ms: Object.fromEntries(Object.entries(somme).map(([k, v]) => [k, Math.round(v)])), nb }
}

const quantile = (xs, q) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0
}

async function mesurer(s, cdp, selDefilant, geste) {
  const { page, browser } = s
  await page.evaluate(demarrer, selDefilant)
  if (!WK) await browser.startTracing(page, { categories: ["devtools.timeline", "disabled-by-default-devtools.timeline"] })
  const debut = Date.now()
  await geste()
  const duree = Date.now() - debut
  const trace = WK ? { evenements: 0, ms: {}, nb: {} } : lireTrace(await browser.stopTracing())
  const m = await page.evaluate(() => {
    window.__run = false
    return window.__m
  })
  const im = m.images.slice(1)
  return {
    duree_ms: duree,
    images: im.length,
    ips: Math.round((im.length / (im.reduce((a, b) => a + b, 0) || 1)) * 1000),
    p50: +quantile(im, 0.5).toFixed(1),
    p95: +quantile(im, 0.95).toFixed(1),
    max: +Math.max(0, ...im).toFixed(1),
    part_20ms: +(im.filter((x) => x > 20).length / (im.length || 1)).toFixed(3),
    longues: m.longues.length,
    longues_ms: Math.round(m.longues.reduce((a, b) => a + b, 0)),
    cls: +m.cls.toFixed(4),
    cls_hors_geste: +m.clsHorsGeste.toFixed(4),
    derive_px: +m.derive.toFixed(2),
    derive_x_px: +m.deriveX.toFixed(2),
    pire: m.pire,
    suivis: m.suivis,
    defile_max: Math.round(m.defileMax),
    trace: trace.ms,
    peintures: trace.nb.Paint,
    evenements_trace: trace.evenements,
  }
}

/** Défilement synthétique (CDP) au centre du conteneur : vers le bas puis retour. */
async function defiler(page, cdp, sel, tel) {
  const b = await page.$eval(sel, (e) => {
    const r = e.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: e.scrollHeight - e.clientHeight }
  })
  const distance = Math.min(1600, Math.max(200, b.h))
  for (const sens of [-1, 1]) {
    if (WK) {
      await page.mouse.move(b.x, b.y)
      for (let k = 0; k < 40; k++) {
        await page.mouse.wheel(0, -sens * 40)
        await page.waitForTimeout(16)
      }
    } else if (tel) {
      // Doigt réel (CDP) : 4 glissés de 300 px en 250 ms chacun, comme un pouce qui feuillette.
      for (let k = 0; k < 4; k++) {
        const x = Math.round(b.x)
        const y0 = Math.round(b.y + (sens < 0 ? 150 : -150))
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0 }] })
        for (let i = 1; i <= 15; i++) {
          await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y0 - sens * -20 * i }] })
          await page.waitForTimeout(16)
        }
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
        await page.waitForTimeout(150)
      }
    } else {
      await cdp.send("Input.synthesizeScrollGesture", { x: Math.round(b.x), y: Math.round(b.y), yDistance: sens * distance, speed: 1400, gestureSourceType: "mouse" })
    }
    await page.waitForTimeout(500)
  }
  return b.h
}

const mise = (tel) => (tel ? ".cq-tel" : ".cq-ordi")

const SCENES = {
  // Témoin d'instrument : une page nue qui défile (texte seul, aucun effet). Ce que le navigateur sait faire sur cette
  // machine ; une page du site n'est jugée lente que par écart à ce témoin.
  temoin: {
    route: "/accessibilite",
    preparer: async (page) =>
      page.evaluate(() => {
        document.body.innerHTML = `<div class="temoin" style="height:100vh;overflow-y:auto;padding:16px;font:16px system-ui">${"<p>Texte témoin, sans effet ni image, pour mesurer le navigateur seul.</p>".repeat(300)}</div>`
      }),
    defilant: () => ".temoin",
    defiler: true,
  },
  accueil: { route: "/", defilant: null, geste: async (page) => page.waitForTimeout(1500) },
  conversation: {
    route: "/",
    preparer: async (page, tel) => {
      const champ = page.locator(mise(tel)).getByLabel("Votre question")
      await champ.fill(tours[0].question)
      await page.locator(mise(tel)).getByRole("button", { name: "Envoyer" }).click()
      await page.waitForURL(/\/conversation\//)
      await page.waitForFunction((m) => document.querySelector(`${m} .claire .actions-rep`), mise(tel), { timeout: 30000 })
      await finAnimations(page)
    },
    defilant: (tel) => `${mise(tel)} .fil`,
    defiler: true,
  },
  possibilites: { route: "/mes-possibilites", defilant: (tel) => `${mise(tel)} .poss-defile`, defiler: true },
  echeances: { route: "/echeances", defilant: (tel) => `${mise(tel)} .ech-defile`, defiler: true },
  "rendez-vous": { route: "/rendez-vous", defilant: (tel) => `${mise(tel)} .rdv-defile`, defiler: true },
  menu: {
    tel: true,
    route: "/",
    geste: async (page) => {
      await page.locator(".cq-tel").getByRole("button", { name: "Menu", exact: true }).click()
      await page.waitForTimeout(700)
      // Le voile est sous la feuille : on touche sa partie visible, au-dessus d'elle.
      await page.mouse.click(195, 60)
      await page.waitForTimeout(700)
    },
  },
  barre: {
    ordi: true,
    route: "/",
    geste: async (page) => {
      await page.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click()
      await page.waitForTimeout(700)
      await page.locator(".cq-ordi").getByRole("button", { name: "Afficher le menu" }).first().click()
      await page.waitForTimeout(700)
    },
  },
  navigation: {
    route: "/echeances",
    geste: async (page, tel) => {
      if (tel) return page.waitForTimeout(10)
      for (const nom of ["Mes possibilités", "Rendez-vous", "Échéances"]) {
        await page.locator(".cq-ordi nav.side").getByRole("link", { name: new RegExp(nom) }).click()
        await page.waitForTimeout(900)
      }
    },
  },
}
const NOMS = (process.env.SCENES || Object.keys(SCENES).join(",")).split(",")

const resultats = []
for (const app of APPAREILS) {
  const tel = app === "tel"
  for (const nom of NOMS) {
    const sc = SCENES[nom]
    if ((sc.tel && !tel) || (sc.ordi && tel)) continue
    for (const variante of VARIANTES) {
      const s = await launchPage({ device: tel ? "mobile" : "desktop", hasTouch: tel, initStorage: STOCKAGE, navigateur: NAVIGATEUR })
      const { page } = s
      try {
        await page.addInitScript(doublure, { "/api/v1/ask/stream": tours.map((t) => ({ sse: t.trames })), "/api/v1/titre": [{ statut: 500, corps: {} }] })
        if (VARIANTE_CSS[variante]) await page.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: css }))), VARIANTE_CSS[variante])
        const cdp = WK ? null : await page.context().newCDPSession(page)
        await page.goto(BASE + sc.route, { waitUntil: "networkidle" })
        if (nom !== "temoin") await page.waitForFunction(() => document.documentElement.dataset.coquille === "prete")
        await finAnimations(page)
        if (sc.preparer) await sc.preparer(page, tel)
        if (tel && !WK) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
        const sel = typeof sc.defilant === "function" ? sc.defilant(tel) : null
        let hauteur = null
        const r = await mesurer(s, cdp, sel, async () => {
          if (sc.defiler) hauteur = await defiler(page, cdp, sel, tel)
          else await sc.geste(page, tel)
        })
        const ligne = { navigateur: NAVIGATEUR, appareil: app, scene: nom, variante, hauteur_defilable: hauteur, ...r }
        resultats.push(ligne)
        console.log(`${app.padEnd(4)} ${nom.padEnd(12)} ${variante.padEnd(10)} h=${hauteur} ev=${r.evenements_trace} ips=${r.ips} p95=${r.p95} max=${r.max} >20ms=${(r.part_20ms * 100).toFixed(0)}% longues=${r.longues}/${r.longues_ms}ms cls=${r.cls}/${r.cls_hors_geste} defile=${r.defile_max}/${r.suivis}el derive=${r.derive_px}px(${r.pire}) x=${r.derive_x_px} peint=${r.trace.Paint}ms/${r.peintures} raster=${r.trace.RasterTask}ms layout=${r.trace.Layout}ms style=${r.trace.UpdateLayoutTree}ms`)
      } catch (e) {
        console.log(`${app} ${nom} ${variante} ERREUR ${String(e).slice(0, 300)}`)
        resultats.push({ appareil: app, scene: nom, variante, erreur: String(e).slice(0, 300) })
      }
      await s.close()
    }
  }
}
writeFileSync(join(SORTIE, `fluidite-${NAVIGATEUR}.json`), JSON.stringify(resultats, null, 1))
