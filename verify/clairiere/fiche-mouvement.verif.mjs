/**
 * Fiche et petits retours sur ordinateur (ordre Jarvis 2026-10-17-1615 ; fiche-ouverture.css, appui.css,
 * use-rebond.ts, HoteFiche.tsx). Chromium 1280 x 800, souris (décision Matteo 12995 : ni WebKit ni téléphone).
 *   A. ouverture : la fiche entre depuis la droite (x qui ne fait que décroître, sur 200 px au moins, jusqu'à 828) en fondu, la
 *      page voisine change de largeur d'un seul mouvement (monotone, au plus 5 px/ms d'une image à l'autre ; avant :
 *      452 px en une image), colonne en 320 ms tiroir, focus sur « Fermer la fiche » ;
 *   B. fermeture : la fiche repart vers la droite et s'efface, montée et inerte pendant sa sortie, puis démontée ; la
 *      page reprend sa largeur d'un seul mouvement ; le focus revient au déclencheur ;
 *   C. pendant les deux gestes, p95 des intervalles d'image à 17,5 ms au plus et aucune image au-delà de 34 ms (charge
 *      de la machine affichée) ;
 *   D. graphiques : l'anneau part de 0 et s'arrête au taux (670 ms), les barres des années montent (420 ms), celle des
 *      mentions se remplit (240 ms), en cascade (délais 0, 1,5 et 3 x 40 ms) ;
 *   E. mouvement réduit : fiche immobile, graphiques déjà remplis à la 1re image, aucune échelle à l'appui ;
 *   F. appui : bouton enfoncé à l'échelle 0,97 en 100 ms, courbe de sortie ; aucune échelle en mouvement réduit ;
 *   G. marque-page : garder une formation (carte de la conversation, bouton de la fiche) joue un rebond de 240 ms sur
 *      le signet ; une carte déjà gardée qui arrive ne rebondit pas ;
 *   H. 0 erreur console.
 *
 * Leviers (règle 9), chacun doit rougir sa famille : VK_TEMOIN=saut retire les transitions de la colonne et de la
 * fiche (A, B) ; VK_TEMOIN=fige retire les animations des graphiques (D) ; VK_TEMOIN=appui retire l'échelle (F) ;
 * VK_TEMOIN=rebond rend Element.animate muet (G) ; VK_TEMOIN=charge ajoute 30 ms de calcul à chaque image (C).
 *   BASE=http://localhost:4431 [VK_TEMOIN=saut|fige|appui|rebond|charge] node verify/clairiere/fiche-mouvement.verif.mjs
 */
import { readFileSync } from "node:fs"

import { makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { geste, ouvrirScene } from "./fiche-mouvement.mesure.mjs"

const TEMOIN = process.env.VK_TEMOIN || ""
const { check, done } = makeCheck()
const TIROIR = "cubic-bezier(0.32, 0.72, 0, 1)"
const SORTIE = "cubic-bezier(0.23, 1, 0.32, 1)"
const LEVIERS = {
  saut: ".fiche-col, .fiche-col > .fiche { transition: none !important }",
  fige: ".fiche-col .anneau, .fiche-col .tendance i, .fiche-col .barre-empilee i { animation: none !important }",
  appui: ":active { transform: none !important }",
}
// Témoin de charge pour C : 30 ms de calcul à chaque image (le régime tombe à environ 25 i/s).
const CHARGE = () => { const f = () => { const t = performance.now(); while (performance.now() - t < 30); requestAnimationFrame(f) }; requestAnimationFrame(f) }
const poserLevier = async (p) => {
  if (LEVIERS[TEMOIN]) await p.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: css }))), LEVIERS[TEMOIN])
  if (TEMOIN === "charge") await p.addInitScript(CHARGE)
  if (TEMOIN === "rebond") await p.addInitScript(() => { Element.prototype.animate = function () { return { finished: Promise.resolve(), cancel() {} } } })
}
const charge = () => readFileSync("/proc/loadavg", "utf8").split(" ")[0]
const monotone = (v, sens) => v.every((x, i) => i === 0 || (sens < 0 ? x <= v[i - 1] + 0.5 : x >= v[i - 1] - 0.5))
// Vitesse de la page en px/ms d'une image à l'autre : une image perdue sous charge double le pas sans changer la
// vitesse. Seuil 5 px/ms (mesuré après : 2,25 à 2,66) ; avant, la page sautait de 452 px en une image (environ 28).
// La 1re image est comparée à la largeur au clic (son dt part du clic).
// Deux images au même instant (dt 0, sous charge) ne portent pas de vitesse : écartées.
const plusGrandSaut = (g) => Math.max(0, ...g.images.map((im, i) => (im.dt > 0 ? Math.abs(im.page - (i ? g.images[i - 1].page : g.page0)) / im.dt : 0)))
const errs = []

