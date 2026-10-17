/**
 * Barre latérale de l'ordinateur repliée et dépliée (fluidité 2b-a, ordre Jarvis 2026-10-17-1325, retour de Matteo du
 * 17/10, 13002 ; Coquille.tsx, coquille.css « Barre latérale de l'ordinateur »). La colonne s'anime en largeur et la
 * page se remet en page à chaque image. Pour l'accueil et Échéances, dans les deux sens :
 *   A. la colonne suit la charte : largeur et gouttière en 320 ms tiroir, contenu de la barre en fondu 240 ms sortie ;
 *   B. aucune image longue pendant le geste : intervalles entre images (rAF) de 20 ms au plus pendant 420 ms (machine
 *      calme : la charge est affichée avec la mesure) ;
 *   C. au repos : attribut de scène retiré, barre masquée et hors d'atteinte au clavier (repliée) ou visible (dépliée),
 *      et la page repliée à la même place, élément par élément, que la même page repliée sans mouvement ;
 *   D. mouvement réduit : la colonne change de largeur d'un coup (à l'image suivant le clic) ;
 *   E. 0 erreur console.
 * Chromium seul (décision Matteo 12995 : plus de passe WebKit).
 *
 * Leviers (règle 9) : VK_TEMOIN=saut retire les transitions de la colonne, A doit rougir ; VK_TEMOIN=fin-decalee laisse
 * la ligne du titre d'Échéances 1 px plus bas barre repliée (seulement hors mouvement réduit ; une marge, pas un
 * !important, qu'une couche du projet emporterait), C doit rougir.
 *   BASE=http://localhost:4410 [VK_TEMOIN=saut|fin-decalee] node verify/clairiere/barre.verif.mjs
 */
import { readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const TEMOIN = process.env.VK_TEMOIN || ""
const { check, done } = makeCheck()
const STOCKAGE = { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }) }
const TIROIR = "cubic-bezier(0.32, 0.72, 0, 1)"
const SORTIE = "cubic-bezier(0.23, 1, 0.32, 1)"

const finScene = (p) => p.waitForSelector("html:not([data-scene-barre])", { state: "attached", timeout: 5000 })

// Transitions calculées d'un élément : propriété -> [durée en ms, courbe].
const transitions = (p, sel) =>
  p.evaluate((s) => {
    const c = getComputedStyle(document.querySelector(s))
    const liste = (v) => v.split(/,(?![^(]*\))/).map((x) => x.trim())
    const props = liste(c.transitionProperty), durees = liste(c.transitionDuration), courbes = liste(c.transitionTimingFunction)
    return Object.fromEntries(props.map((pr, i) => [pr, [parseFloat(durees[i % durees.length]) * 1000, courbes[i % courbes.length]]]))
  }, sel)

