/**
 * Panneaux (Réglages et Mon compte, ordre Jarvis 2026-11-11-1245, choix de Matteo 15077) : ce que le style promet, mesuré
 * sur la page rendue, dans les états de panneaux.etats.mjs, à 1536x695, 1920x840 et 390x844.
 *   A. chaque groupe porte la surface de son rôle (sert, lecture, argent, rare) et la ligne « Supprimer mon compte » sa
 *      bande rouge pâle et son titre rouge ; le compte des groupes mesurés est donné, et zéro groupe rougit ;
 *   B. contraste de chaque texte des groupes, calculé sur les couleurs rendues et le premier fond plein : >= 4,5:1 ;
 *   C. focus visible : chaque élément atteint au clavier (Tab) dans la page porte un contour (>= 2 px, ou l'anneau natif) ;
 *   D. au téléphone, chaque cible (lien, bouton, interrupteur, champ, liste) fait au moins 44 x 44 px, mesurée par ce que
 *      le doigt touche (elementFromPoint), pas par la boîte dessinée ;
 *   E. Réglages à l'ordinateur : trois tuiles côte à côte d'au moins 120 px, Lecture qui remplit sa colonne ; aucune page
 *      ne déborde sur le côté ;
 *   F. 0 erreur console.
 * Leviers (règle 9), chacun doit rougir sa mesure :
 *   VK_TEMOIN=role      Paiement et Lecture repeints en blanc : A ;
 *   VK_TEMOIN=contraste le gris doux du rare assombri : B ;
 *   VK_TEMOIN=focus     contours de focus retirés : C ;
 *   VK_TEMOIN=cible     boutons de la taille du texte ramenés à 36 px au téléphone : D ;
 *   VK_TEMOIN=tuiles    la taille du texte et Lecture remises au dessin de main à l'ordinateur : E.
 *   BASE=http://localhost:4470 [VK_TEMOIN=...] [ETATS=<regex>] [TAILLES=1536x695,...] node verify/clairiere/panneaux.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { descendre, doubler, ETATS, TAILLES } from "./panneaux.etats.mjs"

const BASE = process.env.BASE || "http://localhost:4470"
const TEMOIN = process.env.VK_TEMOIN || ""
const seulement = process.env.ETATS ? new RegExp(process.env.ETATS) : null
const tailles = process.env.TAILLES ? process.env.TAILLES.split(",").map((t) => t.split("x").map(Number)) : TAILLES
const { check, done } = makeCheck()

const STYLE_TEMOIN = {
  role: '.regl-bloc:is([aria-labelledby="g-paie"], [aria-labelledby^="g-lecture"]) .regl-carte { background: #FFFEFA !important }',
  contraste: 'html :is(.cq-ordi, .cq-tel)[data-version="3"] { --v3-role-rare: #8E9A91 }',
  focus: "*:focus, *:focus-visible { outline: none !important }",
  cible: ".cq-tel .segment-r button { min-height: 36px !important; height: 36px !important }",
  // Le dessin de main : sélecteur en ligne à sa hauteur, Lecture à la hauteur de son contenu. Un premier levier (en ligne
  // seulement) est resté vert le 11/11 : les boutons, encore étirés, gardaient plus de 120 px ; il ne cassait pas la mesure.
  tuiles: ".cq-ordi .segment-r { display: inline-flex !important; flex: none !important; min-height: 0 !important } .cq-ordi .regl-col:first-child > .regl-bloc { flex: none !important }",
}
if (TEMOIN && !STYLE_TEMOIN[TEMOIN]) throw new Error(`levier inconnu : ${TEMOIN}`)

// Rôle de chaque groupe (identifiant de son titre) et la surface attendue, en couleurs rendues (base-v3.css, --v3-role-*).
const SURFACE = { sert: "rgb(255, 254, 250)", lecture: "rgb(238, 246, 240)", argent: "rgb(252, 245, 223)", rare: "rgb(237, 241, 238)" }
const ROLE = { "g-vous": "sert", "g-vous-tel": "sert", "g-compte": "sert", "g-lecture": "lecture", "g-lecture-tel": "lecture", "g-paie": "argent", "g-code": "argent", "g-propos": "rare", "g-propos-tel": "rare", "g-notif": "rare", "g-don": "rare" }
const GRAVE = { fond: "rgb(251, 237, 233)", texte: "rgb(169, 36, 9)" }

async function ouvrir(largeur, hauteur, [, chemin, moi, geste, etatPaiement]) {
  const s = await launchPage({ device: { width: largeur, height: hauteur }, reducedMotion: "reduce", hasTouch: largeur < 768 })
  const p = s.page
  await p.clock.setFixedTime(new Date("2026-11-11T10:00:00+01:00"))
  await doubler(p, moi, etatPaiement)
  if (TEMOIN) await p.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: css }))), STYLE_TEMOIN[TEMOIN])
  await p.goto(BASE + chemin, { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.waitForTimeout(1200)
  if (geste === "bas") {
    await descendre(p)
    await p.waitForTimeout(400)
  }
  return s
}

/** A, B, E : surfaces, contrastes et disposition, dans l'arbre visible (ordinateur ou téléphone). */
const mesurer = (p, attendu) =>
  p.evaluate(({ ROLE, SURFACE, GRAVE }) => {
    const lum = (c) => {
      const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const plein = (c) => c && c !== "transparent" && !/rgba\([^)]*,\s*0(\.0+)?\)$/.test(c) && !/rgba\([^)]*,\s*0?\.\d+\)$/.test(c)
    const fondDe = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor
        if (plein(c)) return c
      }
      return "rgb(255, 255, 255)"
    }
    const ratio = (el) => {
      const a = lum(getComputedStyle(el).color), b = lum(fondDe(el))
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }
    const visible = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"
    const arbre = [...document.querySelectorAll(".cq-ordi, .cq-tel")].find(visible)
    const groupes = [...arbre.querySelectorAll(".regl-bloc[aria-labelledby]")].filter(visible)
    const surfaces = []
    for (const g of groupes) {
      const id = g.getAttribute("aria-labelledby")
      const carte = g.querySelector(":scope > .regl-carte")
      if (!carte) continue
      surfaces.push({ id, role: ROLE[id] ?? "inconnu", attendu: SURFACE[ROLE[id]] ?? "?", rendu: getComputedStyle(carte).backgroundColor })
    }
    const grave = [...arbre.querySelectorAll(".regl-ligne")].filter((l) => l.querySelector(":scope > .co-danger")).map((l) => ({ fond: getComputedStyle(l).backgroundColor, texte: getComputedStyle(l.querySelector("b")).color }))
    // Textes : tout élément visible des groupes qui porte lui-même du texte.
    const textes = []
    for (const g of groupes)
      for (const e of [g, ...g.querySelectorAll("*")]) {
        if (!visible(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
        textes.push([Math.round(ratio(e) * 100) / 100, `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : ""}`, e.textContent.trim().slice(0, 28)])
      }
    textes.sort((a, b) => a[0] - b[0])
    // Disposition de Réglages à l'ordinateur.
    let tuiles = null
    const seg = arbre.matches(".cq-ordi") ? arbre.querySelector(".segment-r") : null
    if (seg && visible(seg)) {
      const b = [...seg.querySelectorAll("button")].map((x) => x.getBoundingClientRect())
      const cols = [...arbre.querySelectorAll(".regl-col")].map((c) => c.getBoundingClientRect())
      const lecture = arbre.querySelector('.regl-bloc[aria-labelledby="g-lecture"]').getBoundingClientRect()
      tuiles = {
        n: b.length,
        uneLigne: b.every((r) => Math.abs(r.top - b[0].top) < 1),
        hauteurMin: Math.round(Math.min(...b.map((r) => r.height))),
        lectureBas: Math.round(lecture.bottom),
        colonnesBas: cols.map((c) => Math.round(c.bottom)),
      }
    }
    const debords = [document.documentElement, ...arbre.querySelectorAll(".regl-defile, .co-page, .co-grille")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className || e.tagName)
    return { arbre: arbre.className, surfaces, grave, pires: textes.slice(0, 3), nTextes: textes.length, sous: textes.filter((t) => t[0] < 4.5), tuiles, debords }
  }, attendu)