for (const entree of ["possibilites", "conversation"]) {
  const scene = await ouvrirScene({ entree, lent: 1, video: null, avant: poserLevier })
  const q = scene.p
  const o = await geste(q, scene.page, scene.ouvrir)
  const focusOuvert = await q.evaluate(() => document.activeElement?.getAttribute("aria-label"))
  const col = await q.evaluate(() => {
    const c = getComputedStyle(document.querySelector(".fiche-col"))
    return [c.transitionProperty, c.transitionDuration, c.transitionTimingFunction]
  })
  await q.waitForTimeout(400)
  // Pendant la sortie : fiche montée et inerte (lu 60 ms après le clic).
  const fermer = q.getByRole("button", { name: "Fermer la fiche" })
  const pendant = q.evaluate(() => new Promise((r) => document.addEventListener("click", () => setTimeout(() => r({ montee: Boolean(document.querySelector(".fiche-col .fiche")), inerte: document.querySelector(".fiche-col")?.inert ?? null }), 60), { once: true, capture: true })))
  const f = await geste(q, scene.page, fermer)
  const sortie = await pendant
  const apres = await q.evaluate(() => ({ montee: Boolean(document.querySelector(".cq-ordi .fiche")), focus: document.activeElement?.textContent?.trim().slice(0, 40) }))
  const nom = entree

  // A
  const vo = o.images.filter((i) => i.fiche && i.fiche.op > 0)
  const xo = vo.map((i) => i.fiche.x)
  const po = [o.page0, ...o.images.map((i) => i.page)]
  // Amplitude plutôt que position de la 1re image peinte : sous charge, la 1re image visible arrive plus tard dans la
  // course (x 1154 au lieu de 1226, 17/10). Avant : une seule position, x 828.
  check(xo.length > 5 && xo[0] - xo.at(-1) >= 200 && monotone(xo, -1) && Math.abs(xo.at(-1) - 828) < 0.5, `${nom} ouverture : la fiche entre depuis la droite (x ${xo[0]} -> ${xo.at(-1)}, ${new Set(xo).size} positions, monotone ${monotone(xo, -1)})`)
  check(o.images[0].fiche?.op === 0 && vo.at(-1)?.fiche.op === 1, `${nom} ouverture : fondu de 0 à 1 (${o.images[0].fiche?.op} -> ${vo.at(-1)?.fiche.op})`)
  check(monotone(po, -1) && plusGrandSaut(o) <= 5, `${nom} ouverture : la page change de largeur d'un seul mouvement (${po[0]} -> ${po.at(-1)}, vitesse max ${plusGrandSaut(o).toFixed(2)} px/ms, monotone ${monotone(po, -1)})`)
  check(/width/.test(col[0]) && col[1].split(", ")[col[0].split(", ").indexOf("width")] === "0.32s" && col[2].includes(TIROIR), `${nom} : colonne en 320 ms tiroir (${col.join(" ; ")})`)
  check(focusOuvert === "Fermer la fiche", `${nom} ouverture : focus sur « Fermer la fiche » (${focusOuvert})`)
  // B
  const vf = f.images.filter((i) => i.fiche)
  const xf = vf.map((i) => i.fiche.x)
  const pf = [f.page0, ...f.images.map((i) => i.page)]
  check(xf.length > 5 && monotone(xf, 1) && xf.at(-1) >= 1260 && vf.at(-1).fiche.op === 0, `${nom} fermeture : la fiche repart vers la droite et s'efface (x ${xf[0]} -> ${xf.at(-1)}, opacité -> ${vf.at(-1)?.fiche.op})`)
  check(sortie.montee && sortie.inerte === true && !apres.montee, `${nom} fermeture : montée et inerte pendant la sortie (${JSON.stringify(sortie)}), démontée ensuite (${apres.montee})`)
  check(monotone(pf, 1) && plusGrandSaut(f) <= 5, `${nom} fermeture : la page reprend sa largeur d'un seul mouvement (${pf[0]} -> ${pf.at(-1)}, vitesse max ${plusGrandSaut(f).toFixed(2)} px/ms)`)
  check(Boolean(apres.focus) && apres.focus !== "Fermer la fiche", `${nom} fermeture : focus rendu au déclencheur (${apres.focus})`)
  // C : la 1re valeur est le délai jusqu'à la 1re image ; les deux suivantes portent le montage. Régime et à-coups :
  // p95 des intervalles à 17,5 ms au plus (60 i/s) et aucune image au-delà de 34 ms (pas deux images perdues d'affilée).
  // Mesure du 17/10, machine calme : Mes possibilités pire 16,8 ms ; conversation, une ou deux images de 19 à 28 ms par
  // geste, à des instants qui changent d'une passe à l'autre (texte de la page recomposé à chaque image) ; avant, sur
  // main, 33 à 41 ms dans cette scène.
  const regime = [o, f].map((g) => {
    const d = g.images.slice(3).map((i) => i.dt).sort((a, b) => a - b)
    return { p95: d[Math.floor(d.length * 0.95)], max: d.at(-1) }
  })
  check(regime.every((r) => r.p95 <= 17.5 && r.max <= 34), `${nom} : régime à 60 i/s et aucun à-coup (p95 ${regime.map((r) => r.p95).join(" / ")} ms, pire ${regime.map((r) => r.max).join(" / ")} ms ; charge ${charge()})`)
  // D (sur la fiche de Mes possibilités : même fiche C5-V1 que dans la conversation)
  if (entree === "possibilites") {
    const a0 = Number.parseFloat(o.images.find((i) => i.anneau !== null)?.anneau)
    const aFin = Number.parseFloat(o.images.at(-1).anneau)
    const b0 = o.images.find((i) => i.barres.length)?.barres ?? []
    const bFin = o.images.at(-1).barres
    check(a0 < 5 && aFin > 10 && o.images.filter((i) => i.anneau !== null).map((i) => Number.parseFloat(i.anneau)).every((x, i, v) => i === 0 || x >= v[i - 1] - 0.01), `anneau : se remplit de ${a0} à ${aFin} %`)
    check(b0.length > 0 && b0.every((x) => x < 1) && bFin.every((x) => x > 1), `barres : parties de 0 (${b0.join(",")}) jusqu'à leur valeur (${bFin.join(",")})`)
    await scene.ouvrir.click()
    await q.waitForTimeout(1000)
    const anim = await q.evaluate(() => [...document.querySelectorAll(".fiche-col .anneau, .fiche-col .tendance i, .fiche-col .barre-empilee i")].map((e) => {
      const c = getComputedStyle(e)
      return `${c.animationName} ${c.animationDuration} ${c.animationDelay} ${c.animationTimingFunction}`
    }))
    check(anim[0] === `fiche-anneau 0.672s 0s ${SORTIE}`, `anneau : 670 ms (scène x 1,6), sortie (${anim[0]})`)
    check(anim.slice(1, 4).map((x) => x.split(" ").slice(0, 3).join(" ")).join(" | ") === "fiche-monte 0.42s 0s | fiche-monte 0.42s 0.06s | fiche-monte 0.42s 0.12s", `barres des années : 420 ms en cascade (${anim.slice(1, 4).join(" | ")})`)
    check(anim.slice(4).every((x, i) => x.startsWith(`fiche-remplit 0.24s ${["0s", "0.06s", "0.12s", "0.18s"][i]}`)), `barre des mentions : 240 ms en cascade (${anim.slice(4).join(" | ")})`)
    // F : appui, souris enfoncée sur « Fermer la fiche ».
    const fermerBox = await fermer.boundingBox()
    await q.mouse.move(fermerBox.x + fermerBox.width / 2, fermerBox.y + fermerBox.height / 2)
    await q.mouse.down()
    await q.waitForTimeout(200)
    const appui = await q.evaluate(() => {
      const e = document.activeElement?.closest("button") ?? document.querySelector('[aria-label="Fermer la fiche"]')
      const c = getComputedStyle(document.querySelector('[aria-label="Fermer la fiche"]'))
      return [c.transform, c.transitionDuration, c.transitionTimingFunction, Boolean(e)]
    })
    // Relâché hors du bouton : pas de clic, la fiche reste ouverte.
    await q.mouse.move(640, 400)
    await q.mouse.move(640, 400)
  await q.mouse.up()
    check(appui[0] === "matrix(0.97, 0, 0, 0.97, 0, 0)" && appui[1] === "0.1s" && appui[2] === SORTIE, `appui : échelle 0,97 en 100 ms, sortie (${appui.slice(0, 3).join(" ; ")})`)
    // G (fiche) : garder depuis le bouton de la fiche.
    const bouton = q.locator(".fiche-col .btn-f.plein")
    const rebondFiche = q.evaluate(() => new Promise((r) => document.addEventListener("click", () => requestAnimationFrame(() => r(document.querySelector(".fiche-col .btn-f.plein svg").getAnimations().map((a) => `${a.effect.getTiming().duration} ${a.effect.getTiming().easing}`))), { once: true })))
    await bouton.click()
    const rf = await rebondFiche
    check(rf.includes(`240 ${SORTIE}`), `marque-page de la fiche : rebond de 240 ms au clic (${rf.join(" ; ") || "aucune animation"})`)
  } else {
    // G (cartes) : une carte gardée à l'arrivée ne rebondit pas ; garder une carte fait rebondir son signet.
    const auMontage = await q.evaluate(() => [...document.querySelectorAll(".cq-ordi .carte-f .garder svg")].flatMap((s) => s.getAnimations()).length)
    const g = q.locator(".cq-ordi .carte-f .garder").first()
    const rebond = q.evaluate(() => new Promise((r) => document.addEventListener("click", (e) => requestAnimationFrame(() => r(e.target.closest(".garder")?.querySelector("svg")?.getAnimations().map((a) => `${a.effect.getTiming().duration} ${a.effect.getTiming().easing}`) ?? [])), { once: true })))
    await g.click()
    const rb = await rebond
    check(auMontage === 0 && rb.includes(`240 ${SORTIE}`), `marque-page d'une carte : rebond de 240 ms au clic (${rb.join(" ; ") || "aucune animation"}), aucun au montage (${auMontage})`)
  }
  errs.push(...scene.s.consoleErrors.map((e) => `${nom} : ${e}`))
  await scene.s.close()
}

