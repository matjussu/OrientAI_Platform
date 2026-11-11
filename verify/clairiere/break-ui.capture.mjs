/**
 * MAQUETTE break-ui (ordre 2026-11-11-1835) : captures et relevés des pires cas, par le harness du verify-kit v2.
 *
 * Usage (serveur de la maquette lancé avec NEXT_PUBLIC_BREAK_UI=on et CLAIRIERE_COMPTES=on) :
 *   node verify/clairiere/break-ui.capture.mjs http://localhost:4480 <dossier de sortie> [filtre de jeu]
 *
 * Pour chaque cas : un navigateur neuf (stockage vide, l'amorce pose le jeu), la page, l'attente de la coquille
 * hydratée, une capture de la fenêtre, puis une seconde capture après avoir fait défiler chaque zone défilante jusqu'en
 * bas. Relevés dans mesures.json : défilement horizontal de la page, éléments qui sortent de la fenêtre, textes coupés
 * par leur boîte, textes qui se chevauchent, erreurs de la console. Ce sont des signaux à relire sur l'image, pas des
 * verdicts.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { launchPage, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const [base = "http://localhost:4480", sortie = "captures", filtre = ""] = process.argv.slice(2)

const LARGEURS = {
  320: { width: 320, height: 640, tel: true },
  390: { width: 390, height: 844, tel: true },
  1024: { width: 1024, height: 768, tel: false },
  1536: { width: 1536, height: 695, tel: false },
}
const TOUTES = [320, 390, 1024, 1536]

const ECRANS = {
  accueil: { chemin: "/" },
  menu: { chemin: "/", menu: true, telSeul: true },
  echeances: { chemin: "/echeances" },
  reglages: { chemin: "/reglages" },
  compte: { chemin: "/compte" },
}
const TOUS = Object.keys(ECRANS)

/** Le plan : [jeu, lecture, écrans, largeurs]. */
const PLAN = [
  ...["demo", "pire", "vide", "un", "hier", "contenu"].map((j) => [j, "normale", TOUS, TOUTES]),
  ...["demo", "pire"].map((j) => [j, "tres-grand-dys", TOUS, TOUTES]),
  ...["prenom-40", "prenom-capitales", "prenom-arabe", "prenom-emoji", "prenom-vietnamien"].map((j) => [j, "normale", ["accueil", "menu", "reglages", "compte"], [320, 390, 1536]]),
  ...["premium", "pack", "mineur-attente"].map((j) => [j, "normale", ["compte"], TOUTES]),
  ["historique-deux-appareils", "normale", ["accueil"], [1536]],
]

function sonder() {
  const vw = innerWidth
  const vh = innerHeight
  const visible = (el) => {
    const s = getComputedStyle(el)
    if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }
  const nom = (el) => {
    const c = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""
    return `${el.tagName.toLowerCase()}${c}`
  }
  const texte = (el) => (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 70)
  const html = document.documentElement
  const hors = []
  const coupes = []
  const feuilles = []
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("#breakui-bascule, [aria-hidden='true'], svg")) continue
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    const aTexte = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    // Sort de la fenêtre à droite ou à gauche, alors qu'il est dans la hauteur visible.
    if (aTexte && (r.right > vw + 1 || r.left < -1) && r.bottom > 0 && r.top < vh) hors.push({ el: nom(el), texte: texte(el), gauche: Math.round(r.left), droite: Math.round(r.right) })
    const s = getComputedStyle(el)
    if (aTexte && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && /hidden|clip/.test(s.overflowX + s.overflowY + s.overflow)) {
      coupes.push({ el: nom(el), texte: texte(el), ellipse: s.textOverflow === "ellipsis", clamp: s.webkitLineClamp !== "none" && s.webkitLineClamp !== "", title: el.getAttribute("title") || el.closest("[title]")?.getAttribute("title") || null, sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight })
    }
    if (aTexte && r.bottom > 0 && r.top < vh) {
      // Boîte du texte lui-même (Range), pas de l'élément : un bloc large ne chevauche pas parce qu'il est large.
      const range = document.createRange()
      range.selectNodeContents(el)
      const rr = range.getBoundingClientRect()
      if (rr.width > 0 && rr.height > 0) feuilles.push({ el, nom: nom(el), texte: texte(el), r: rr })
    }
  }
  const chevauchent = []
  for (let i = 0; i < feuilles.length; i++)
    for (let j = i + 1; j < feuilles.length; j++) {
      const a = feuilles[i]
      const b = feuilles[j]
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
      const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
      if (x > 2 && y > 2) chevauchent.push({ a: `${a.nom} « ${a.texte} »`, b: `${b.nom} « ${b.texte} »`, x: Math.round(x), y: Math.round(y) })
    }
  return {
    defilementHorizontal: html.scrollWidth > vw + 1 ? html.scrollWidth - vw : 0,
    hors: hors.slice(0, 20),
    coupes: coupes.slice(0, 30),
    chevauchent: chevauchent.slice(0, 30),
    salut: document.querySelector(".salut")?.innerText ?? null,
    jeu: window.__BREAKUI_ACTIF__ ?? null,
    jour: new Date().toISOString().slice(0, 10),
  }
}

async function auBas(page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("*")) {
      const s = getComputedStyle(el)
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2 && el.getBoundingClientRect().height > 0) el.scrollTop = el.scrollHeight
    }
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
}

const mesures = []
let n = 0
const t0 = Date.now()
for (const [jeu, lecture, ecrans, largeurs] of PLAN) {
  if (filtre && !jeu.startsWith(filtre)) continue
  for (const l of largeurs) {
    const v = LARGEURS[l]
    for (const e of ecrans) {
      const ecran = ECRANS[e]
      if (ecran.telSeul && !v.tel) continue
      const dossier = join(sortie, `${jeu}${lecture === "normale" ? "" : "-" + lecture}`, String(l))
      mkdirSync(dossier, { recursive: true })
      const s = await launchPage({ device: { width: v.width, height: v.height }, hasTouch: v.tel })
      const url = `${base}${ecran.chemin}?donnees=${jeu}&lecture=${lecture}&bascule=0`
      const m = { jeu, lecture, largeur: l, ecran: e, url }
      try {
        await s.page.goto(url, { waitUntil: "load", timeout: 90000 })
        await s.page.waitForFunction(() => document.documentElement.dataset.coquille === "prete", null, { timeout: 30000 }).catch(() => (m.sansCoquille = true))
        if (ecran.menu) {
          await s.page.locator(".cq-tel button[aria-label='Menu']").first().click()
        }
        await settle(s.page, { extraMs: 1600 })
        m.haut = await s.page.evaluate(sonder)
        await s.page.screenshot({ path: join(dossier, `${e}.png`) })
        if (!ecran.menu) {
          await auBas(s.page)
          await settle(s.page, { extraMs: 500 })
          m.bas = await s.page.evaluate(sonder)
          await s.page.screenshot({ path: join(dossier, `${e}-bas.png`) })
        }
      } catch (err) {
        m.erreur = String(err).slice(0, 300)
      }
      m.console = s.consoleErrors.slice(0, 8).map((x) => x.slice(0, 200))
      await s.close()
      mesures.push(m)
      n++
      if (n % 10 === 0) console.log(`${n} cas, ${Math.round((Date.now() - t0) / 1000)} s`)
      writeFileSync(join(sortie, `mesures${filtre ? "-" + filtre : ""}.json`), JSON.stringify(mesures, null, 1))
    }
  }
}
console.log(`fini : ${n} cas en ${Math.round((Date.now() - t0) / 1000)} s ; erreurs : ${mesures.filter((m) => m.erreur).length}`)
