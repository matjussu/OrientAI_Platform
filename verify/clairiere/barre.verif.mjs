/**
 * Barre latérale de l'ordinateur repliée et dépliée (fluidité étape 2b, ordre Jarvis 2026-10-16-2355 ; Coquille.tsx,
 * coquille.css, scène « barre »). Pour l'accueil (symbole dans la mini-barre, héros centré) et Échéances (bouton dans
 * le titre), dans les deux sens :
 *   A. une transition de vue a lieu, avec les groupes attendus (barre, contenu, mini, et logo + contenu centré sur
 *      l'accueil), relevés sur les animations des pseudo-éléments au moment où elle est prête ;
 *   B. durées et courbes de la charte : contenu 320 ms tiroir ; barre 320 ms tiroir (glissé) et 240 ms sortie (fondu) ;
 *      mini-barre 240 ms sortie, retard 144 ms (320 x 0,45) ;
 *   C. au repos : aucun nom de transition posé dans la page, attribut de scène retiré, barre masquée (repliée) ou
 *      visible (dépliée), et la page identique au pixel près à la même page posée sans animation (rechargée dans
 *      l'état final) ;
 *   D. mouvement réduit : pas de déplacement (groupes du contenu et du logo sans animation, barre en fondu seul) ;
 *   E. 0 erreur console.
 * Navigateurs : chromium (défaut) et webkit (NAVIGATEURS=chromium,webkit). Sous WebKit, A, B et D ne sont PAS
 * mesurés (affichés « NON MESURÉ ») : document.getAnimations() appelé pendant une transition de vue fait planter
 * WPEWebProcess (mesure du 17/10 sur ce repli, Playwright webkit-2311 : 5 plantages sur 5 avec la lecture, 0 sur 6
 * sans), et chaque plantage a précédé de quelques secondes un arrêt de WSL (journalctl, 3 sur 3 le 17/10). Le CSS
 * de la scène est le même pour les deux moteurs ; sous WebKit restent C, E et l'absence de plantage, une passe à la
 * fois. La capture d'écran de Playwright n'y montre pas non plus l'image nouvelle d'une paire pendant une transition
 * (témoin minimal du 17/10, la vidéo la montre).
 *
 * Levier (règle 9) : VK_TEMOIN=sans-noms retire les noms de la scène ; A doit rougir.
 *   BASE=http://localhost:4410 [NAVIGATEURS=chromium,webkit] [VK_TEMOIN=sans-noms] node verify/clairiere/barre.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const NAVIGATEURS = (process.env.NAVIGATEURS || "chromium").split(",")
const TEMOIN = process.env.VK_TEMOIN || ""
const { check, done } = makeCheck()
const STOCKAGE = { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }) }
const TIROIR = "cubic-bezier(0.32, 0.72, 0, 1)"
const SORTIE = "cubic-bezier(0.23, 1, 0.32, 1)"

// Relève, au moment où la transition est prête, chaque animation de pseudo-élément : groupe, nom d'animation, durée,
// retard, courbe.
// Sous WebKit (lire = false), on ne relève que le démarrage : aucune lecture d'animation (en-tête).
function espion(lire) {
  window.__scenes = []
  const o = document.startViewTransition?.bind(document)
  if (!o) return
  document.startViewTransition = (cb) => {
    const t = o(cb)
    t.ready.then(() => {
      if (!lire) return window.__scenes.push("prete")
      window.__scenes.push(
        document.getAnimations().filter((a) => a.effect?.pseudoElement).map((a) => {
          const tm = a.effect.getTiming()
          // Animation CSS : la courbe est portée par les images clés, pas par le minutage de l'effet (toujours « linear »).
          return { pseudo: a.effect.pseudoElement, nom: a.animationName ?? "", duree: Number(tm.duration), retard: Number(tm.delay), courbe: a.effect.getKeyframes()[0]?.easing ?? tm.easing }
        }),
      )
    }, () => window.__scenes.push("abandonnée"))
    return t
  }
}

const finScene = (p) => p.waitForSelector("html:not([data-scene-barre])", { state: "attached", timeout: 5000 })
const nomsAuRepos = (p) => p.evaluate(() => [...document.body.querySelectorAll("*")].filter((e) => getComputedStyle(e).viewTransitionName !== "none").map((e) => e.tagName.toLowerCase() + "." + e.className))

async function scene(nav, route, reduit) {
  const nom = `${nav} ${route}${reduit ? " réduit" : ""}`
  const s = await launchPage({ device: { width: 1280, height: 800 }, navigateur: nav, initStorage: STOCKAGE, reducedMotion: reduit ? "reduce" : "no-preference" })
  const p = s.page
  const wk = nav === "webkit"
  let plantage = false
  p.on("crash", () => { plantage = true })
  await p.addInitScript(espion, !wk)
  if (TEMOIN === "sans-noms") await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: "* { view-transition-name: none !important }" }))))
  await p.goto(BASE + route, { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  const accueil = route === "/"
  for (const [geste, sens] of [["Replier le menu", "replier"], ["Afficher le menu", "deplier"]]) {
    await p.locator(".cq-ordi").getByRole("button", { name: geste }).first().click()
    await finScene(p)
    if (wk) {
      // Fin des fondus (240 ms au plus après la fin de la scène) sans lire les animations.
      await p.waitForTimeout(400)
      check(!plantage && (await p.evaluate(() => window.__scenes.at(-1))) === "prete", `${nom} ${sens} : transition jouée, page sans plantage`)
      console.log(`NON MESURÉ ${nom} ${sens} : groupes, durées et courbes (A, B, D) non lus sous WebKit (en-tête)`)
    } else await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
    if (!wk) {
      const sc = await p.evaluate(() => window.__scenes.at(-1))
      const pseudos = Array.isArray(sc) ? sc : []
      const groupes = new Set(pseudos.map((a) => a.pseudo.match(/\(([^)]+)\)/)?.[1]))
      // Mouvement réduit : les groupes du contenu ne s'animent pas (aucune animation à relever), seuls les fondus restent.
      const attendus = reduit ? ["barre", "mini", ...(accueil ? ["logo"] : [])] : ["barre", "contenu-barre", "mini", ...(accueil ? ["logo", "contenu-centre"] : [])]
      // A
      check(attendus.every((g) => groupes.has(g)), `${nom} ${sens} : groupes ${attendus.join(", ")} (relevés : ${[...groupes].join(", ") || sc})`)
      const anim = (pseudo) => pseudos.filter((a) => a.pseudo === pseudo)
      if (!reduit) {
        // B
        const contenu = anim("::view-transition-group(contenu-barre)")[0]
        check(contenu?.duree === 320 && contenu?.courbe === TIROIR, `${nom} ${sens} : contenu 320 ms tiroir (${contenu?.duree}, ${contenu?.courbe})`)
        const barre = anim(sens === "replier" ? "::view-transition-old(barre)" : "::view-transition-new(barre)")
        const glisse = barre.find((a) => a.duree === 320)
        const fondu = barre.find((a) => a.duree === 240)
        check(glisse?.courbe === TIROIR && fondu?.courbe === SORTIE, `${nom} ${sens} : barre, glissé 320 ms tiroir et fondu 240 ms sortie (${barre.map((a) => `${a.nom} ${a.duree} ${a.courbe}`).join(" ; ")})`)
        if (sens === "replier") {
          const mini = anim("::view-transition-new(mini)")[0]
          check(mini?.duree === 240 && Math.round(mini?.retard) === 144 && mini?.courbe === SORTIE, `${nom} : mini-barre 240 ms, retard 144 ms, sortie (${mini?.duree}, ${mini?.retard}, ${mini?.courbe})`)
        }
      } else {
        // D
        const deplacements = pseudos.filter((a) => /group\((contenu-barre|contenu-centre|logo)\)/.test(a.pseudo))
        check(deplacements.length === 0, `${nom} ${sens} : aucun déplacement de groupe en mouvement réduit (${deplacements.length})`)
        const barre = anim(sens === "replier" ? "::view-transition-old(barre)" : "::view-transition-new(barre)")
        check(barre.length === 1 && /scene-fondu/.test(barre[0].nom), `${nom} ${sens} : barre en fondu seul (${barre.map((a) => a.nom).join(", ")})`)
      }
    }
    // C
    check((await nomsAuRepos(p)).length === 0, `${nom} ${sens} : aucun nom de transition au repos (${(await nomsAuRepos(p)).join(", ")})`)
    const visible = await p.locator('.cq-ordi nav[aria-label="Navigation principale"]').isVisible()
    check(visible === (sens === "deplier"), `${nom} ${sens} : barre ${sens === "deplier" ? "visible" : "masquée"} au repos`)
  }
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console (${s.consoleErrors.slice(0, 2).join(" | ")})`)
  await s.close()
}

// C, pixels : la page repliée par la scène est identique à la même page repliée sans animation (mouvement réduit,
// où aucune transition ne déplace rien, puis fin des fondus). Chromium seul (capture fiable après la scène).
async function finale(route) {
  const captures = []
  for (const reduit of [false, true]) {
    const s = await launchPage({ device: { width: 1280, height: 800 }, initStorage: STOCKAGE, reducedMotion: reduit ? "reduce" : "no-preference" })
    const p = s.page
    await p.goto(BASE + route, { waitUntil: "networkidle" })
    await p.waitForSelector('html[data-coquille="prete"]')
    await p.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click()
    await finScene(p)
    await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
    await p.mouse.move(640, 790)
    await p.waitForTimeout(200)
    captures.push(await p.screenshot())
    await s.close()
  }
  check(Buffer.compare(captures[0], captures[1]) === 0, `chromium ${route} : page repliée par la scène identique au pixel près à la page repliée sans déplacement`)
}

for (const nav of NAVIGATEURS) {
  for (const route of ["/", "/echeances"]) {
    await scene(nav, route, false)
    await scene(nav, route, true)
  }
}
if (TEMOIN !== "sans-noms") for (const route of ["/", "/echeances"]) await finale(route)
done()
