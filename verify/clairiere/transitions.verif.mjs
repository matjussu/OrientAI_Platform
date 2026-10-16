/**
 * Transitions de navigation (sous-lot « mouvement », ordre 2026-10-16-0850 ; src/lib/clairiere/scene.ts, lot1.css),
 * mesurées sur les animations elles-mêmes (pseudo-éléments ::view-transition-*, images clés, durées, courbes) dans
 * chaque navigateur, à l'ordinateur et au téléphone :
 *
 * A. Question posée à l'accueil (charte du prototype, tableau l. 993) : accueil qui s'efface avec un léger flou (240 ms,
 *    sortie), conversation qui apparaît (240 ms), champ qui glisse de sa place sur l'accueil à la sienne (420 ms,
 *    déplacement), bulle qui part du champ (24 et 14 px plus loin, échelle 0,96, opacité 0,2 ; 420 ms, déplacement).
 *    Racine immobile ; au repos, plus aucun nom ni attribut de passage.
 * B. Même geste en mouvement réduit : fondu enchaîné, ni flou ni trajet.
 * C. Navigateur sans l'API (levier : document.startViewTransition retiré avant les scripts de la page) : aucune
 *    transition, la conversation apparaît en fondu (html[data-repli], 240 ms), la navigation aboutit.
 * D. Entre pages (Matteo 12825) : Échéances, Réglages, Mes possibilités (ancienne coquille) ; contenu sortant 100 ms,
 *    entrant 150 ms en montant de 6 px ; racine et groupes immobiles ; mouvement réduit : aucune animation.
 * E. Délai perçu : du clic au nouveau contenu dans le document, et au début de la transition (ready). À comparer avec
 *    le même relevé sur un build sans drapeau (BASE=<build de base> : les contrôles de transition y rougissent, c'est
 *    le témoin positif ; le délai y est la référence).
 *
 *   BASE=http://localhost:3141 NAVIGATEURS=chromium,firefox node verify/clairiere/transitions.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:3141"
const NAVIGATEURS = (process.env.NAVIGATEURS || "chromium,firefox").split(",")
const { check, done } = makeCheck()

const DEPLACEMENT = "cubic-bezier(0.77, 0, 0.175, 1)"
const SORTIE = "cubic-bezier(0.23, 1, 0.32, 1)"
const TAILLES = { ordi: { width: 1280, height: 860 }, tel: { width: 390, height: 844 } }
const QUESTION = "Je suis en terminale à Toulouse, que faire après le bac en informatique ?"
const sse = (ts) => ts.map((t) => `data: ${JSON.stringify(t)}\n\n`).join("")

/** Relevé de chaque transition : animations des pseudo-éléments à ready et une image plus tard, fin, état au repos. */
function instrumenter() {
  window.__vt = []
  window.__clic = null
  const orig = document.startViewTransition?.bind(document)
  if (!orig) return
  document.startViewTransition = (arg) => {
    const t = orig(arg)
    const e = { t0: performance.now(), passage: document.documentElement.dataset.passage ?? null, anims: [] }
    window.__vt.push(e)
    const lire = () =>
      document.getAnimations().filter((a) => a.effect?.pseudoElement).map((a) => {
        const k = a.effect.getKeyframes()
        const tm = a.effect.getTiming()
        return { pe: a.effect.pseudoElement, nom: a.animationName ?? "js", duree: tm.duration, courbe: a.animationName ? getComputedStyle(document.documentElement, a.effect.pseudoElement).animationTimingFunction : tm.easing, debut: k[0] ?? null, fin: k.at(-1) ?? null }
      })
    t.ready.then(() => {
      e.ready = performance.now()
      e.anims = lire()
      requestAnimationFrame(() => { e.anims2 = lire() })
    }, (err) => { e.err = String(err) })
    t.finished.then(() => { e.fin = performance.now() }, (err) => { e.err = String(err) })
    return t
  }
}

async function ouvrir(nav, taille, reducedMotion, init = null) {
  const s = await launchPage({ device: TAILLES[taille], reducedMotion, navigateur: nav, init })
  await s.page.addInitScript(instrumenter)
  await s.page.route("**/api/v1/ask/stream", (r) => r.fulfill({ status: 200, contentType: "text/event-stream", body: sse([{ type: "etape", n: 1, texte: "je cherche des formations" }]) }))
  await s.page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
  return s
}

