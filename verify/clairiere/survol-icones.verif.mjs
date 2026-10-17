/**
 * Survol des icônes (ordre Jarvis 2026-10-17-1515, choix de Matteo 13011) : interactions dans le site (verify-kit,
 * étape 2). Chromium seulement (pas de WebKit, décision de Matteo du 17/10).
 *
 * Partout où les six boutons apparaissent sur ordinateur : accueil barre ouverte, accueil barre repliée (Envoyer et
 * Micro), conversation (Envoyer et Micro), barre latérale (Mes possibilités, Échéances, Rendez-vous, Loupe).
 * - au repos rien ne tourne ; au survol, l'animation choisie démarre, sur la bonne propriété ;
 * - au clavier (Tab), le focus joue la même chose ;
 * - mouvement réduit : aucun déplacement, les fondus restent (témoin : la même mesure voit les déplacements en
 *   mouvement normal) ;
 * - toucher : toutes les règles :hover du fichier sont sous (hover: hover), média faux au toucher (témoin : une règle
 *   non gardée injectée est trouvée). Un appui émulé ne pose pas :hover dans Chromium (mesure du 17/10, PR #110) :
 *   taper ne prouverait rien ;
 * - téléphone : la pastille du jour ajoutée à IcoCalendrier reste invisible dans le menu ;
 * - axe sans violation, 0 erreur console.
 *
 * Lancer depuis la racine du projet, serveur sur BASE (par défaut http://localhost:4481) :
 *   BASE=http://localhost:4481 node verify/clairiere/survol-icones.verif.mjs
 */
import { createRequire } from "node:module"
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4481"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const { check, done } = makeCheck()

const JOUR = "2027-01-15T12:00:00+01:00"
const t = (min) => new Date(new Date(JOUR).getTime() - min * 60_000).toISOString()
const HISTOIRE = JSON.stringify({
  version: 2,
  conversations: [
    { id: "toulouse", title: "Licence ou BUT info à Toulouse ?", createdAt: t(1), updatedAt: t(1), messages: [{ id: "m1", role: "user", content: "Licence info, BUT info ou INSA ?", createdAt: t(1) }, { id: "m2", role: "assistant", content: "Trois voies possibles.", createdAt: t(1) }] },
    { id: "insa", title: "Combien coûte une année à l'INSA ?", createdAt: t(2), updatedAt: t(2), messages: [] },
  ],
})

// Ce que chaque survol doit lancer : propriétés de transition attendues, ou nom des keyframes.
const ATTENDU = {
  envoyer: ["trans:transform", "trans:box-shadow"],
  micro: ["trans:transform"],
  poss: ["trans:fill"],
  ech: ["trans:opacity", "trans:transform"],
  rdv: ["anim:survol-signe"],
  loupe: ["trans:transform"],
}
const DEPLACEMENT = (n) => n === "trans:transform" || n.startsWith("anim:survol-")