// E : mouvement réduit (Mes possibilités).
{
  const scene = await ouvrirScene({ entree: "possibilites", lent: 1, video: null, reduit: true, avant: poserLevier })
  const q = scene.p
  const o = await geste(q, scene.page, scene.ouvrir)
  const v = o.images.filter((i) => i.fiche && i.fiche.op > 0)
  // Sans déplacement. Le fondu de la charte est ramené à 0,001 ms par la règle globale de globals.css (BACKLOG) : on
  // n'exige que l'immobilité et l'arrivée.
  check(v.length > 0 && new Set(v.map((i) => i.fiche.x)).size === 1 && v.at(-1).fiche.op === 1, `réduit : fiche immobile (x ${[...new Set(v.map((i) => i.fiche.x))].join(",")}), affichée (${v[0]?.fiche.op} -> ${v.at(-1)?.fiche.op})`)
  const premiere = o.images.find((i) => i.barres.length)
  check(Number.parseFloat(premiere?.anneau) > 10 && premiere.barres.every((x) => x > 1), `réduit : graphiques déjà remplis à la 1re image (anneau ${premiere?.anneau}, barres ${premiere?.barres.join(",")})`)
  const fermer = q.getByRole("button", { name: "Fermer la fiche" })
  const b = await fermer.boundingBox()
  await q.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await q.mouse.down()
  await q.waitForTimeout(200)
  const t = await q.evaluate(() => getComputedStyle(document.querySelector('[aria-label="Fermer la fiche"]')).transform)
  await q.mouse.move(640, 400)
  await q.mouse.up()
  check(t === "none", `réduit : aucune échelle à l'appui (${t})`)
  errs.push(...scene.s.consoleErrors.map((e) => `réduit : ${e}`))
  await scene.s.close()
}

check(errs.length === 0, `0 erreur console (${errs.length}${errs.length ? " : " + errs.slice(0, 3).join(" | ") : ""})`)
done()