/** C : chaque arrêt du clavier dans la page (hors barre latérale et menu) porte un contour. */
async function focusClavier(p) {
  await p.evaluate(() => { document.activeElement?.blur(); window.focus() })
  const vus = []
  for (let i = 0; i < 90; i++) {
    await p.keyboard.press("Tab")
    const f = await p.evaluate(() => {
      const e = document.activeElement
      if (!e || e === document.body) return null
      const dansPage = e.closest(".regl-bloc, .co-gauche, .co-droite, .poss, .co-page") && !e.closest(".side, .cq-barre, .mt-feuille")
      const cs = getComputedStyle(e)
      return { cle: e.outerHTML.slice(0, 80), dansPage: !!dansPage, style: cs.outlineStyle, largeur: parseFloat(cs.outlineWidth), nom: (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 28) }
    })
    if (!f) continue
    if (vus.some((v) => v.cle === f.cle)) break
    vus.push(f)
  }
  const dansPage = vus.filter((v) => v.dansPage)
  return { n: dansPage.length, sans: dansPage.filter((v) => !(v.style === "auto" || (v.style !== "none" && v.largeur >= 2))) }
}

/** D : cibles du téléphone, mesurées par ce que le doigt touche. */
const cibles = (p) =>
  p.evaluate(async () => {
    // Le parcours au clavier (C) finit sur le lien d'évitement, qui s'affiche au focus et couvre le haut du bouton Menu
    // (mesuré le 11/11 : Menu 44 x 22, portée vers le haut 0) : on mesure la page sans focus, comme le doigt la trouve.
    document.activeElement?.blur()
    const arbre = document.querySelector(".cq-tel")
    const els = [...arbre.querySelectorAll('a[href], button, input, select, [role="switch"]')].filter((e) => e.getClientRects().length && !e.closest(".mt-feuille, [inert]") && getComputedStyle(e).visibility !== "hidden")
    const petites = []
    for (const e of els) {
      // Défiler seulement si l'élément n'est pas entier dans la fenêtre : elementFromPoint ne voit rien au-dehors, et un
      // scrollIntoView sur l'en-tête le sortait à moitié (Menu mesuré 44 x 22 le 11/11, 44 x 44 au toucher réel).
      let r = e.getBoundingClientRect()
      if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) {
        e.scrollIntoView({ block: "center", inline: "center" })
        await new Promise((ok) => requestAnimationFrame(() => ok()))
        r = e.getBoundingClientRect()
      }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2
      const dedans = (x, y) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight
      const touche = (x, y) => { if (!dedans(x, y)) return false; const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)) }
      const etendue = (dx, dy) => { let n = 0; for (let k = 1; k <= 40 && touche(cx + dx * k, cy + dy * k); k++) n = k; return n }
      if (!touche(cx, cy)) continue // recouvert (fenêtre ouverte, élément masqué) : ce n'est pas une cible
      const [g, d, h, b] = [etendue(-1, 0), etendue(1, 0), etendue(0, -1), etendue(0, 1)]
      const haut = h + b + 1, large = g + d + 1
      // Les portées par direction (gauche, droite, haut, bas) disent pourquoi une cible est courte.
      if (haut < 44 || large < 44) petites.push(`${(e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 24)} ${large}x${haut} (${g}/${d}/${h}/${b}, haut ${Math.round(r.top)})`)
    }
    return { n: els.length, petites }
  })

