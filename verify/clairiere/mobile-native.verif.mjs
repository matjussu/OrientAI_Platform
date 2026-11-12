/**
 * Mobile-native, défauts 1 et 2 (ordre 2026-11-11-1856, audit du 11/11 : _orientai-ref/retouches-ecrans-2026-11-10/
 * mobile-native/) : mesures au rendu dans Chromium, téléphone tactile (390 x 844, isMobile, hasTouch : hover none,
 * pointer coarse), sur chaque page du site, les états qui font apparaître des champs (Mon compte, rétractation,
 * Signaler, parent), et chaque écran dessiné du parcours.
 *   BASE=http://localhost:4490 node verify/clairiere/mobile-native.verif.mjs
 * Variables : FORMAT=ordi (1280 x 800, souris : relevé seul, pour comparer avant et après), SORTIE=<fichier.json>
 * (relevé complet), SEULEMENT=<regex> (états restreints, jamais pour un verdict), CAPTURES=<dossier> (une image par
 * état hors scènes, prise avant tout relevé).
 *
 * Contrôles au téléphone (rouge si l'un échoue) :
 *   1. champs : la police CALCULÉE de chaque champ de saisie rendu (input hors cases et boutons, textarea, select ; un
 *      champ à opacité nulle compte, Safari zoome aussi dessus) est de 16 px au moins ;
 *   2. voile : sur les pages de la coquille (.cq-tel), chaque élément touchable a un voile transparent, hors de la
 *      feuille de rétractation (lot légal, exclue exprès) ;
 *   3. appui : sur les pages de la coquille, chaque élément touchable (hors select et EXCEPTIONS) change d'aspect quand :active est forcé sur lui et
 *      ses ancêtres (DevTools, CSS.forcePseudoState), transitions coupées (style injecté, CSP contournée par bypassCSP) : un toucher qui ne montre plus rien serait
 *      muet sans le voile. Comparés : fond, couleur, transformation, ombre, opacité, filtre, bordure, contour,
 *      soulignement, remplissage et trait des dessins, sur l'élément, ses descendants et quatre ancêtres.
 * Les scènes du parcours sont relevées (voile et appui) sans verdict : hors du correctif (lot légal).
 * Une preuve sur zéro élément échoue (aucun champ, aucun touchable, aucun état).
 *
 * Leviers de falsification (règle 9), chacun doit rougir :
 *   SABOTAGE=police : le premier champ de chaque état passe à 15 px (style en ligne !important) ;
 *   SABOTAGE=voile  : voile rouge sur la coquille (style en ligne de .cq-tel) ;
 *   SABOTAGE=appui  : toutes les règles CSS qui contiennent :active sont retirées des feuilles (CSSOM).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"

import { chromium } from "@playwright/test"

const BASE = process.env.BASE || "http://localhost:4490"
const ORDI = process.env.FORMAT === "ordi"
const VUE = ORDI ? { width: 1280, height: 800 } : { width: 390, height: 844 }
const sabotage = process.env.SABOTAGE
const seulement = process.env.SEULEMENT ? new RegExp(process.env.SEULEMENT) : null
const lire = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"))
const ECRANS = Object.keys(lire("../../src/components/parcours/gen/etats-ecrans.gen.json")).filter((e) => (ORDI ? !e.endsWith("-tel") : e.endsWith("-tel")))

const moiDe = (o = {}) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "Camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const t = "2026-11-07T09:00:00.000Z"
const CONV = JSON.stringify({ version: 2, conversations: [{ id: "c1", title: "Licence ou BUT en informatique ?", createdAt: t, updatedAt: t, messages: [{ id: "m1", role: "user", content: "Licence ou BUT en informatique ?", createdAt: t }, { id: "m2", role: "assistant", content: "Les deux mènent à l'informatique.", createdAt: t }] }] })
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const CONTRAT = { reference: "CL-TEST-1", offre: "mois", libelle: "Clairière Premium", achete_le: "2026-11-05", jusqu_au: "2026-11-19", demarrage_immediat: true, fin_mois_paye: "2026-12-05" }
const RETRACTATION = { possible: true, contrat: CONTRAT, prenom: "Camille", email: "camille.martin@exemple.fr" }
const LIEN = { etat: "utilise", offre: "mois", prenom: "Camille", classe: "terminale", email: "parent@exemple.fr" }

const clic = (sel) => async (p) => { await p.locator(sel).first().click({ timeout: 8000 }); await p.waitForTimeout(500) }
const bouton = (nom) => async (p) => { await p.getByRole("button", { name: nom }).first().click({ timeout: 8000 }); await p.waitForTimeout(500) }
const suite = (...g) => async (p) => { for (const x of g) await x(p) }
const saisir = (sel, texte) => async (p) => { await p.locator(sel).first().fill(texte, { timeout: 8000 }); await p.waitForTimeout(200) }
const COQUILLE = 'html[data-coquille="prete"]'
const cote = ORDI ? ".cq-ordi" : ".cq-tel"

// [nom, chemin, attente, moi, geste, retractation]
const ETATS = [
  ["accueil", "/", COQUILLE],
  ["accueil-menu", "/", COQUILLE, null, ORDI ? null : clic('.cq-tel button[aria-label="Menu"]')],
  ["echeances", "/echeances", COQUILLE],
  ["mes-possibilites", "/mes-possibilites", COQUILLE],
  ["reglages", "/reglages", COQUILLE],
  ["rendez-vous", "/rendez-vous", COQUILLE],
  ["questions", "/questions", COQUILLE],
  ["conversation", "/conversation/c1", COQUILLE],
  ["compte", "/compte", COQUILLE],
  ["compte-adresse", "/compte", COQUILLE, null, bouton("Changer")],
  ["compte-adresse-code", "/compte", COQUILLE, null, suite(bouton("Changer"), saisir(`${cote} input[aria-label="Nouvelle adresse e-mail"]`, "nouvelle@exemple.fr"), bouton(/^(Valider|Envoyer|Recevoir)/))],
  ["compte-code-acces", "/compte", COQUILLE, null, bouton("Saisir")],
  ["compte-retractation", "/compte", COQUILLE, moiDe({ offre: "mois" }), suite(bouton("Annuler mon abonnement"), bouton("Arrêter tout de suite et être remboursé")), RETRACTATION],
  ["parent-retractation", "/parent/jeton-test?action=annuler", "main[data-compte]", null, bouton("Arrêter tout de suite et être remboursé"), RETRACTATION],
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => [`atelier-compte-${n}`, `/essai-scene/compte?ecran=Compte-${n}-${ORDI ? "ordi" : "tel"}`, "[data-compte]"]),
  ...ECRANS.map((e) => [`scene ${e}`, `/essai-scene?ecran=${e}&nu=1`, ".scene"]),
]

/**
 * Sans retour d'appui, et c'est juste : [sélecteur, raison]. Un select ouvre le sélecteur du système, c'est son retour
 * (exclu à part). Lus au rendu le 11/11 sur main, mobile-native.verif.mjs.
 */
