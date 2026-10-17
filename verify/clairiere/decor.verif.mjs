/**
 * Écart du décor pré-calculé à l'atelier, écran par écran (fluidité étape 2a, ordre Jarvis 2026-10-16-2355 ; décision
 * Matteo 12954). La conformité compare le site à l'atelier DÉRIVÉ (mêmes images posées dans l'atelier,
 * ecarts-communs-decor.json) ; ce harnais mesure ce que cette dérivation change à l'atelier lui-même, donc l'écart réel
 * entre le flou rendu en direct et l'image :
 *   - halos : atelier contre atelier + images des halos ; verdict, au plus 2 niveaux sur 255 par canal (MAX_HALO) ;
 *   - suggestions sans backdrop-filter : atelier contre atelier sans ce flou, relevé (pas de seuil : le flou adoucissait
 *     le grain, l'écart est le grain lui-même) ;
 *   - grain : le bruit de la tuile n'est pas le même tirage que celui de l'atelier, une comparaison au pixel ne veut rien
 *     dire. Sur chaque surface à grain, contribution du grain seul (rendu avec moins rendu sans, grainDe) : moyenne (écart
 *     < 0,5 niveau de luminance) et énergie (écart-type, rapport tuile / atelier entre 0,9 et 1,1).
 * DPR=2 (défaut, celui des références) ou 3 (iPhone) : halos et grain seulement.
 *
 * Leviers (règle 9 du CLAUDE.md de Claudette) : VK_TEMOIN=halo-decale (images des halos décalées de 3 px) doit rougir
 * sur les halos ; VK_TEMOIN=grain-absent (tuile non posée, grain de l'atelier masqué) doit rougir sur l'énergie du grain.
 *
 *   [DPR=3] [ECRANS=motif] [VK_TEMOIN=halo-decale|grain-absent] node verify/clairiere/decor.verif.mjs
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"
import { tmpdir } from "node:os"

import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { construirePage, deriver } from "./references.mjs"
import { ici, lireManifestes } from "./lots.mjs"
import { servirPoliceLocale } from "./police.mjs"

const sharp = createRequire(createRequire(join(ici, "../../package.json")).resolve("next/package.json"))("sharp")
const MAX_HALO = 2
const DPR = Number(process.env.DPR || 2)
const TEMOIN = process.env.VK_TEMOIN || ""
const FILTRE = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null
const { check, done } = makeCheck()
const decor = JSON.parse(readFileSync(join(ici, "ecarts-communs-decor.json"), "utf8"))
const familles = Object.entries(decor).filter(([k]) => !k.startsWith("_"))
const ecrans = Object.values(lireManifestes())
  .filter((m) => familles.some(([, f]) => new RegExp(f.motif).test(m.ecran)))
  .filter((m) => !FILTRE || FILTRE.test(m.ecran))
const tmp = mkdtempSync(join(tmpdir(), "decor-"))
const b = await chromium.launch()

/** Dérivation des seules familles demandées, levier appliqué. */
function derivationDe(ecran, cles) {
  const styler = []
  for (const [cle, f] of familles) {
    if (!cles.some((c) => cle.startsWith(c)) || !new RegExp(f.motif).test(ecran)) continue
    for (const s of f.derivation.styler) {
      const proprietes = { ...s.proprietes }
      if (TEMOIN === "halo-decale" && cle.startsWith("decor-halo-")) proprietes.background = proprietes.background.replace(" 0 0 /", " 3px 3px /")
      if (TEMOIN === "grain-absent" && cle === "decor-grain") {
        if (s.selecteur === "svg.grain") proprietes.background = "none"
      }
      styler.push({ selecteur: s.selecteur, proprietes })
    }
  }
  return styler.length ? { styler } : null
}

async function rendre(m, derivation) {
  const p = await b.newPage({ viewport: { width: m.w, height: m.h }, deviceScaleFactor: DPR })
  await servirPoliceLocale(p)
  await p.goto(construirePage(m.ecran, tmp).url)
  await p.waitForLoadState("networkidle")
  await p.evaluate(() => document.fonts.ready)
  // Toujours par deriver, même sans rien à dériver : l'atelier rendu sans son passage (attente des images, deux images
  // d'animation) différait de lui-même au DPR 3, jusqu'à 50 niveaux sur une vingtaine de pixels d'icônes SVG de la barre
  // latérale (contrôle à dérivation vide, 17/10).
  await deriver(p, derivation ?? { styler: [] })
  const grains = await p.$$eval("svg.grain", (l) => l.map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })))
  const png = await p.screenshot({ clip: { x: 0, y: 0, width: m.w, height: m.h } })
  await p.close()
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true })
  return { data, info, grains }
}

