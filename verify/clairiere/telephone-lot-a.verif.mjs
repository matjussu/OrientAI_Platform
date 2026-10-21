/**
 * Lot A du téléphone (ordre 2026-10-21-0826, retours de Matteo du 21/10 sur iPhone 16e, Safari et Chrome iOS).
 * Chromium seulement (jamais WebKit sur cette machine) : le vrai témoin de Safari et de Chrome iOS est l'iPhone de Matteo.
 *
 * A1 Bandes de Safari. Mesuré sur ses captures Safari 1 et 3 : chaque bande a la couleur du canevas (fond de html, sinon
 *    de body). Contrôle : sur 7 pages, la couleur du canevas égale celle des bords de la page peinte (rangées du haut et du
 *    bas d'une capture à 390 x 701, hauteur laissée à la page par Safari sur ses captures), menu fermé puis ouvert (voile
 *    composé). Accueil : aucune bande ; les trois variantes d'essai de l'itération 2 (route /essai-bord/<n>, coquille.css,
 *    « Bords de l'accueil ») : 1, bords de la page à la couleur du canevas ; 2, deux bandes fixes de 12 px (plus de 10 px :
 *    Safari prend leur background-color, règle de WebKit relue par J. Bell) à la couleur du bord de page qui les jouxte,
 *    voilées sous le menu ; 3, viewport-fit=cover dans le viewport servi. Ce que Safari en fait : iPhone.
 * A2 Échéances qui glisse de côté. Contrôle de structure (overflow-x des conteneurs de page, touch-action de la rangée,
 *    rangée de filtres bord à bord : premier filtre à la gouttière au repos, dernier à 16 px du bord en fin de course) et
 *    de geste : un contenu de 600 px est posé dans le conteneur par la sonde (ce que Safari compte en trop sous ce
 *    conteneur n'est pas établi, voir coquille.css), puis glissés horizontaux au doigt (événements tactiles de Chromium,
 *    CDP) sur la page et sur la rangée de filtres : la page ne bouge pas, la rangée glisse seule.
 * A3 Clavier de Chrome iOS. Doublure de visualViewport (Chromium sans écran n'a pas de clavier) : zone visible réduite
 *    sans décalage (Chrome iOS, la capture 8) -> la page monte jusqu'à montrer le champ ; zone réduite et décalée sur le
 *    champ (Safari) -> rien ne bouge ; sortie du champ -> retour immédiat. Itération 2 : clavier qui s'ouvre en 16 pas
 *    (un événement par image pendant la montée, supposé pour Chrome iOS) -> la page monte de l'écart juste, à 2 px près
 *    (avant le correctif : 398 px pour 320). La garantie ne porte que sur cette doublure.
 * A4 « ? » orphelin. Bulle de l'élève (« ... quoi ? » saisi avec une espace simple) rendue à toutes les largeurs de 120 à
 *    340 px : le « ? » n'est jamais seul sur sa ligne ; texte de la bulle sans espace sécable devant ? ! : ;.
 * A5 Vos questions sur un appareil neuf : la phrase du menu ; avec une question enregistrée : la carte, pas la phrase.
 *
 * Témoin rouge : la même suite contre main 36c6319 servie en local (BASE=http://localhost:4411).
 * CAPTURES=<dossier> : écrit les captures de chaque point (suffixées par SUFFIXE, par défaut « apres »).
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/telephone-lot-a.verif.mjs
 */
import { mkdirSync } from "node:fs"
import { join } from "node:path"

import { launchPage, makeCheck, settle, UA } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const CAPTURES = process.env.CAPTURES || ""
const SUFFIXE = process.env.SUFFIXE || "apres"
const { check, done } = makeCheck()
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })
const capture = async (p, nom) => {
  if (CAPTURES) await p.screenshot({ path: join(CAPTURES, `${nom}-${SUFFIXE}.png`) })
}