const anim = (vt, pe, nom) => [...(vt.anims ?? []), ...(vt.anims2 ?? [])].find((a) => a.pe === pe && (nom === undefined || a.nom === nom))
const auRepos = (p) => p.evaluate(() => ({
  noms: [...document.body.querySelectorAll("*")].filter((e) => getComputedStyle(e).viewTransitionName !== "none").length,
  passage: document.documentElement.dataset.passage ?? null,
  repli: document.documentElement.dataset.repli ?? null,
}))
const attendreFin = (p) => p.waitForFunction(() => window.__vt.every((e) => e.fin || e.err) && !document.getAnimations().some((a) => a.effect?.pseudoElement?.startsWith("::view-transition")), null, { timeout: 5000 }).catch(() => {})
/** Matrice (Chromium : matrix, Firefox : matrix3d, mesure du 16/10) ou translate d'une image clé : coin haut gauche. */
const coin = (k) => {
  const m3 = /matrix3d\(([^)]+)\)/.exec(k?.transform ?? "")
  if (m3) { const v = m3[1].split(",").map(Number); return { x: v[12], y: v[13] } }
  const m = /matrix\(([^)]+)\)/.exec(k?.transform ?? "")
  if (m) { const v = m[1].split(",").map(Number); return { x: v[4], y: v[5] } }
  const t = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(k?.transform ?? "")
  return t ? { x: Number(t[1]), y: Number(t[2]) } : null
}
const proche = (a, b, tol = 1) => a !== null && b !== null && Math.abs(a - b) <= tol

