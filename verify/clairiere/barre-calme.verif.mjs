/**
 * Barre latérale « Calme » en vert et avatar Paysage (ordre Jarvis 2026-11-10-2320, choix de Matteo 15054) : ce que la
 * barre promet, mesuré sur la page, aux deux tailles de l'ordre (1536x695, 1920x840), sur la page Accessibilité (coquille
 * ancienne, qui montrait la barre d'avant la V3) et dans le menu du téléphone (390x844).
 *   A. structure de main : mêmes liens, mêmes destinations, mêmes libellés, dans le même ordre ;
 *   B. contrastes de texte calculés sur les couleurs rendues (>= 4,5:1), roue active verte ;
 *   C. le libellé du compte ne passe jamais sous la roue, « Ajouter votre prénom » compris ;
 *   D. avatar Paysage dans les quatre cas (prénom, prénom long, visiteur, sans prénom), stable pour un même prénom,
 *      sans soleil sans prénom, et pareil au téléphone ;
 *   E. focus visible sur la roue (contour soleil de 2 px) ;
 *   F. 0 erreur console. Seule exception, comptée et nommée : l'état « sans prénom » s'obtient en faisant échouer
 *      /api/v1/moi, et le navigateur journalise chaque requête échouée ; on exige que ces erreurs soient exactement
 *      celles des requêtes /moi refusées, une pour une.
 * Leviers (règle 9) : VK_TEMOIN=chevauche remet le libellé sur une ligne (le défaut de main), C doit rougir ;
 * VK_TEMOIN=contraste éclaircit le bouton Nouvelle question au vert pâle sous son texte blanc, B doit rougir.
 *   BASE=http://localhost:4460 [VK_TEMOIN=chevauche|contraste] node verify/clairiere/barre-calme.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4460"
const TEMOIN = process.env.VK_TEMOIN || ""
const { check, done } = makeCheck()

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "eleve@exemple.fr", prenom: "léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const VISITEUR = { ...moiDe({}), connecte: false, prenom: null, email: null }
const conv = (id, titre, quand) => ({ id, title: titre, createdAt: quand, updatedAt: quand, messages: [{ id: `${id}u`, role: "user", content: titre, createdAt: quand }, { id: `${id}a`, role: "assistant", content: "Réponse.", createdAt: quand }] })
const HISTORIQUE = JSON.stringify({ version: 2, conversations: [
  conv("c1", "Licence ou BUT en informatique ?", "2026-11-10T08:40:00+01:00"),
  conv("c2", "Comment marchent les vœux Parcoursup ?", "2026-11-08T18:00:00+01:00"),
  conv("c3", "Bourse sur critères sociaux : qui y a droit ?", "2026-10-21T09:00:00+02:00"),
] })
// Structure de main (BarreLaterale.tsx sur origin/main) : liens de la barre, dans l'ordre.
const NAV = [["/mes-possibilites", "Mes possibilités"], ["/echeances", "Échéances"], ["/rendez-vous", "Rendez-vous"]]

const STYLE_TEMOIN = {
  chevauche: ".side .carte-compte b { white-space: nowrap !important }",
  contraste: ".side .btn-nouvelle { background: #CFEBD9 !important }",
}

async function ouvrir({ largeur, hauteur, moi, stockage = {}, chemin = "/" }) {
  const s = await launchPage({ device: { width: largeur, height: hauteur }, reducedMotion: "reduce", initStorage: stockage })
  const p = s.page
  await p.clock.setFixedTime(new Date("2026-11-10T10:00:00+01:00"))
  const refusees = []
  await p.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi" && moi === "panne") {
      refusees.push(u)
      return r.abort()
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(u === "/api/v1/moi" ? moi : { ok: true }) })
  })
  if (STYLE_TEMOIN[TEMOIN]) await p.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: css }))), STYLE_TEMOIN[TEMOIN])
  await p.goto(BASE + chemin, { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.waitForTimeout(1200)
  return { ...s, refusees }
}

/** Mesures sur la barre de l'ordinateur : structure, contrastes, chevauchement, avatar, roue. */
const mesurer = (p) =>
  p.evaluate(() => {
    const lum = (c) => {
      const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const fondDe = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor
        if (!/rgba\(.*, 0\)$/.test(c) && c !== "transparent") return c
      }
      return "rgb(255,255,255)"
    }
    const contraste = (el) => {
      const a = lum(getComputedStyle(el).color), b = lum(fondDe(el))
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }
    const side = document.querySelector(":is(.cq-ordi, .cq-u) .side")
    const textes = [...side.querySelectorAll(".btn-nouvelle, .nav a, .side-lib, .side-vide, .hist-groupe, .hist a, .carte-compte b, .carte-compte small")].filter((e) => e.getClientRects().length)
    const pire = textes.map((e) => [Math.round(contraste(e) * 100) / 100, e.className || e.tagName, e.textContent.trim().slice(0, 24)]).sort((a, b) => a[0] - b[0])[0]
    const b = side.querySelector(".carte-compte b")
    const roue = side.querySelector('.carte-compte a[aria-label="Réglages"]')
    const r = document.createRange()
    r.selectNodeContents(b)
    const avatar = side.querySelector(".carte-compte .avatar")
    return {
      nav: [...side.querySelectorAll(".nav a")].map((a) => [a.getAttribute("href"), a.textContent.replace(/\d+$/, "").trim()]),
      nouvelle: [side.querySelector(".btn-nouvelle").getAttribute("href"), side.querySelector(".btn-nouvelle").textContent.trim()],
      roueHref: roue.getAttribute("href"),
      roueFond: getComputedStyle(roue).backgroundColor,
      roueActive: roue.getAttribute("aria-current") === "page",
      pire,
      libelle: b.textContent,
      chevauche: Math.round(r.getBoundingClientRect().right - roue.getBoundingClientRect().left),
      avatar: avatar ? { svg: Boolean(avatar.querySelector("svg")), soleil: avatar.dataset.soleil, ciel: avatar.dataset.ciel, texte: avatar.textContent, cache: avatar.getAttribute("aria-hidden") } : null,
      groupes: side.querySelectorAll(".hist-groupe").length,
    }
  })