const EXCEPTIONS = [
  ['.segment-r button[aria-pressed="true"]', "option déjà choisie : la toucher ne fait rien"],
  [".mini-carte .garder", "dessin de l'état vide de Mes possibilités, pas un contrôle (curseur main hérité de .garder)"],
  [".mt-voile", "voile du menu : le toucher ferme le menu, c'est son retour"],
  ['.heros a[href="/"]', "logo de l'accueil : renvoie à la page où l'on est"],
]

/** Dans la page : relevé des champs, des touchables et de leur voile ; marque chaque touchable et ses ancêtres. */
const RELEVER = ([sabotage, ordi, EXCEPTIONS]) => {
  if (sabotage === "voile") document.querySelector(".cq-tel")?.style.setProperty("-webkit-tap-highlight-color", "rgba(255,0,0,.5)")
  if (sabotage === "appui") {
    for (const f of document.styleSheets) {
      const vider = (liste) => { for (let i = liste.cssRules.length - 1; i >= 0; i--) { const r = liste.cssRules[i]; if (r.cssRules && !(r instanceof CSSStyleRule)) vider(r); else if (r.selectorText?.includes(":active")) liste.deleteRule(i); else if (r.cssRules?.length) vider(r) } }
      try { vider(f) } catch {}
    }
  }
  const visible = (el) => el.checkVisibility({ checkVisibilityCSS: true }) && !el.closest("[inert]")
  const texte = (el) => (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || el.id || "").replace(/\s+/g, " ").trim().slice(0, 40)
  const champs = [...document.querySelectorAll("input, textarea, select")]
    .filter((el) => !(el instanceof HTMLInputElement) || !/^(checkbox|radio|hidden|range|file|color|submit|button|reset|image)$/.test(el.type))
    .filter((el) => el.checkVisibility({ checkVisibilityCSS: true }))
  if (sabotage === "police" && champs[0]) champs[0].style.setProperty("font-size", "15px", "important")
  const lesChamps = champs.map((el) => ({ quoi: `${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).trim().split(/\s+/).join(".") : ""}`, nom: texte(el), police: parseFloat(getComputedStyle(el).fontSize), coquille: Boolean(el.closest(".cq-tel, .cq-ordi")) }))
  // Touchables : contrôles natifs, rôles de contrôle, et tout élément au curseur main (un div à onClick) qui n'est pas
  // déjà dans un touchable.
  const natifs = 'a[href], button, summary, select, label, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], input[type="checkbox"], input[type="radio"]'
  const cands = [...document.querySelectorAll(natifs)]
  // Curseur main hérité : seul l'élément le plus haut qui le pose compte (son dessin et son chemin ne sont pas des touchables).
  for (const el of document.querySelectorAll("body *")) if (getComputedStyle(el).cursor === "pointer" && getComputedStyle(el.parentElement).cursor !== "pointer" && !el.closest(natifs) && !cands.includes(el)) cands.push(el)
  const touchables = cands.filter((el) => visible(el) && el.getBoundingClientRect().width >= 8 && el.getBoundingClientRect().height >= 8 && !el.disabled && el.getAttribute("aria-disabled") !== "true")
    .filter((el) => !touchables_parent(el, cands))
  function touchables_parent(el, liste) { for (let p = el.parentElement; p; p = p.parentElement) if (liste.includes(p) && visible(p) && p.matches(natifs)) return true; return false }
  for (const el of document.querySelectorAll("[data-mn]")) el.removeAttribute("data-mn")
  const marques = new Set()
  for (const el of touchables) { marques.add(el); let p = el.parentElement; for (let k = 0; p && k < 4; k++, p = p.parentElement) marques.add(p) }
  let i = 0
  for (const el of document.querySelectorAll("*")) if (marques.has(el)) el.setAttribute("data-mn", String(i++))
  const ecran = (el) => el.closest("[data-ecran]")?.getAttribute("data-ecran") ?? (el.closest("[data-parcours]") ? "parcours" : el.closest("[data-compte]") ? "compte" : "-")
  const famille = (el) => {
    const cl = [...el.classList].filter((c) => !/^(entre|on|plein|signale)$/.test(c)).slice(0, 2).join(".")
    let ancre = ""
    for (let p = el.parentElement, k = 0; p && k < 3 && !ancre; p = p.parentElement, k++) if (p.classList.length) ancre = [...p.classList][0]
    return `${ecran(el)} | ${el.tagName.toLowerCase()}${cl ? "." + cl : ""}${!cl && ancre ? " dans ." + ancre : ""}`
  }
  const lesTouchables = touchables.map((el) => ({
    mn: Number(el.getAttribute("data-mn")),
    famille: famille(el),
    nom: texte(el),
    voile: getComputedStyle(el).webkitTapHighlightColor,
    coquille: Boolean(el.closest(ordi ? ".cq-ordi" : ".cq-tel")),
    legal: Boolean(el.closest(".co-feuille")),
    natif: el.matches("select"),
    exception: EXCEPTIONS.find(([sel]) => el.matches(sel))?.[1] ?? null,
  }))
  return { champs: lesChamps, touchables: lesTouchables, marques: i }
}