let mesures = 0
for (const [largeur, hauteur] of tailles) {
  const tel = largeur < 768
  for (const etat of ETATS) {
    if (seulement && !seulement.test(etat[0])) continue
    const nom = `${largeur}x${hauteur} ${etat[0]}`
    const s = await ouvrir(largeur, hauteur, etat)
    try {
      const m = await mesurer(s.page, { ROLE, SURFACE, GRAVE })
      mesures++
      const fausses = m.surfaces.filter((x) => x.rendu !== x.attendu)
      check(m.surfaces.length > 0 && !fausses.length, `A ${nom} : ${m.surfaces.length} groupes à leur surface (${m.surfaces.map((x) => `${x.id}=${x.role}`).join(" ")})${fausses.length ? " ; FAUX : " + fausses.map((x) => `${x.id} ${x.rendu} au lieu de ${x.attendu}`).join(", ") : ""}`)
      if (etat[1] === "/compte") check(m.grave.length === 1 && m.grave[0].fond === GRAVE.fond && m.grave[0].texte === GRAVE.texte, `A ${nom} : Supprimer mon compte sur sa bande (${JSON.stringify(m.grave)})`)
      check(m.nTextes > 0 && !m.sous.length, `B ${nom} : ${m.nTextes} textes >= 4,5:1, les trois plus bas ${JSON.stringify(m.pires)}${m.sous.length ? " ; SOUS LE SEUIL : " + JSON.stringify(m.sous) : ""}`)
      if (m.tuiles) check(m.tuiles.n === 3 && m.tuiles.uneLigne && m.tuiles.hauteurMin >= 120 && Math.abs(m.tuiles.lectureBas - Math.max(...m.tuiles.colonnesBas)) <= 2, `E ${nom} : tuiles ${JSON.stringify(m.tuiles)}`)
      check(!m.debords.length, `E ${nom} : rien ne déborde sur le côté${m.debords.length ? " ; DÉBORDE : " + m.debords.join(", ") : ""}`)
      if (!etat[3]) {
        const f = await focusClavier(s.page)
        check(f.n > 0 && !f.sans.length, `C ${nom} : ${f.n} arrêts du clavier dans la page, tous avec un contour${f.sans.length ? " ; SANS : " + f.sans.map((x) => `${x.nom} (${x.style} ${x.largeur})`).join(", ") : ""}`)
        if (tel) {
          const c = await cibles(s.page)
          check(c.n > 0 && !c.petites.length, `D ${nom} : ${c.n} cibles d'au moins 44 x 44${c.petites.length ? " ; TROP PETITES : " + c.petites.join(", ") : ""}`)
        }
      }
      check(!s.consoleErrors.length, `F ${nom} : 0 erreur console${s.consoleErrors.length ? " ; " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
    } finally {
      await s.close()
    }
  }
}
check(mesures > 0, `au moins un état mesuré (${mesures})`)
done()
