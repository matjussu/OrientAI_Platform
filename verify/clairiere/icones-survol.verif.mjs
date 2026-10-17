/**
 * Démo des survols d'icônes (ordre Jarvis 2026-10-17-1430, page /demo/icones-survol) : interactions (verify-kit,
 * étape 2). Chromium seulement (pas de WebKit, décision de Matteo du 17/10).
 *
 * Ce qui est vérifié, variante par variante (18) :
 * - au repos, aucune animation de la démo ne tourne ;
 * - au survol de la souris, une animation propre à la variante démarre (keyframes « di-* » ou transition de transform,
 *   fill, opacity, box-shadow) ;
 * - au clavier (Tab), le focus joue une animation ;
 * - en mouvement réduit, aucun déplacement (ni keyframes « di-* », ni transition de transform) ;
 * - au toucher, aucune règle de survol ne s'applique : toutes sont sous (hover: hover), média faux au toucher ;
 * - « Ralentir quatre fois » multiplie les durées par 4.
 * Plus : axe sans violation, 0 erreur console.
 *
 * Lancer depuis la racine du projet, serveur sur BASE (par défaut http://localhost:4471) :
 *   BASE=http://localhost:4471 node verify/clairiere/icones-survol.verif.mjs
 */
import { createRequire } from "node:module"
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4471"
const URL = BASE + "/demo/icones-survol"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const VARIANTES = [
  "envoyer-a", "envoyer-b", "envoyer-c", "micro-a", "micro-b", "micro-c",
  "poss-a", "poss-b", "poss-c", "ech-a", "ech-b", "ech-c",
  "rdv-a", "rdv-b", "rdv-c", "loupe-a", "loupe-b", "loupe-c",
]
const { check, done } = makeCheck()

// Animations de la démo dans la scène d'une carte (pseudo-éléments compris). `deplacement` : seulement ce qui bouge
// (keyframes di-*, transitions de transform), pour le mouvement réduit et le toucher.
const animations = (page, cle, deplacement = false) =>
  page.evaluate(
    ([cle, deplacement]) => {
      const scene = document.querySelector(`[data-variante="${cle}"] .di-scene`)
      return scene
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === "running")
        .map((a) => (a.animationName ? `anim:${a.animationName}` : `trans:${a.transitionProperty}`))
        .filter((n) => (deplacement ? n.startsWith("anim:di-") || n === "trans:transform" : n.startsWith("anim:di-") || /^trans:(transform|fill|opacity|box-shadow)$/.test(n)))
    },
    [cle, deplacement],
  )
const cible = (page, cle) => page.locator(`[data-variante="${cle}"] .di-scene`).locator("button, a").first()
const repos = async (page) => {
  await page.mouse.move(2, 2)
  await page.waitForTimeout(450)
}
const ouvrir = async (page) => {
  const r = await page.goto(URL)
  check(r.status() === 200, `page servie en 200 (${r.status()})`)
  await settle(page)
}

// ---- Ordinateur, souris -------------------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 1280, height: 900 } })
  const p = s.page
  await ouvrir(p)
  check(await p.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches), "ordinateur : la page voit une souris (témoin du contexte)")
  check((await p.locator("[data-variante]").count()) === 18, "18 variantes affichées")
  const noms = await p.locator("[data-variante] figcaption strong").allTextContents()
  check(new Set(noms).size === 18 && noms.every((n) => /^[^:]+ [ABC] : .+/.test(n)), "chaque variante est nommée « Bouton X : intention », sans doublon")

  const bougent = []
  for (const cle of VARIANTES) {
    check((await animations(p, cle)).length === 0, `${cle} : rien ne tourne au repos`)
    await cible(p, cle).hover()
    await p.waitForTimeout(40)
    const a = await animations(p, cle)
    check(a.length > 0, `${cle} : le survol lance une animation (${a.join(", ") || "aucune"})`)
    if ((await animations(p, cle, true)).length > 0) bougent.push(cle)
    await repos(p)
  }
  // Témoin du contrôle « mouvement réduit » plus bas : la même mesure voit les déplacements ici. Seul le signet qui se
  // remplit (Mes possibilités A) n'est qu'un fondu.
  const fixes = VARIANTES.filter((v) => !bougent.includes(v))
  check(bougent.length === 17 && fixes[0] === "poss-a", `mouvement normal : 17 variantes se déplacent (fondu seul : ${fixes.join(", ")})`)

  // Ralentir : durées x4, lues sur une transition (Envoyer A, 160 ms au survol).
  const duree = async () => {
    await cible(p, "envoyer-a").hover()
    const d = await p.locator('[data-variante="envoyer-a"] .envoyer svg').evaluate((e) => getComputedStyle(e).transitionDuration)
    await repos(p)
    return d
  }
  const normale = await duree()
  await p.getByLabel("Ralentir quatre fois, pour bien voir").check()
  const lente = await duree()
  check(normale === "0.16s" && lente === "0.64s", `ralentir : 0.16s devient 0.64s (lu ${normale} puis ${lente})`)
  await p.getByLabel("Ralentir quatre fois, pour bien voir").uncheck()

  await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))))
  await p.addScriptTag({ path: AXE })
  const violations = await p.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
  check(violations.length === 0, `axe : aucune violation (${violations.join(", ") || "0"})`)
  check(s.consoleErrors.length === 0, `ordinateur : 0 erreur console (${s.consoleErrors.join(" | ")})`)
  await s.close()
}