async function question(nav, taille, reduit) {
  const nom = `${nav} ${taille}${reduit ? " réduit" : ""}`
  const s = await ouvrir(nav, taille, reduit ? "reduce" : "no-preference")
  const p = s.page
  const mise = taille === "ordi" ? ".cq-ordi" : ".cq-tel"
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  const champ = p.locator(`${mise} form.champ`).first()
  await champ.locator("textarea").fill(QUESTION)
  const depart = await champ.evaluate((f) => { const r = f.getBoundingClientRect(); return { x: r.left, y: r.top } })
  await champ.locator("textarea").press("Enter")
  await p.waitForURL(/\/conversation\//)
  await p.waitForSelector(`${mise} .bulle-moi`)
  await attendreFin(p)
  await p.waitForTimeout(300)
  const vts = await p.evaluate(() => window.__vt)
  const vt = vts[0] ?? {}
  const v = taille
  check(vts.length === 1, `${nom} : une transition pour la question (${vts.length})`)
  check(vt.passage === "question", `${nom} : passage « question » posé au départ (${vt.passage})`)
  const arrivee = await p.evaluate((m) => {
    const c = document.querySelector(`${m} form.champ`).getBoundingClientRect()
    const b = document.querySelector(`${m} .bulle-moi`).getBoundingClientRect()
    return { champ: { x: c.left, y: c.top }, bulle: { x: b.left, y: b.top } }
  }, mise)
  const g = anim(vt, `::view-transition-group(champ-${v})`)
  const bj = anim(vt, `::view-transition-new(bulle-${v})`, "js")
  const sortie = anim(vt, `::view-transition-old(contenu-${v})`)
  const entree = anim(vt, `::view-transition-new(contenu-${v})`)
  check(!anim(vt, "::view-transition-old(root)") && !anim(vt, "::view-transition-new(root)"), `${nom} : racine immobile (barre latérale comprise)`)
  if (!reduit) {
    check(g?.duree === 420 && g?.courbe === DEPLACEMENT, `${nom} : champ, 420 ms, déplacement (${g?.duree}, ${g?.courbe})`)
    const c0 = coin(g?.debut), c1 = coin(g?.fin)
    check(proche(c0?.x, depart.x) && proche(c0?.y, depart.y), `${nom} : le champ part de sa place sur l'accueil (${JSON.stringify(c0)} contre ${JSON.stringify(depart)})`)
    check(proche(c1?.x, arrivee.champ.x) && proche(c1?.y, arrivee.champ.y), `${nom} : le champ arrive à sa place (${JSON.stringify(c1)} contre ${JSON.stringify(arrivee.champ)})`)
    const b0 = coin(bj?.debut)
    check(bj?.duree === 420 && bj?.courbe === DEPLACEMENT, `${nom} : bulle, 420 ms, déplacement (${bj?.duree}, ${bj?.courbe})`)
    check(proche(b0?.x, depart.x + 24 - arrivee.bulle.x) && proche(b0?.y, depart.y + 14 - arrivee.bulle.y), `${nom} : la bulle part du champ, 24 et 14 px plus loin (${JSON.stringify(b0)})`)
    check(/scale\(0\.96\)/.test(bj?.debut?.transform ?? "") && Number(bj?.debut?.opacity) === 0.2, `${nom} : bulle à l'échelle 0,96 et à l'opacité 0,2 au départ`)
    check(sortie?.nom === "vt-sortie-accueil" && sortie?.duree === 240 && sortie?.courbe === SORTIE, `${nom} : accueil effacé avec flou, 240 ms, sortie (${sortie?.nom}, ${sortie?.duree})`)
  } else {
    check(!bj, `${nom} : pas de vol de la bulle`)
    check(g?.duree === 0, `${nom} : pas de trajet du champ (durée ${g?.duree})`)
    check(sortie?.nom === "vt-fondu-sortie" && sortie?.duree === 240, `${nom} : accueil en fondu seul, 240 ms (${sortie?.nom}, ${sortie?.duree})`)
  }
  check(entree?.nom === "vt-fondu-entree" && entree?.duree === 240, `${nom} : conversation en fondu, 240 ms (${entree?.nom}, ${entree?.duree})`)
  const repos = await auRepos(p)
  check(repos.noms === 0 && repos.passage === null, `${nom} : au repos, aucun nom ni attribut de passage (${JSON.stringify(repos)})`)
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console (${s.consoleErrors.slice(0, 2).join(" | ")})`)
  await s.close()
}

async function sansApi(nav, taille) {
  const nom = `${nav} ${taille} sans l'API`
  const s = await ouvrir(nav, taille, "no-preference", () => { delete Document.prototype.startViewTransition; delete document.startViewTransition })
  const p = s.page
  const mise = taille === "ordi" ? ".cq-ordi" : ".cq-tel"
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  check(await p.evaluate(() => typeof document.startViewTransition === "undefined"), `${nom} : levier en place (API absente)`)
  await p.evaluate(() => {
    window.__fondu = null
    new MutationObserver(() => {
      if (document.documentElement.dataset.repli !== undefined && !window.__fondu) {
        const m = document.querySelector(`#main, #main-tel`)
        window.__fondu = document.getAnimations().filter((a) => a.animationName === "vt-fondu-entree").map((a) => ({ cible: a.effect.target.id, duree: a.effect.getTiming().duration }))
        window.__fondu.present = Boolean(m)
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-repli"] })
  })
  await p.locator(`${mise} form.champ textarea`).first().fill(QUESTION)
  await p.locator(`${mise} form.champ textarea`).first().press("Enter")
  await p.waitForURL(/\/conversation\//)
  await p.waitForSelector(`${mise} .bulle-moi`)
  await p.waitForTimeout(700)
  const fondu = await p.evaluate(() => window.__fondu)
  check(Array.isArray(fondu) && fondu.some((f) => f.duree === 240), `${nom} : la conversation apparaît en fondu, 240 ms (${JSON.stringify(fondu)})`)
  const repos = await auRepos(p)
  check(repos.repli === null && repos.noms === 0, `${nom} : au repos, attribut de repli retiré (${JSON.stringify(repos)})`)
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console (${s.consoleErrors.slice(0, 2).join(" | ")})`)
  await s.close()
}

/** Une navigation entre pages, par le lien Next de la barre (au téléphone, cachée : clic programmé, même navigation). */
async function naviguer(p, href, attendu) {
  await p.evaluate(([h, a]) => {
    window.__clic = performance.now()
    window.__nouveau = null
    new MutationObserver((_, o) => {
      if (location.pathname === h && document.querySelector(a)) { window.__nouveau = performance.now(); o.disconnect() }
    }).observe(document.body, { childList: true, subtree: true })
    document.querySelector(`.cq-ordi a[href="${h}"], .cq-u-barre a[href="${h}"], a[href="${h}"]`).click()
  }, [href, attendu])
  await p.waitForURL(new RegExp(`${href}$`))
  await p.waitForFunction(() => window.__nouveau !== null, null, { timeout: 8000 })
  await attendreFin(p)
  await p.waitForTimeout(200)
  return p.evaluate(() => ({ vt: window.__vt.at(-1) ?? null, n: window.__vt.length, dom: window.__nouveau - window.__clic, ready: window.__vt.at(-1)?.ready ? window.__vt.at(-1).ready - window.__clic : null }))
}

async function pages(nav, taille, reduit) {
  const nom = `${nav} ${taille}${reduit ? " réduit" : ""} pages`
  const s = await ouvrir(nav, taille, reduit ? "reduce" : "no-preference")
  const p = s.page
  await p.goto(`${BASE}/echeances`)
  await p.waitForSelector('html[data-coquille="prete"]')
  const delais = []
  for (const [href, attendu, contenu] of [["/reglages", "h1, h2", `contenu-${taille}`], ["/mes-possibilites", ".cq-u-main", "contenu-ordi"], ["/echeances", "h1, h2", `contenu-${taille}`]]) {
    const avant = await p.evaluate(() => window.__vt.length)
    const r = await naviguer(p, href, attendu)
    delais.push(r)
    const vt = r.vt ?? {}
    const sort = anim(vt, `::view-transition-old(${contenu})`) ?? anim(vt, `::view-transition-old(contenu-${taille})`)
    const ent = anim(vt, `::view-transition-new(${contenu})`) ?? anim(vt, `::view-transition-new(contenu-${taille})`)
    check(r.n === avant + 1 && vt.passage === null, `${nom} vers ${href} : une transition, sans passage de question`)
    if (!reduit) {
      check(ent?.nom === "vt-entree-page" && ent?.duree === 150 && ent?.courbe === SORTIE, `${nom} vers ${href} : contenu entrant, 150 ms, sortie (${ent?.nom}, ${ent?.duree})`)
      check(/translateY\(6px\)|matrix\(1, 0, 0, 1, 0, 6\)/.test(ent?.debut?.transform ?? "") && Number(ent?.debut?.opacity) === 0, `${nom} vers ${href} : entre en montant de 6 px depuis l'opacité 0 (${ent?.debut?.transform})`)
      check(!sort || (sort.nom === "vt-sortie-page" && sort.duree === 100), `${nom} vers ${href} : contenu sortant, 100 ms (${sort?.nom}, ${sort?.duree})`)
    } else {
      check(!ent && !sort, `${nom} vers ${href} : aucune animation du contenu (${ent?.nom ?? "-"}, ${sort?.nom ?? "-"})`)
    }
    check(!anim(vt, "::view-transition-old(root)") && !anim(vt, "::view-transition-new(root)"), `${nom} vers ${href} : racine immobile`)
    const groupes = [...(vt.anims ?? [])].filter((a) => a.pe.startsWith("::view-transition-group(") && !a.pe.includes("root"))
    check(groupes.every((a) => a.duree === 0), `${nom} vers ${href} : aucun groupe ne se déplace`)
  }
  const repos = await auRepos(p)
  check(repos.noms === 0, `${nom} : au repos, aucun nom (${repos.noms})`)
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console (${s.consoleErrors.slice(0, 2).join(" | ")})`)
  console.log(`DELAIS ${nom} : ${delais.map((d) => `dom ${d.dom.toFixed(0)} ms, ready ${d.ready === null ? "-" : d.ready.toFixed(0) + " ms"}`).join(" ; ")}`)
  await s.close()
}

for (const nav of NAVIGATEURS) {
  for (const taille of ["ordi", "tel"]) {
    await question(nav, taille, false)
    await question(nav, taille, true)
    await sansApi(nav, taille)
    await pages(nav, taille, false)
    await pages(nav, taille, true)
  }
}
done()