const ouvrir = async (opts = {}) => {
  const s = await launchPage({ device: { width: 1280, height: 860 }, initStorage: { orientai_history_v2: HISTOIRE }, ...opts })
  await s.page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
  await s.page.clock.setFixedTime(new Date(JOUR))
  return s
}
const aller = async (p, chemin) => {
  const r = await p.goto(BASE + chemin)
  check(r.status() === 200, `${chemin} servi en 200`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await settle(p)
}
const cibles = (p) => {
  const barre = p.locator('.cq-ordi nav[aria-label="Navigation principale"]')
  return {
    envoyer: p.locator(".cq-ordi .envoyer").first(),
    micro: p.locator(".cq-ordi .micro").first(),
    poss: barre.locator('a[href="/mes-possibilites"]'),
    ech: barre.locator('a[href="/echeances"]'),
    rdv: barre.locator('a[href="/rendez-vous"]'),
    loupe: barre.getByRole("button", { name: "Rechercher dans vos questions" }),
  }
}
// Animations en cours sur l'élément et ses descendants.
const animations = (l) =>
  l.evaluate((e) =>
    e
      .getAnimations({ subtree: true })
      .filter((a) => a.playState === "running")
      .map((a) => (a.animationName ? `anim:${a.animationName}` : `trans:${a.transitionProperty}`)),
  )
const repos = async (p) => {
  await p.mouse.move(640, 3)
  await p.waitForTimeout(450)
}

// Survol de chaque bouton d'un écran ; rend la liste de ceux qui se déplacent.
async function survoler(p, ecran, noms, reduit = false) {
  const c = cibles(p)
  const bougent = []
  for (const nom of noms) {
    const l = c[nom]
    check((await l.count()) === 1, `${ecran} : ${nom} présent`)
    check((await animations(l)).length === 0, `${ecran} : ${nom}, rien ne tourne au repos`)
    await l.hover()
    await p.waitForTimeout(40)
    const a = await animations(l)
    if (a.some(DEPLACEMENT)) bougent.push(nom)
    if (!reduit) {
      const manque = ATTENDU[nom].filter((x) => !a.includes(x))
      check(manque.length === 0, `${ecran} : ${nom}, le survol lance ${ATTENDU[nom].join(" + ")} (vu : ${a.join(", ") || "rien"})`)
    }
    await repos(p)
  }
  return bougent
}

// ---- Ordinateur, souris : accueil ouvert, accueil replié, conversation ---------------------------------------------
{
  const s = await ouvrir()
  const p = s.page
  await aller(p, "/")
  check(await p.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches), "ordinateur : la page voit une souris (témoin du contexte)")
  const bougent = await survoler(p, "accueil", ["envoyer", "micro", "poss", "ech", "rdv", "loupe"])
  check(bougent.join() === "envoyer,micro,ech,rdv,loupe", `mouvement normal : 5 boutons se déplacent, Mes possibilités est un fondu (bougent : ${bougent.join(", ")})`)

  // État d'arrivée : lu sur les styles calculés, pas seulement sur la présence d'une animation.
  const c = cibles(p)
  await c.envoyer.hover()
  await p.waitForTimeout(400)
  check((await c.envoyer.evaluate((e) => getComputedStyle(e).transform)) === "matrix(1, 0, 0, 1, 0, -2)", "accueil : Envoyer survolé est levé de 2 px")
  await repos(p)
  await c.ech.hover()
  await p.waitForTimeout(400)
  check((await c.ech.locator(".ico-jour").evaluate((e) => getComputedStyle(e).opacity)) === "1", "accueil : la pastille d'Échéances est allumée au survol")
  await repos(p)
  check((await c.ech.locator(".ico-jour").evaluate((e) => getComputedStyle(e).opacity)) === "0", "accueil : la pastille d'Échéances est éteinte au repos")

  await p.locator('.cq-ordi nav[aria-label="Navigation principale"]').getByRole("button", { name: "Replier le menu" }).click()
  await p.waitForTimeout(700)
  await survoler(p, "accueil barre repliée", ["envoyer", "micro"])
  await p.locator(".cq-ordi").getByRole("button", { name: "Afficher le menu" }).first().click()
  await p.waitForTimeout(700)

  await aller(p, "/conversation/toulouse")
  await survoler(p, "conversation", ["envoyer", "micro", "poss", "ech", "rdv", "loupe"])

  await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))))
  await p.addScriptTag({ path: AXE })
  const violations = await p.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
  check(violations.length === 0, `conversation : axe sans violation (${violations.join(", ") || "0"})`)
  check(s.consoleErrors.length === 0, `ordinateur : 0 erreur console (${s.consoleErrors.join(" | ")})`)
  await s.close()
}

// ---- Clavier ------------------------------------------------------------------------------------------------------
{
  const s = await ouvrir()
  const p = s.page
  await aller(p, "/")
  await p.mouse.move(640, 3)
  const c = cibles(p)
  const vus = new Set()
  for (let i = 0; i < 40 && vus.size < 6; i++) {
    await p.keyboard.press("Tab")
    for (const [nom, l] of Object.entries(c)) {
      if (vus.has(nom) || !(await l.evaluate((e) => e === document.activeElement))) continue
      await p.waitForTimeout(40)
      const a = await animations(l)
      if (ATTENDU[nom].every((x) => a.includes(x))) vus.add(nom)
      await p.waitForTimeout(450)
    }
  }
  const manque = Object.keys(c).filter((n) => !vus.has(n))
  check(manque.length === 0, `clavier : le focus joue l'animation des 6 boutons (manquent : ${manque.join(", ") || "aucun"})`)
  check(s.consoleErrors.length === 0, "clavier : 0 erreur console")
  await s.close()
}