const CAS = [
  ["visiteur", { moi: VISITEUR }, "Se connecter", "aucun"],
  ["prenom-court", { moi: moiDe({}) }, "Léa", "soleil"],
  ["prenom-long", { moi: moiDe({ prenom: "marie-charlotte" }) }, "Marie-Charlotte", "soleil"],
  ["sans-prenom", { moi: "panne" }, "Ajouter votre prénom", "aucun"],
  ["historique", { moi: moiDe({}), stockage: { orientai_history_v2: HISTORIQUE } }, "Léa", "soleil"],
  ["reglages", { moi: moiDe({}), stockage: { orientai_history_v2: HISTORIQUE }, chemin: "/reglages" }, "Léa", "soleil"],
  ["accessibilite", { moi: moiDe({}), chemin: "/accessibilite" }, "Léa", "soleil"],
]
const avatarsLea = []
for (const [largeur, hauteur] of [[1536, 695], [1920, 840]]) {
  for (const [nom, opts, libelle, soleil] of CAS) {
    const n = `${largeur} ${nom}`
    const s = await ouvrir({ largeur, hauteur, ...opts })
    const m = await mesurer(s.page)
    check(JSON.stringify(m.nav) === JSON.stringify(NAV) && m.nouvelle[0] === "/" && m.nouvelle[1] === "Nouvelle question" && m.roueHref === "/reglages", `${n} A : structure de main (${JSON.stringify(m.nav.map((x) => x[1]))})`)
    check(m.pire[0] >= 4.5, `${n} B : contraste de texte le plus bas ${m.pire[0]}:1 (${m.pire[1]} « ${m.pire[2]} »)`)
    check(m.libelle === libelle && m.chevauche <= 0, `${n} C : « ${m.libelle} » contre la roue, ${m.chevauche} px (négatif : de l'air ; positif : sous la roue)`)
    const okAvatar = m.avatar?.svg && m.avatar.cache === "true" && m.avatar.texte === "" && (soleil === "aucun" ? m.avatar.soleil === "aucun" : ["gauche", "droite"].includes(m.avatar.soleil))
    check(okAvatar, `${n} D : avatar Paysage (${JSON.stringify(m.avatar)})`)
    if (libelle === "Léa") avatarsLea.push(`${m.avatar?.ciel}/${m.avatar?.soleil}`)
    if (nom === "reglages") check(m.roueActive && m.roueFond === "rgb(18, 122, 73)", `${n} B : roue active verte (${m.roueFond})`)
    if (nom === "historique") check(m.groupes === 3, `${n} : historique sur 3 groupes (${m.groupes})`)
    if (nom === "prenom-court") {
      // E : modalité clavier d'abord (une touche), puis la roue.
      await s.page.keyboard.press("Shift")
      await s.page.locator('.cq-ordi .carte-compte a[aria-label="Réglages"]').focus()
      const f = await s.page.evaluate(() => { const a = document.activeElement, c = getComputedStyle(a); return { fv: a.matches(":focus-visible"), o: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}` } })
      check(f.fv && f.o === "solid 2px rgb(246, 196, 69)", `${n} E : focus de la roue visible (${f.o})`)
    }
    const erreurs = s.consoleErrors
    const attendues = s.refusees.length
    const ok = attendues === 0 ? erreurs.length === 0 : erreurs.length === attendues && erreurs.every((e) => e === "Failed to load resource: net::ERR_FAILED")
    check(ok, `${n} F : ${erreurs.length} erreur(s) console, ${attendues} refus voulu(s) de /moi${erreurs.length ? " : " + erreurs.slice(0, 2).join(" | ") : ""}`)
    await s.close()
  }
}
check(avatarsLea.length === 8 && new Set(avatarsLea).size === 1, `D : même paysage pour Léa partout (${[...new Set(avatarsLea)].join(", ")})`)

// Téléphone : le menu porte le même avatar.
for (const [nom, moi, soleil] of [["tel prénom", moiDe({}), "soleil"], ["tel visiteur", VISITEUR, "aucun"]]) {
  const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" })
  const p = s.page
  await p.route("**/api/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(new URL(r.request().url()).pathname === "/api/v1/moi" ? moi : { ok: true }) }))
  await p.goto(BASE + "/", { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.waitForTimeout(800)
  await p.locator(".cq-tel").getByRole("button", { name: /menu/i }).first().click()
  await p.locator(".mt-feuille").waitFor()
  await p.waitForTimeout(500)
  const a = await p.evaluate(() => { const el = document.querySelector(".mt-feuille .mt-avatar"); return el && { svg: Boolean(el.querySelector("svg")), soleil: el.dataset.soleil, ciel: el.dataset.ciel, w: Math.round(el.getBoundingClientRect().width) } })
  check(a?.svg && (soleil === "aucun" ? a.soleil === "aucun" : ["gauche", "droite"].includes(a.soleil)) && a.w === 42, `${nom} D : avatar Paysage au menu (${JSON.stringify(a)})`)
  if (nom === "tel prénom") check(`${a?.ciel}/${a?.soleil}` === avatarsLea[0], `${nom} D : même paysage pour Léa qu'à l'ordinateur (${a?.ciel}/${a?.soleil} contre ${avatarsLea[0]})`)
  check(s.consoleErrors.length === 0, `${nom} F : 0 erreur console (${s.consoleErrors.slice(0, 2).join(" | ")})`)
  await s.close()
}
done()