async function scene(route, reduit) {
  const nom = `${route}${reduit ? " réduit" : ""}`
  const s = await launchPage({ device: { width: 1280, height: 800 }, initStorage: STOCKAGE, reducedMotion: reduit ? "reduce" : "no-preference" })
  const p = s.page
  if (TEMOIN === "saut") await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: ".cq-barre, .cq-barre[data-repliee], .cq-barre > .side { transition: none !important }" }))))
  await p.goto(BASE + route, { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  for (const [geste, sens] of [["Replier le menu", "replier"], ["Afficher le menu", "deplier"]]) {
    await p.waitForTimeout(300)
    await p.evaluate(() => {
      window.__images = []
      window.__largeurs = []
      document.addEventListener("click", () => {
        const t0 = performance.now()
        let prec = t0
        const f = (t) => {
          window.__images.push(t - prec)
          prec = t
          if (window.__largeurs.length < 2) window.__largeurs.push(document.querySelector(".cq-ordi .cq-barre").getBoundingClientRect().width)
          if (t - t0 < 420) requestAnimationFrame(f)
        }
        requestAnimationFrame(f)
      }, { once: true, capture: true })
    })
    await p.locator(".cq-ordi").getByRole("button", { name: geste }).first().click()
    // A : lu pendant le geste, sur l'état d'arrivée (la transition qui joue est celle de la règle d'arrivée).
    const col = await transitions(p, ".cq-ordi .cq-barre")
    const side = await transitions(p, ".cq-ordi .cq-barre > .side")
    await finScene(p)
    await p.waitForTimeout(150)
    if (!reduit) {
      check(col.width?.[0] === 320 && col.width?.[1] === TIROIR && col["margin-right"]?.[0] === 320, `${nom} ${sens} : colonne en 320 ms tiroir (largeur ${col.width}, gouttière ${col["margin-right"]})`)
      check(side.opacity?.[0] === 240 && side.opacity?.[1] === SORTIE, `${nom} ${sens} : contenu de la barre en fondu 240 ms sortie (${side.opacity})`)
      // B : la première valeur est le délai jusqu'à la première image, pas un intervalle. Les deux premières images
      // portent la lecture de la largeur (D), qui force une mise en page : exclues aussi.
      // La charge de la machine accompagne la mesure : une autre session qui filme ou construit la fausse (17/10).
      const images = (await p.evaluate(() => window.__images)).slice(3)
      const charge = readFileSync("/proc/loadavg", "utf8").split(" ")[0]
      check(images.length > 0 && Math.max(...images) <= 20, `${nom} ${sens} : aucune image au-delà de 20 ms (pire ${Math.max(...images).toFixed(1)} ms sur ${images.length} ; charge ${charge})`)
    } else {
      // D
      const l = await p.evaluate(() => window.__largeurs)
      check(l.length === 2 && l[1] === (sens === "replier" ? 0 : 252), `${nom} ${sens} : largeur d'un coup (${l.join(", ")})`)
    }
    // C
    const visible = await p.evaluate(() => {
      const c = document.querySelector(".cq-ordi .cq-barre")
      return getComputedStyle(c).visibility === "visible" && c.getBoundingClientRect().width > 0
    })
    check(visible === (sens === "deplier"), `${nom} ${sens} : barre ${sens === "deplier" ? "visible" : "masquée"} au repos`)
    if (sens === "replier") {
      // Hors d'atteinte : en tabulant depuis le haut de la page, le focus ne passe jamais dans la barre.
      await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
      let dansBarre = false
      for (let i = 0; i < 6; i++) {
        await p.keyboard.press("Tab")
        dansBarre ||= await p.evaluate(() => Boolean(document.activeElement?.closest(".cq-barre")))
      }
      check(!dansBarre, `${nom} : barre repliée hors d'atteinte au clavier`)
    }
  }
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console (${s.consoleErrors.slice(0, 2).join(" | ")})`)
  await s.close()
}

// C, mise en page au repos : la page repliée par le mouvement est à la même place, élément par élément, que la même
// page repliée sans mouvement (mouvement réduit) : aucun réajustement ne reste à faire à la fin. Positions et tailles de
// chaque élément de la coquille, à 0,01 px. (Une comparaison au pixel a été écartée le 17/10 : l'anticrénelage des coins
// d'un panneau composité pendant la transition varie d'une passe à l'autre, 1 puis 2 niveaux sur 255, sans rien de la
// mise en page.)
async function finale(route) {
  const releves = []
  for (const reduit of [false, true]) {
    const s = await launchPage({ device: { width: 1280, height: 800 }, initStorage: STOCKAGE, reducedMotion: reduit ? "reduce" : "no-preference" })
    const p = s.page
    if (TEMOIN === "fin-decalee") await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: "@media (prefers-reduced-motion: no-preference) { .cq-ordi .titre-ligne:has(.repli-place[data-visible]) { margin-top: 1px } }" }))))
    await p.goto(BASE + route, { waitUntil: "networkidle" })
    await p.waitForSelector('html[data-coquille="prete"]')
    await p.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click()
    await finScene(p)
    await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))
    releves.push(await p.evaluate(() => [...document.querySelectorAll(".cq-ordi *")].map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 100) / 100).join(" ") })))
    await s.close()
  }
  const [a, b] = releves
  const differents = a.map((r, i) => (r === b[i] ? null : i)).filter((i) => i !== null)
  check(a.length === b.length && a.length > 50 && differents.length === 0, `${route} : page repliée par le mouvement à la même place que sans mouvement (${a.length} éléments, ${differents.length} écarts${differents.length ? ` : ${a[differents[0]]} contre ${b[differents[0]]}` : ""})`)
}

for (const route of ["/", "/echeances"]) {
  await scene(route, false)
  await scene(route, true)
}
if (TEMOIN !== "saut") for (const route of ["/", "/echeances"]) await finale(route)
done()