// ---- Mouvement réduit ---------------------------------------------------------------------------------------------
{
  const s = await ouvrir({ reducedMotion: "reduce" })
  const p = s.page
  await aller(p, "/")
  check(await p.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), "réduit : la page voit le réglage (témoin du contexte)")
  const bougent = await survoler(p, "réduit", ["envoyer", "micro", "poss", "ech", "rdv", "loupe"], true)
  check(bougent.length === 0, `réduit : aucun déplacement au survol (bougent : ${bougent.join(", ") || "aucun"})`)
  const c = cibles(p)
  await c.poss.hover()
  await p.waitForTimeout(300)
  check((await c.poss.locator("path").evaluate((e) => getComputedStyle(e).fill)) === "rgb(232, 176, 75)", "réduit : le signet se remplit encore (fondu gardé)")
  await repos(p)
  // Sans grandir : au repos scale(0) comme en mouvement normal (invisible : même boîte dans les deux réglages,
  // barre.verif.mjs C), au survol l'échelle 1 d'un coup, sans transition de transform ; seule l'opacité est en fondu.
  const echelle = () => c.ech.locator(".ico-jour").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform === "none" ? undefined : getComputedStyle(e).transform).a)
  const auRepos = await echelle()
  await c.ech.hover()
  const transition = await c.ech.locator(".ico-jour").evaluate((e) => getComputedStyle(e).transitionProperty)
  await p.waitForTimeout(400)
  const opacite = await c.ech.locator(".ico-jour").evaluate((e) => getComputedStyle(e).opacity)
  const auSurvol = await echelle()
  check(opacite === "1" && auRepos === 0 && auSurvol === 1 && !/transform|all/.test(transition), `réduit : le jour s'allume en fondu, sans grandir (opacité ${opacite}, échelle ${auRepos} puis ${auSurvol}, transition sur ${transition})`)
  await s.close()
}

// ---- Toucher : la garde (hover: hover) ----------------------------------------------------------------------------
const survols = (page) =>
  page.evaluate(() => {
    const r = { gardees: 0, nonGardees: [] }
    const vise = /\.envoyer|\.micro|mes-possibilites|echeances|rendez-vous|hist-tete/
    const parcourir = (regles, garde) => {
      for (const regle of regles) {
        const g = garde || (regle instanceof CSSMediaRule && /hover:\s*hover/.test(regle.conditionText))
        if (regle instanceof CSSStyleRule && regle.selectorText.includes(":hover") && vise.test(regle.selectorText)) {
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
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 860 }, hasTouch: true, isMobile: true })
  const p = await ctx.newPage()
  await p.goto(BASE + "/")
  await settle(p)
  check(!(await p.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)), "toucher : le média (hover: hover) and (pointer: fine) est faux")
  const avant = await survols(p)
  check(avant.gardees >= 8 && avant.nonGardees.length === 0, `toucher : ${avant.gardees} règles de survol des 6 boutons, toutes sous (hover: hover) (non gardées : ${avant.nonGardees.join(", ") || "aucune"})`)
  await p.addStyleTag({ content: ".envoyer:hover{transform:translateY(-2px)}" })
  const apres = await survols(p)
  check(apres.nonGardees.length === 1, `toucher, témoin : une règle non gardée injectée est trouvée (${apres.nonGardees.length})`)
  await ctx.close()
  await s.close()
}

// ---- Téléphone : la pastille du calendrier reste invisible dans le menu -------------------------------------------
{
  const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, initStorage: { orientai_history_v2: HISTOIRE } })
  const p = s.page
  await p.clock.setFixedTime(new Date(JOUR))
  await aller(p, "/")
  await p.locator(".cq-tel").getByRole("button", { name: "Menu" }).click()
  await p.waitForTimeout(700)
  const jours = await p.locator(".cq-tel .ico-jour").evaluateAll((l) => l.map((e) => getComputedStyle(e).opacity))
  check(jours.length >= 1 && jours.every((o) => o === "0"), `téléphone : la pastille du calendrier est invisible dans le menu (${jours.length} vue(s), opacités ${jours.join(", ")})`)
  check(s.consoleErrors.length === 0, `téléphone : 0 erreur console (${s.consoleErrors.join(" | ")})`)
  await s.close()
}

done()