// ---- Ordinateur, clavier ------------------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 1280, height: 900 } })
  const p = s.page
  await ouvrir(p)
  await p.mouse.move(2, 2)
  const vues = new Set()
  for (let i = 0; i < 60 && vues.size < 18; i++) {
    await p.keyboard.press("Tab")
    const cle = await p.evaluate(() => document.activeElement?.closest("[data-variante]")?.getAttribute("data-variante") ?? null)
    if (!cle) continue
    await p.waitForTimeout(40)
    if ((await animations(p, cle)).length > 0) vues.add(cle)
    await p.waitForTimeout(450)
  }
  const manquantes = VARIANTES.filter((v) => !vues.has(v))
  check(manquantes.length === 0, `clavier : le focus anime les 18 variantes (manquantes : ${manquantes.join(", ") || "aucune"})`)
  check(s.consoleErrors.length === 0, "clavier : 0 erreur console")
  await s.close()
}

// ---- Mouvement réduit ---------------------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 1280, height: 900 }, reducedMotion: "reduce" })
  const p = s.page
  await ouvrir(p)
  check(await p.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), "réduit : la page voit le réglage (témoin du contexte)")
  const bougent = []
  for (const cle of VARIANTES) {
    await cible(p, cle).hover()
    await p.waitForTimeout(40)
    if ((await animations(p, cle, true)).length > 0) bougent.push(cle)
    await repos(p)
  }
  check(bougent.length === 0, `réduit : aucun déplacement au survol (bougent : ${bougent.join(", ") || "aucune"})`)
  // Les fondus restent (charte) : le signet de Mes possibilités A se remplit encore.
  await cible(p, "poss-a").hover()
  await p.waitForTimeout(300)
  const fill = await p.locator('[data-variante="poss-a"] path').evaluate((e) => getComputedStyle(e).fill)
  check(fill === "rgb(232, 176, 75)", `réduit : le fondu du signet reste (fill ${fill})`)
  await s.close()
}

// ---- Toucher : pas de survol --------------------------------------------------------------------------------------
// Mesure du 17/10 : sous l'émulation tactile de Chromium (hasTouch + isMobile), un appui ne pose PAS :hover ; un
// contrôle « l'appui ne lance rien » restait vert même avec une règle de survol non gardée injectée (témoin rouge).
// On mesure donc la garde elle-même : chaque règle :hover de la démo est sous (hover: hover), et ce média est faux au
// toucher. Le même balayage doit trouver une règle non gardée injectée.
const survols = (page) =>
  page.evaluate(() => {
    const r = { gardees: 0, nonGardees: [] }
    const parcourir = (regles, garde) => {
      for (const regle of regles) {
        const g = garde || (regle instanceof CSSMediaRule && /hover:\s*hover/.test(regle.conditionText))
        if (regle instanceof CSSStyleRule && regle.selectorText.includes(":hover") && regle.selectorText.includes(".di-")) {
          if (g) r.gardees++
          else r.nonGardees.push(regle.selectorText)
        }
        if (regle.cssRules) parcourir(regle.cssRules, g)
      }
    }
    for (const f of document.styleSheets) {
      try {
        parcourir(f.cssRules, false)
      } catch {}
    }
    return r
  })
{
  const s = await launchPage({ device: { width: 1280, height: 900 } })
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, hasTouch: true, isMobile: true })
  const p = await ctx.newPage()
  const r = await p.goto(URL)
  check(r.status() === 200, "toucher : page servie")
  await settle(p)
  check(!(await p.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)), "toucher : le média (hover: hover) and (pointer: fine) est faux")
  const avant = await survols(p)
  check(avant.gardees >= 18 && avant.nonGardees.length === 0, `toucher : ${avant.gardees} règles de survol, toutes sous (hover: hover) (non gardées : ${avant.nonGardees.join(", ") || "aucune"})`)
  await p.addStyleTag({ content: ".di-envoyer-b .envoyer:hover path{animation:di-envoyer-depart 420ms both}" })
  const apres = await survols(p)
  check(apres.nonGardees.length === 1, `toucher, témoin : une règle non gardée injectée est trouvée (${apres.nonGardees.length})`)
  await ctx.close()
  await s.close()
}

done()