function ecartPixels(a, c) {
  let max = 0
  let n2 = 0
  const ca = a.info.channels
  for (let i = 0; i < a.data.length; i += ca) {
    let d = 0
    for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(a.data[i + k] - c.data[i + k]))
    if (d > max) max = d
    if (d > MAX_HALO) n2++
  }
  return { max, au_dela: n2 }
}

/**
 * Contribution du grain dans un cadre : luminance du rendu avec grain moins celle du rendu sans grain (rien de peint),
 * le reste de l'écran étant identique des deux côtés. Moyenne (le grain assombrit ou éclaircit-il la surface ?) et
 * écart-type (son énergie). Mesuré sur le seul grain : une première version, sur la luminance du rendu entier, était
 * dominée par le texte et les icônes de la barre latérale (le levier grain-absent y faisait MONTER l'énergie, 17/10).
 */
function grainDe(r, sans, g) {
  const { width: W, channels: C } = r.info
  const x0 = Math.max(0, Math.round(g.x * DPR))
  const y0 = Math.max(0, Math.round(g.y * DPR))
  const x1 = Math.min(W, Math.round((g.x + g.w) * DPR))
  const y1 = Math.min(r.info.height, Math.round((g.y + g.h) * DPR))
  const L = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
  let s = 0
  let s2 = 0
  let n = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * C
      const h = L(r.data, i) - L(sans.data, i)
      s += h
      s2 += h * h
      n++
    }
  }
  return { moyenne: s / n, energie: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) }
}

const releve = []
for (const m of ecrans) {
  const orig = await rendre(m, null)
  const ligne = { ecran: m.ecran, dpr: DPR }
  const halos = derivationDe(m.ecran, ["decor-halo-"])
  if (halos) {
    const e = ecartPixels(orig, await rendre(m, halos))
    ligne.halos = e
    check(e.max <= MAX_HALO, `${m.ecran} halos : écart max ${e.max} (au plus ${MAX_HALO}), ${e.au_dela} pixels au-delà`)
  }
  const puces = DPR === 2 ? derivationDe(m.ecran, ["decor-puces"]) : null
  if (puces) ligne.puces = ecartPixels(orig, await rendre(m, puces))
  const grain = derivationDe(m.ecran, ["decor-grain"])
  if (grain) {
    const r = await rendre(m, grain)
    // Sans grain : l'élément reste (même composition, même mélange overlay), rien n'y est peint. Avec display: none, le
    // levier grain-absent laissait une énergie de 1,1 à 1,5 sur la barre latérale et la feuille du menu (17/10).
    const sans = await rendre(m, { styler: [{ selecteur: "svg.grain", proprietes: { background: "none" } }, { selecteur: "svg.grain > rect", proprietes: { display: "none" } }] })
    ligne.grain = orig.grains.map((g) => {
      const a = grainDe(orig, sans, g)
      const c = grainDe(r, sans, g)
      return { cadre: g, moyenne: [a.moyenne, c.moyenne].map((v) => +v.toFixed(3)), energie: [a.energie, c.energie].map((v) => +v.toFixed(3)), rapport: +(c.energie / a.energie).toFixed(3) }
    })
    for (const [i, g] of ligne.grain.entries()) {
      check(Math.abs(g.moyenne[1] - g.moyenne[0]) < 0.5, `${m.ecran} grain ${i + 1} : moyenne ${g.moyenne[0]} -> ${g.moyenne[1]} (écart < 0,5)`)
      check(g.rapport >= 0.9 && g.rapport <= 1.1, `${m.ecran} grain ${i + 1} : énergie ${g.energie[0]} -> ${g.energie[1]} (rapport ${g.rapport}, entre 0,9 et 1,1)`)
    }
  }
  releve.push(ligne)
  console.log(JSON.stringify(ligne))
}
await b.close()
if (process.env.SORTIE) writeFileSync(process.env.SORTIE, JSON.stringify(releve, null, 1))
check(releve.length > 0, `écrans relevés : ${releve.length} (au moins 1)`)
done()