/** Signature de rendu d'un touchable (élément, descendants, quatre ancêtres). */
const SIGNATURE = (mn) => {
  const el = document.querySelector(`[data-mn="${mn}"]`)
  const props = ["background-color", "background-image", "color", "transform", "scale", "translate", "rotate", "box-shadow", "opacity", "filter", "border-top-color", "border-bottom-color", "outline-style", "outline-color", "text-decoration-line", "text-decoration-color", "text-underline-offset", "fill", "stroke"]
  const noeuds = [el, ...[...el.querySelectorAll("*")].slice(0, 60)]
  for (let p = el.parentElement, k = 0; p && k < 4; p = p.parentElement, k++) noeuds.push(p)
  return noeuds.map((n) => { const cs = getComputedStyle(n); return props.map((x) => cs.getPropertyValue(x)).join("|") }).join("\n")
}

const releve = []
const rouges = []
let etatsMesures = 0
const nav = await chromium.launch()
for (const [nom, chemin, attente, moi, geste, retractation] of ETATS) {
  if (seulement && !seulement.test(nom)) continue
  const ctx = await nav.newContext({ viewport: VUE, reducedMotion: "reduce", hasTouch: !ORDI, isMobile: !ORDI, deviceScaleFactor: 1, bypassCSP: true })
  const p = await ctx.newPage()
  await p.clock.setFixedTime(new Date("2026-11-11T10:00:00+01:00"))
  const erreurs = []
  p.on("pageerror", (e) => erreurs.push(String(e)))
  p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, c) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(c) })
  await p.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, moi ?? moiDe())
    if (u === "/api/v1/retractation" || u.endsWith("/retractation")) return json(r, retractation ?? { possible: false })
    if (u === "/api/v1/parent/jeton-test") return json(r, LIEN)
    if (u === "/api/v1/paiement/etat") return json(r, { etat: "" })
    if (u === "/api/v1/offres") return json(r, { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } })
    return json(r, { ok: true })
  })
  await p.addInitScript(([c, pr]) => { try { localStorage.setItem("orientai_history_v2", c); localStorage.setItem("orientai_profile_v1", pr) } catch {} }, [CONV, PROFIL])
  // Transitions et animations coupées : une valeur :active se lit tout de suite, pas au début de sa transition.
  await p.addInitScript(() => {
    const s = () => { const st = document.createElement("style"); st.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}"; document.head.append(st) }
    if (document.head) s(); else document.addEventListener("DOMContentLoaded", s)
  })
  const res = { etat: nom, chemin, erreurs, champs: [], touchables: [] }
  try {
    await p.goto(BASE + chemin, { waitUntil: "domcontentloaded", timeout: 180000 })
    await p.waitForSelector(attente, { state: "attached", timeout: 120000 })
    await p.waitForTimeout(700)
    if (geste) await geste(p)
    if (process.env.CAPTURES && !nom.startsWith("scene ")) {
      mkdirSync(process.env.CAPTURES, { recursive: true })
      await p.screenshot({ path: `${process.env.CAPTURES}/${nom}.png` })
    }
    const r = await p.evaluate(RELEVER, [sabotage, ORDI, EXCEPTIONS])
    res.champs = r.champs
    if (!ORDI) {
      const cdp = await ctx.newCDPSession(p)
      await cdp.send("DOM.enable")
      await cdp.send("CSS.enable")
      const { root } = await cdp.send("DOM.getDocument", { depth: -1 })
      const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "[data-mn]" })
      if (nodeIds.length !== r.marques) throw new Error(`marques : ${nodeIds.length} noeuds pour ${r.marques}`)
      const chaine = await p.evaluate((n) => [...Array(n).keys()].map((i) => { const el = document.querySelector(`[data-mn="${i}"]`); const out = []; for (let q = el, k = 0; q && k < 5; q = q.parentElement, k++) if (q.hasAttribute("data-mn")) out.push(Number(q.getAttribute("data-mn"))); return out }), r.marques)
      for (const tch of r.touchables) {
        const avant = await p.evaluate(SIGNATURE, tch.mn)
        for (const i of chaine[tch.mn]) await cdp.send("CSS.forcePseudoState", { nodeId: nodeIds[i], forcedPseudoClasses: ["active"] })
        const pendant = await p.evaluate(SIGNATURE, tch.mn)
        for (const i of chaine[tch.mn]) await cdp.send("CSS.forcePseudoState", { nodeId: nodeIds[i], forcedPseudoClasses: [] })
        res.touchables.push({ ...tch, appui: avant !== pendant })
      }
      await cdp.detach()
    } else res.touchables = r.touchables.map((x) => ({ ...x, appui: null }))
  } catch (e) {
    res.erreurs.push("relevé : " + e.message.split("\n")[0])
  }
  await ctx.close()
  etatsMesures++
  releve.push(res)
  if (ORDI) continue
  const scene = nom.startsWith("scene ")
  for (const c of res.champs) if (!(c.police >= 16)) rouges.push(`${nom} : champ ${c.quoi} « ${c.nom} » à ${c.police} px`)
  if (!scene) {
    for (const x of res.touchables.filter((x) => x.coquille && !x.legal)) {
      if (x.voile !== "rgba(0, 0, 0, 0)") rouges.push(`${nom} : voile ${x.voile} sur ${x.famille} « ${x.nom} »`)
      if (!x.appui && !x.natif && !x.exception) rouges.push(`${nom} : aucun retour d'appui sur ${x.famille} « ${x.nom} »`)
    }
  }
  if (res.erreurs.length) rouges.push(`${nom} : ${res.erreurs.slice(0, 3).join(" | ")}`)
  console.log(`${nom} | champs ${res.champs.length} (min ${res.champs.length ? Math.min(...res.champs.map((c) => c.police)) : "-"}) | touchables ${res.touchables.length} | sans appui ${res.touchables.filter((x) => x.coquille && !x.appui).length} | erreurs ${res.erreurs.length}`)
}
await nav.close()

if (process.env.SORTIE) writeFileSync(process.env.SORTIE, JSON.stringify({ base: BASE, format: ORDI ? "ordi" : "tel", vue: VUE, sabotage: sabotage ?? null, releve }, null, 1))
const nChamps = releve.reduce((n, r) => n + r.champs.length, 0)
const nTouch = releve.reduce((n, r) => n + r.touchables.length, 0)
if (!etatsMesures || !nChamps || !nTouch) rouges.push(`preuve sur zéro élément : ${etatsMesures} états, ${nChamps} champs, ${nTouch} touchables`)
for (const r of rouges) console.log(`FAIL ${r}`)
console.log(`${etatsMesures} états, ${nChamps} champs, ${nTouch} touchables ; ${rouges.length} rouges${ORDI ? " (format ordi : relevé seul)" : ""}`)
process.exit(rouges.length ? 1 : 0)