const H = 701
const VOILE = [15, 31, 22] // rgba(15,31,22,.42), MenuTelephone.tsx
const voile = (c) => c.map((v, k) => Math.round(0.58 * v + 0.42 * VOILE[k]))
const ecart = (a, b) => Math.max(...a.map((v, k) => Math.abs(v - b[k])))
const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number)
const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()

// Historique d'une question (format orientai_history_v2, src/lib/storage/conversations.ts). Question saisie avec une
// espace simple avant « ? », comme Matteo.
const QUESTION = "Licence ou BUT en informatique, je ne sais pas quoi choisir, c'est quoi la différence ?"
const ID = "verif-lot-a"
const quand = "2026-10-21T08:00:00.000Z"
const HISTORIQUE = JSON.stringify({
  version: 2,
  conversations: [{
    id: ID, title: "Licence ou BUT en informatique", createdAt: quand, updatedAt: quand,
    messages: [
      { id: "m1", role: "user", content: QUESTION, createdAt: quand },
      { id: "m2", role: "assistant", content: "La licence est plus théorique, le BUT plus appliqué.", createdAt: quand },
    ],
  }],
})

// Réponses HTTP en erreur ajoutées au relevé de la console, avec leur adresse ; moteur absent en local : fiches et titre
// et résumé simulés comme dans fond-document.verif.mjs et ecran-fixe.verif.mjs.
const telephone = async (opts = {}) => {
  const s = await launchPage({ device: { width: 390, height: opts.hauteur ?? H }, hasTouch: true, ua: UA.ios, ...opts })
  s.page.on("response", (r) => r.status() >= 400 && s.consoleErrors.push(`HTTP ${r.status()} ${r.url()}`))
  await s.page.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
  await s.page.route("**/api/v1/summarize", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: "Résumé de la conversation, assez long pour le schéma du relais.", model: "test", latency_ms: 1 }) }))
  await s.page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Licence ou BUT en informatique" }) }))
  return s
}
const prete = async (p, url) => {
  await p.goto(BASE + url)
  await p.waitForSelector('html[data-coquille="prete"]')
  await settle(p)
}
const immobile = (p) => p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity), null, { timeout: 10000 })

// Décodage des captures par le canevas d'une page vierge du même navigateur (aucune bibliothèque d'image installée).
async function decodeur(ctx) {
  const d = await ctx.newPage()
  return async (buf) => {
    const r = await d.evaluate(async (b64) => {
      const img = new Image()
      img.src = `data:image/png;base64,${b64}`
      await img.decode()
      const c = document.createElement("canvas")
      c.width = img.width
      c.height = img.height
      c.getContext("2d").drawImage(img, 0, 0)
      return { w: img.width, h: img.height, d: Array.from(c.getContext("2d").getImageData(0, 0, img.width, img.height).data) }
    }, buf.toString("base64"))
    // Moyenne d'une rangée de pixels.
    return (y) => {
      const s = [0, 0, 0]
      for (let x = 0; x < r.w; x++) for (let k = 0; k < 3; k++) s[k] += r.d[(y * r.w + x) * 4 + k]
      return s.map((v) => Math.round(v / r.w))
    }
  }
}
const canevas = (p) => p.evaluate(() => {
  const h = getComputedStyle(document.documentElement).backgroundColor
  return h === "rgba(0, 0, 0, 0)" || h === "transparent" ? getComputedStyle(document.body).backgroundColor : h
})
// Éléments fixed ou sticky collés à un bord : Safari leur prend la couleur de sa bande (W. Hsieh, WebKit 301756).
const bords = (p) => p.evaluate(() => [...document.querySelectorAll("*")].filter((e) => {
  if (!["fixed", "sticky"].includes(getComputedStyle(e).position)) return false
  const r = e.getBoundingClientRect()
  return r.height > 0 && r.width > innerWidth * 0.5 && (r.top <= 8 || r.bottom >= innerHeight - 8)
}).map((e) => ({ classe: String(e.className), haut: e.getBoundingClientRect().top <= 8, fond: getComputedStyle(e).backgroundColor, h: Math.round(e.getBoundingClientRect().height), l: Math.round(e.getBoundingClientRect().width) })))
const menu = async (p) => {
  await p.locator('.cq-tel button[aria-label="Menu"]').filter({ visible: true }).first().click()
  await p.getByRole("navigation", { name: "Menu" }).waitFor()
  await immobile(p)
}

