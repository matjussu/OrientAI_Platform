/**
 * Témoins de la référence dérivée (conditions de l'accord Jarvis du 15/10 21h12) : pour chaque écran dérivé, la capture
 * du site doit DIFFÉRER de la référence rendue avec un retrait de trop (le premier titre de la réponse, `.essentiel`)
 * et de chaque référence à laquelle il manque un des retraits, styles ou déplacements déclarés ; un écran qui déplace
 * doit aussi rougir avec un déplacement de trop (accord du 15/10 23h33). Sinon, la dérivation déclarée ne serait pas
 * la seule qui convienne, et le vert de conformite.spec.mjs ne prouverait rien sur elle.
 *
 * Lancer après conformite.spec.mjs avec VK_CAPTURES=<dossier> (captures du site, avant masques) :
 *   VK_CAPTURES=<dossier> node verify/clairiere/derivation.verif.mjs
 */
import { mkdtempSync, readFileSync, existsSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"

import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { construirePage, deriver, nomMasque, nomReference } from "./references.mjs"
import { poserMasques } from "./zones.mjs"
import { compterEcarts } from "./exact.mjs"
import { ici, lireEcartsAcceptes, lireManifestes } from "./lots.mjs"
import { servirPoliceLocale } from "./police.mjs"

const captures = process.env.VK_CAPTURES
if (!captures) throw new Error("VK_CAPTURES requis (captures du site par conformite.spec.mjs)")
const { check, done } = makeCheck()
const ecarts = lireEcartsAcceptes()
const manifeste = lireManifestes()
const tmp = mkdtempSync(join(tmpdir(), "derivation-"))
const SELECTEURS_DECOR = new Set(
  Object.entries(JSON.parse(readFileSync(join(ici, "ecarts-communs-decor.json"), "utf8")))
    .filter(([k]) => !k.startsWith("_"))
    .flatMap(([, f]) => f.derivation.styler.map((x) => x.selecteur)),
)
const b = await chromium.launch()

// Écran dérivé ET à zone acceptée (2.3 téléphone) : masques posés des deux côtés, comme la spec (references.mjs pose les
// masques sur la page dérivée) ; la capture comparée est alors la capture masquée.
// Mouvement réduit déclaré (5.2, carrousel) : la page est rendue comme references.mjs l'a capturée, sinon le contrôle
// compare un instant quelconque de l'animation (138 821 pixels sur Pos-2-vide-ordi, 16/10).
const reduit = (ecran) => [ecarts[ecran]?.nature ?? []].flat().includes("mouvement réduit")
async function rendre(ecran, m, derivation) {
  const p = await b.newPage({ viewport: { width: m.w, height: m.h }, deviceScaleFactor: 2, reducedMotion: reduit(ecran) ? "reduce" : "no-preference" })
  await servirPoliceLocale(p)
  await p.goto(construirePage(ecran, tmp).url)
  await p.evaluate(() => document.fonts.ready)
  await deriver(p, derivation)
  if (m.masque) await poserMasques(p, m.masque.zones)
  const png = await p.screenshot({ clip: { x: 0, y: 0, width: m.w, height: m.h } })
  await p.close()
  return png
}

const sans = (d, cle, i) => ({ ...d, [cle]: d[cle].filter((_, k) => k !== i) })
let ecrans = 0
for (const [ecran, e] of Object.entries(ecarts)) {
  if (!e.derivation) continue
  const ref = nomReference(ecran)
  const m = manifeste[ref]
  const site = join(captures, m.masque ? nomMasque(ref) : ref)
  if (!existsSync(site)) {
    check(false, `${ecran} : capture du site absente (${site})`)
    continue
  }
  ecrans++
  const capture = readFileSync(site)
  const ctx = await b.newContext()
  const exacte = await compterEcarts(ctx, capture, await rendre(ecran, m, e.derivation))
  check(exacte.pixels === 0, `${ecran} : contrôle, la dérivation déclarée donne ${exacte.pixels} pixel(s) d'écart (attendu 0)`)
  // Élément retiré en trop : l'essentiel, ou celui que l'écran déclare (`temoin_trop`) quand l'essentiel est hors de la
  // fenêtre (écrans vus en bas de réponse, 3.3 : le retirer ne change aucun pixel visible, mesure du 16/10).
  // Écran que seul le décor pré-calculé dérive (étape 2a, 17/10 : accueil, Échéances, Réglages, Ver-1 téléphone...) :
  // l'essentiel y est absent ou hors de la fenêtre ; les textes et boutons sont retirés en trop (jamais un élément que le
  // décor style, sinon la dérivation échouerait avant de comparer). Le contrôle qui compte pour ces écrans est celui de
  // chaque style manquant, plus bas.
  const decorSeul = Object.keys(e.derivation).every((k) => k === "styler") && e.derivation.styler.every((x) => SELECTEURS_DECOR.has(x.selecteur))
  const enTrop = e.derivation.temoin_trop ?? (decorSeul ? "h1, h2, h3, p, li, button" : ".essentiel")
  const trop = { ...e.derivation, retirer: [...(e.derivation.retirer ?? []), enTrop] }
  const t = await compterEcarts(ctx, capture, await rendre(ecran, m, trop))
  check(t.pixels > 0, `${ecran} : un retrait de trop (${enTrop}) fait rougir (${t.pixels} pixels)`)
  // Déplacement de trop (accord du 15/10 23h33) : la rangée des sources remontée aussi sous l'essentiel.
  if (e.derivation.deplacer?.length) {
    const deplace = { ...e.derivation, deplacer: [...e.derivation.deplacer, { selecteur: ".claire > .sources-ligne", apres: ".claire > .essentiel" }] }
    const d = await compterEcarts(ctx, capture, await rendre(ecran, m, deplace))
    check(d.pixels > 0, `${ecran} : un déplacement de trop (.sources-ligne) fait rougir (${d.pixels} pixels)`)
  }
  for (const cle of ["retirer", "retirer_si_texte", "retirer_texte", "remplacer_texte", "styler", "inserer", "deplacer"]) {
    for (let i = 0; i < (e.derivation[cle] ?? []).length; i++) {
      const manque = sans(e.derivation, cle, i)
      const r = await compterEcarts(ctx, capture, await rendre(ecran, m, manque))
      check(r.pixels > 0, `${ecran} : sans le retrait ${cle}[${i}] (${JSON.stringify(e.derivation[cle][i])}), rouge (${r.pixels} pixels)`)
    }
  }
  await ctx.close()
}
check(ecrans > 0, `écrans dérivés vérifiés : ${ecrans} (une preuve sur zéro écran ne prouve rien)`)
await b.close()
done()