// ---------- A1 : bandes ----------
{
  const s = await telephone({ initStorage: { orientai_history_v2: HISTORIQUE } })
  const p = s.page
  const lire = await decodeur(s.ctx)
  for (const route of ["/echeances", "/questions", "/mes-possibilites", "/rendez-vous", "/reglages", `/conversation/${ID}`]) {
    await prete(p, route)
    const rangee = await lire(await p.screenshot())
    const haut = rangee(0), bas = rangee(H - 1)
    const c = rgb(await canevas(p))
    if (route.startsWith("/conversation")) {
      // Le halo doré du champ (decor.json, conversation-tel) descend jusqu'au bord du bas : aucune couleur unie ne le
      // prolonge. Bord du haut contrôlé ; bas relevé (côtés et centre) pour le rapport et le BACKLOG, sans seuil.
      check(ecart(c, haut) <= 2, `A1 ${route} : canevas ${hex(c)}, bord du haut ${hex(haut)}`)
      const im = await lire(await p.screenshot({ clip: { x: 0, y: H - 1, width: 390, height: 1 } }))
      console.log(`  relevé ${route} : bord du bas, moyenne ${hex(im(0))} (halo du champ) ; écart au canevas ${ecart(c, im(0))}`)
    } else check(ecart(c, haut) <= 2 && ecart(c, bas) <= 2, `A1 ${route} : canevas ${hex(c)}, bords de la page haut ${hex(haut)} bas ${hex(bas)}`)
    const b = await bords(p)
    check(b.length === 0, `A1 ${route} : aucun élément fixe collé au bord${b.length ? " : " + b.map((x) => x.classe).join(", ") : ""}`)
    if (route === "/echeances") await capture(p, "a1-echeances")
    await menu(p)
    const m = rgb(await canevas(p))
    check(ecart(m, voile(haut)) <= 1, `A1 ${route}, menu ouvert : canevas ${hex(m)} (bord voilé ${hex(voile(haut))})`)
  }

  // Accueil : plus aucune bande fixe ; pas de liseré clair au bord haut (rangée 0 contre rangée 3).
  await prete(p, "/")
  const nue = await lire(await p.screenshot())
  const b0 = await bords(p)
  check(b0.length === 0, `A1 accueil : aucun élément fixe collé au bord${b0.length ? " : " + b0.map((x) => x.classe).join(", ") : ""}`)
  check(ecart(nue(0), nue(3)) <= 3, `A1 accueil : pas de liseré clair au bord haut de la page (rangée 0 ${hex(nue(0))}, rangée 3 ${hex(nue(3))})`)
  await capture(p, "a1-accueil")
  const c0 = rgb(await canevas(p))

  // Route d'essai servie, sinon un rouge et la variante sautée (le témoin d'avant l'itération 2 n'a pas la route).
  const essai = async (n) => {
    const r = await p.goto(`${BASE}/essai-bord/${n}`)
    check(r?.status() === 200, `A1 essai ${n} : route /essai-bord/${n} servie (HTTP ${r?.status()})`)
    if (r?.status() !== 200) return false
    await prete(p, `/essai-bord/${n}`)
    return true
  }
  // Variante 1 : les bords de la page prennent la couleur du canevas (celle des barres de Safari, photo 1 du 21/10).
  if (await essai(1)) {
  const v1 = await lire(await p.screenshot())
  check(ecart(c0, v1(0)) <= 3 && ecart(c0, v1(H - 1)) <= 3, `A1 essai 1 : bords de la page ${hex(v1(0))} / ${hex(v1(H - 1))}, canevas ${hex(c0)}`)
  check((await bords(p)).length === 0, "A1 essai 1 : aucun élément fixe collé au bord")
  await capture(p, "a1-essai-1")
  }

  // Variante 2 : deux bandes fixes de plus de 10 px sur toute la largeur, à la couleur du bord de page qui les jouxte.
  if (await essai(2)) {
  const v2 = await lire(await p.screenshot())
  const b2 = await bords(p)
  const bh = b2.find((x) => x.haut), bb = b2.find((x) => !x.haut)
  check(b2.length === 2 && bh && bb && bh.h > 10 && bb.h > 10 && bh.l >= 390 * 0.9 && bb.l >= 390 * 0.9,
    `A1 essai 2 : une bande fixe en haut et une en bas, plus de 10 px de haut, 90 % de large au moins (${b2.map((x) => `${x.classe} ${x.l}x${x.h}`).join(", ") || "aucune"})`)
  check(Boolean(bh) && ecart(rgb(bh.fond), v2(bh.h)) <= 3, `A1 essai 2 : bande du haut ${bh ? hex(rgb(bh.fond)) : "absente"}, page dessous ${hex(v2(bh ? bh.h : 0))}`)
  check(Boolean(bb) && ecart(rgb(bb.fond), v2(H - 1 - bb.h)) <= 3, `A1 essai 2 : bande du bas ${bb ? hex(rgb(bb.fond)) : "absente"}, page dessus ${hex(v2(H - 1 - (bb ? bb.h : 0)))}`)
  await capture(p, "a1-essai-2")
  await menu(p)
  const bm = await bords(p)
  const bmh = bm.find((x) => x.haut), bmb = bm.find((x) => !x.haut)
  check(Boolean(bmh && bmb && bh && bb) && ecart(rgb(bmh.fond), voile(rgb(bh.fond))) <= 2 && ecart(rgb(bmb.fond), voile(rgb(bb.fond))) <= 2,
    `A1 essai 2, menu ouvert : bandes voilées ${bmh ? hex(rgb(bmh.fond)) : "-"} / ${bmb ? hex(rgb(bmb.fond)) : "-"}`)
  }

  // Variante 3 : viewport-fit=cover servi (ce que Safari en fait ne se mesure que sur l'iPhone).
  if (await essai(3)) {
  const vp = await p.evaluate(() => document.querySelector('meta[name="viewport"]')?.content ?? "")
  check(vp.includes("viewport-fit=cover"), `A1 essai 3 : viewport « ${vp} »`)
  check((await bords(p)).length === 0, "A1 essai 3 : aucun élément fixe collé au bord")
  }
  // Accueil sans variante : viewport sans cover (témoin que la variante ne fuit pas sur l'accueil).
  await prete(p, "/")
  const vp0 = await p.evaluate(() => document.querySelector('meta[name="viewport"]')?.content ?? "")
  check(!vp0.includes("viewport-fit"), `A1 accueil : viewport « ${vp0} » sans viewport-fit`)
  check(s.consoleErrors.length === 0, `A1 : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  await s.close()
}

// ---------- A2 : Échéances ne glisse pas de côté ----------
{
  // Contexte mobile (isMobile) : sans lui, Chromium ne fait pas défiler en largeur au doigt (mesuré sur main 36c6319 :
  // scrollLeft 0 sans, 242 avec, même glissé) et le contrôle du geste serait vert des deux côtés. launchPage ne le pose
  // pas : contexte ouvert sur le navigateur du kit.
  const s0 = await telephone({ hauteur: 844 })
  const ctx = await s0.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: UA.ios })
  const p = await ctx.newPage()
  const s = { ctx, page: p, consoleErrors: [], close: () => s0.close() }
  p.on("console", (m) => m.type() === "error" && s.consoleErrors.push(m.text()))
  p.on("pageerror", (e) => s.consoleErrors.push(String(e)))
  await prete(p, "/echeances")
  const structure = await p.evaluate(() => ({
    pages: [...document.querySelectorAll(".cq-tel .ech-page")].map((e) => getComputedStyle(e).overflowX),
    filtres: getComputedStyle(document.querySelector(".cq-tel .filtres")).touchAction,
  }))
  check(structure.pages.length > 0 && structure.pages.every((o) => o === "hidden"), `A2 : conteneur de la page en overflow-x hidden (${structure.pages.join(", ")})`)
  check(structure.filtres === "pan-y", `A2 : rangée de filtres en touch-action pan-y (${structure.filtres})`)
  // Bord à bord (itération 2, photo 2 de Matteo : rangée rognée à la gouttière) : la rangée couvre l'écran, le premier
  // filtre reste à la gouttière (16 px) au repos, le dernier finit à 16 px du bord en fin de course, et la page ne
  // déborde pas en largeur.
  const rangee = (fin) => p.evaluate((f) => {
    const r = document.querySelector(".cq-tel .filtres")
    if (f) r.scrollLeft = r.scrollWidth
    const bs = [...r.querySelectorAll(".filtre")], b = r.getBoundingClientRect()
    return { g: Math.round(b.left), d: Math.round(b.right), premier: Math.round(bs[0].getBoundingClientRect().left), dernier: Math.round(bs.at(-1).getBoundingClientRect().right), sw: document.documentElement.scrollWidth }
  }, fin)
  const r0 = await rangee(false)
  check(r0.g === 0 && r0.d === 390, `A2 : rangée de filtres bord à bord (de ${r0.g} à ${r0.d} px)`)
  check(r0.premier === 16, `A2 : premier filtre à la gouttière au repos (x ${r0.premier})`)
  check(r0.sw === 390, `A2 : la page ne déborde pas en largeur (scrollWidth ${r0.sw})`)
  await capture(p, "a2-echeances-repos")
  const r1 = await rangee(true)
  check(r1.dernier === 374, `A2 : dernier filtre à 16 px du bord en fin de course (bord droit ${r1.dernier})`)
  await capture(p, "a2-echeances-fin-de-course")
  await p.evaluate(() => { document.querySelector(".cq-tel .filtres").scrollLeft = 0 })
  // Contenu plus large que l'écran posé par la sonde dans le conteneur de la page.
  await p.evaluate(() => {
    const d = document.createElement("div")
    d.setAttribute("data-sonde-large", "")
    d.style.cssText = "flex:none;width:600px;height:1px"
    document.querySelector(".cq-tel .ech-defile").append(d)
  })
  const cdp = await s.ctx.newCDPSession(p)
  const glisser = async (x0, y0, x1, y1) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] })
    for (let i = 1; i <= 12; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / 12, y: y0 + ((y1 - y0) * i) / 12 }] })
      await p.waitForTimeout(16)
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    await p.waitForTimeout(600)
  }
  const etat = () => p.evaluate(() => ({
    page: document.querySelector(".cq-tel .ech-defile").scrollLeft,
    filtres: document.querySelector(".cq-tel .filtres").scrollLeft,
    carte: Math.round(document.querySelector(".cq-tel .prochaine").getBoundingClientRect().left),
  }))
  const avant = await etat()
  const carte = await p.locator(".cq-tel .prochaine").boundingBox()
  await glisser(300, carte.y + 60, 60, carte.y + 66)
  const apresCarte = await etat()
  check(apresCarte.page === 0 && apresCarte.carte === avant.carte, `A2 : glissé horizontal sur la carte, la page ne bouge pas (scrollLeft ${apresCarte.page}, carte x ${avant.carte} -> ${apresCarte.carte})`)
  const rang = await p.locator(".cq-tel .filtres").boundingBox()
  await glisser(330, rang.y + rang.height / 2, 120, rang.y + rang.height / 2 + 4)
  const apresFiltres = await etat()
  check(apresFiltres.page === 0, `A2 : glissé sur la rangée de filtres, la page ne bouge pas (scrollLeft ${apresFiltres.page})`)
  check(apresFiltres.filtres > 0, `A2 : la rangée de filtres glisse seule (scrollLeft ${apresFiltres.filtres})`)
  await capture(p, "a2-echeances-apres-glisse")
  // Contrôle du geste : un glissé vertical fait toujours défiler la page.
  await glisser(200, 700, 204, 300)
  const vertical = await p.evaluate(() => document.querySelector(".cq-tel .ech-defile").scrollTop)
  check(vertical > 0, `A2 : le glissé vertical fait défiler la page (scrollTop ${vertical})`)
  check(s.consoleErrors.length === 0, `A2 : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  await s.close()
}

// ---------- A3 : clavier qui couvre le champ (doublure de visualViewport) ----------
{
  const s = await telephone({
    hauteur: 844,
    init: () => {
      const vv = new EventTarget()
      let hauteur = innerHeight, haut = 0
      Object.defineProperties(vv, {
        height: { get: () => hauteur }, width: { get: () => innerWidth }, offsetTop: { get: () => haut },
        offsetLeft: { get: () => 0 }, pageTop: { get: () => haut }, pageLeft: { get: () => 0 }, scale: { get: () => 1 },
      })
      Object.defineProperty(window, "visualViewport", { get: () => vv })
      window.__clavier = (h, t) => { hauteur = h; haut = t; vv.dispatchEvent(new Event("resize")) }
    },
  })
  const p = s.page
  await prete(p, "/")
  const CLAVIER = 336 // hauteur du clavier de la capture 8 (en px CSS, à l'échelle 390 / 591)
  const visible = 844 - CLAVIER
  const champ = p.locator(".cq-tel textarea")
  const basChamp = async () => p.evaluate(() => document.querySelector(".cq-tel form.champ").getBoundingClientRect().bottom)
  const repos = await basChamp()
  check(repos > visible, `A3 : sans décalage, le clavier couvrirait le champ (bas du champ ${Math.round(repos)}, zone visible ${visible})`)
  // Chrome iOS : zone visible réduite, pas de décalage.
  await champ.focus()
  await p.evaluate((h) => window.__clavier(h, 0), visible)
  await p.waitForTimeout(400)
  const chrome = await p.evaluate(() => document.querySelector(".cq-tel #main-tel").getAttribute("data-clavier"))
  const basChrome = await basChamp()
  check(chrome !== null && basChrome <= visible - 11, `A3 Chrome iOS : la page monte de ${chrome ?? "0"} px, bas du champ ${Math.round(basChrome)} sous ${visible}`)
  await capture(p, "a3-clavier-chrome-ios")
  // Sortie du champ, clavier fermé : la page revient.
  // Retour immédiat, sans transition (itération 2, fin de la vidéo de Matteo : bande vide sous la page pendant le retour) :
  // transformation lue deux images après la fermeture.
  await champ.blur()
  const retour = await p.evaluate(async () => {
    window.__clavier(innerHeight, 0)
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r))
    return { a: document.querySelector(".cq-tel #main-tel").getAttribute("data-clavier"), t: getComputedStyle(document.querySelector(".cq-tel #main-tel")).transform }
  })
  check(retour.a === null && retour.t === "none", `A3 : clavier fermé, la page revient d'un coup (data-clavier ${retour.a}, transform ${retour.t} trois images après)`)
  // Safari : zone visible réduite et déjà décalée sur le champ.
  await champ.focus()
  const decalageSafari = Math.ceil(repos + 12 - visible)
  await p.evaluate(([h, t]) => window.__clavier(h, t), [visible, decalageSafari])
  await p.waitForTimeout(400)
  const safari = await p.evaluate(() => document.querySelector(".cq-tel #main-tel").getAttribute("data-clavier"))
  check(safari === null, `A3 Safari (zone visible décalée de ${decalageSafari} px sur le champ) : la page ne bouge pas (data-clavier ${safari})`)
  // Clavier qui s'ouvre en 16 pas, un événement toutes les 16 ms pendant la montée de la page (itération 2, vidéo Chrome
  // iOS de Matteo : au toucher du champ, page montée trop haut, vide crème). Écart juste : celui d'un seul événement.
  await champ.blur()
  await p.evaluate(() => window.__clavier(innerHeight, 0))
  await p.waitForTimeout(400)
  await champ.focus()
  for (let i = 1; i <= 16; i++) {
    await p.evaluate((h) => window.__clavier(h, 0), 844 - Math.round((CLAVIER * i) / 16))
    await p.waitForTimeout(16)
  }
  await p.waitForTimeout(600)
  const pas = Number(await p.evaluate(() => document.querySelector(".cq-tel #main-tel").getAttribute("data-clavier")))
  const juste = Math.ceil(repos + 12 - visible)
  check(Math.abs(pas - juste) <= 2, `A3 Chrome iOS, clavier en 16 pas : la page monte de ${pas} px (juste : ${juste})`)
  const fond = await p.evaluate(() => getComputedStyle(document.querySelector(".cq-tel #main-tel").parentElement).backgroundColor)
  check(fond === "rgb(24, 47, 33)", `A3 : derrière la page de l'accueil, le vert du bas de l'accueil, pas le crème (${fond})`)
  check(s.consoleErrors.length === 0, `A3 : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  await s.close()
}

// ---------- A4 : « ? » orphelin dans la bulle de l'élève ----------
{
  const s = await telephone({ initStorage: { orientai_history_v2: HISTORIQUE } })
  const p = s.page
  await prete(p, `/conversation/${ID}`)
  const bulle = p.locator(".cq-tel p.bulle-moi").first()
  await bulle.waitFor()
  await capture(p, "a4-bulle")
  const texte = await bulle.textContent()
  check(!/[ \t ]([?!:;])/.test(texte) && texte.includes(" ?"), `A4 : texte de la bulle sans espace sécable devant ? ! : ; (« ...${texte.slice(-12)} »)`)
  const r = await bulle.evaluate((el) => {
    const noeud = [...el.childNodes].find((n) => n.nodeType === 3)
    const t = noeud.textContent
    const fin = t.lastIndexOf("?")
    const mot = t.slice(0, fin).search(/\S\s*$/) // dernier caractère visible avant le « ? »
    const rect = (i) => { const rg = document.createRange(); rg.setStart(noeud, i); rg.setEnd(noeud, i + 1); return rg.getBoundingClientRect() }
    const orphelins = [], largeurs = []
    for (let w = 120; w <= 340; w++) {
      el.style.width = `${w}px`
      el.style.maxWidth = "none"
      largeurs.push(w)
      if (rect(fin).top > rect(mot).top + 2) orphelins.push(w)
    }
    el.style.width = ""
    el.style.maxWidth = ""
    return { orphelins, n: largeurs.length }
  })
  check(r.n === 221 && r.orphelins.length === 0, `A4 : « ? » jamais seul sur sa ligne, ${r.n} largeurs de 120 à 340 px (orphelin à ${r.orphelins.length} largeurs${r.orphelins.length ? " : " + r.orphelins.slice(0, 6).join(", ") + " px" : ""})`)
  check(s.consoleErrors.length === 0, `A4 : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  await s.close()
}

// ---------- A5 : Vos questions sur un appareil neuf ----------
{
  const PHRASE = "Elles s'afficheront ici."
  const s = await telephone()
  const p = s.page
  await prete(p, "/questions")
  await p.waitForTimeout(300)
  const neuf = await p.locator(".cq-tel main").getByText(PHRASE).isVisible().catch(() => false)
  check(neuf, `A5 appareil neuf : « ${PHRASE} » affiché`)
  await capture(p, "a5-questions-vide")
  check(s.consoleErrors.length === 0, `A5 neuf : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  await s.close()

  const s2 = await telephone({ initStorage: { orientai_history_v2: HISTORIQUE } })
  const p2 = s2.page
  await prete(p2, "/questions")
  await p2.waitForTimeout(300)
  const cartes = await p2.locator(".cq-tel .res-carte").count()
  const phrase = await p2.locator(".cq-tel main").getByText(PHRASE).count()
  check(cartes === 1 && phrase === 0, `A5 avec une question : ${cartes} carte, phrase ${phrase ? "affichée" : "absente"}`)
  check(s2.consoleErrors.length === 0, `A5 avec question : 0 erreur console${s2.consoleErrors.length ? " : " + s2.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  await s2.close()
}

done()
