/**
 * Les feuilles du téléphone (menu, fiche formation) passent au-dessus de TOUTE la page (recette iPhone de Matteo du
 * 17/10, ordre 2026-10-17-1220, captures iphone-2a-1 et 2a-2 : la barre « Réserver » de Rendez-vous et les boutons de la
 * carte Prochaine étape d'Échéances passaient au-dessus du menu).
 *
 * Mesure, par page : feuille ouverte et immobile, une grille de points sur la feuille et une autre sur le voile autour ;
 * document.elementFromPoint doit rendre un élément de la feuille (resp. le voile) en chaque point. Un point rendu par la
 * page est un élément de page posé au-dessus. Une page sans point sondé échoue : une preuve sur zéro point ne prouve rien.
 *
 * Témoin rouge : rejouer sur main 586f68b (la prod, BASE=https://orientai-platform.fr), où la cause est présente.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/menu-dessus.verif.mjs
 * NAVIGATEUR=webkit|chromium|firefox (par défaut webkit, le moteur de l'iPhone).
 */
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { ETATS as E1 } from "./etats-lot1.mjs"
import { ETATS as E2 } from "./etats-lot2.mjs"
import { ETATS as E3 } from "./etats-lot3.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const NAVIGATEUR = process.env.NAVIGATEUR || "webkit"
const { check, done } = makeCheck()

// Une page par écran du téléphone ; Rendez-vous en haut et en bas (sa barre fixe « Réserver »), Échéances avec la carte
// Prochaine étape. /accessibilite garde l'ancienne coquille (.cq-u), qui a son propre menu.
const PAGES = [
  ["accueil", E1["Home-2-retour-tel.dc.html"]],
  ["recherche", E1["Home-4-recherche-tel.dc.html"]],
  ["conversation", E1["Conv-3-formations-tel.dc.html"]],
  ["mes possibilités", E2["Pos-1-parcours-tel.dc.html"]],
  ["échéances", E3["Ech-1-annee-tel.dc.html"]],
  ["échéances, bas", E3["Ech-3-bas-tel.dc.html"]],
  ["réglages", E3["Reg-1-page-tel.dc.html"]],
  ["rendez-vous", E3["Rdv-4-equipe-tel.dc.html"]],
  ["rendez-vous, bas", E3["Rdv-4-equipe-tel-bas.dc.html"]],
  ["accessibilité", { route: "/accessibilite" }],
]

/** Dans la page : points de la surface (feuille) et du voile autour, et ce que elementFromPoint rend en chacun. */
function sonder({ feuille, voile }) {
  const f = document.querySelector(feuille)
  const v = document.querySelector(voile)
  if (!f || !v) return { erreur: `introuvable : ${!f ? feuille : voile}` }
  const r = f.getBoundingClientRect()
  // La page sous une feuille est inerte, et elementFromPoint traverse un élément inerte comme s'il n'était pas peint :
  // la sonde était verte sur la version fautive (17/10, WebKit, Rendez-vous : lien du menu rendu avec inert, <p> de la
  // barre « Réserver » sans). Le temps de la sonde, la page redevient touchable partout ; tout est rétabli après.
  const pages = [...document.querySelectorAll("[data-page-tel]")].filter((e) => e.inert)
  const force = Object.assign(document.createElement("style"), { textContent: "[data-page-tel], [data-page-tel] * { pointer-events: auto !important }" })
  document.head.append(force)
  for (const e of pages) e.inert = false
  const nom = (e) => {
    if (!e) return "rien"
    const x = e.closest("[class], [aria-label], [role]") || e
    const c = typeof x.className === "string" && x.className ? "." + x.className.trim().split(/\s+/).join(".") : ""
    const l = x.getAttribute("aria-label") ? `[${x.getAttribute("aria-label")}]` : ""
    const t = (x.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28)
    return `${x.tagName.toLowerCase()}${c}${l}${t ? ` « ${t} »` : ""}`
  }
  const surFeuille = []
  // Marge de 32 px : les coins de la feuille sont arrondis à 30 px.
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 10; j++) {
    const x = r.left + 32 + ((r.width - 64) * i) / 6
    const y = r.top + 32 + ((r.height - 64) * j) / 10
    const e = document.elementFromPoint(x, y)
    surFeuille.push({ x: Math.round(x), y: Math.round(y), ok: Boolean(e && f.contains(e)), quoi: nom(e) })
  }
  const surVoile = []
  for (let i = 0; i <= 6; i++) for (let y = 4; y < innerHeight; y += 24) {
    const x = 4 + ((innerWidth - 8) * i) / 6
    if (x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2) continue
    const e = document.elementFromPoint(x, y)
    surVoile.push({ x: Math.round(x), y, ok: e === v, quoi: nom(e) })
  }
  for (const e of pages) e.inert = true
  force.remove()
  return { surFeuille, surVoile, inertes: pages.length }
}

function rapporter(lieu, m) {
  if (m.erreur) return check(false, `${lieu} : ${m.erreur}`)
  // La page doit être inerte sous la feuille (sinon la levée ci-dessus n'a rien levé, et la sonde mesure autre chose).
  check(m.inertes > 0, `${lieu} : page inerte sous la feuille (${m.inertes})`)
  for (const [zone, pts] of [["feuille", m.surFeuille], ["voile", m.surVoile]]) {
    const ko = pts.filter((p) => !p.ok)
    const quoi = [...new Set(ko.map((p) => p.quoi))].slice(0, 4).join(" ; ")
    check(pts.length > 0 && ko.length === 0, `${lieu} : ${zone} au-dessus de la page en ${pts.length - ko.length} point(s) sur ${pts.length}${ko.length ? ` ; au-dessus d'elle : ${quoi}` : ""}`)
  }
}

const immobile = (p) => p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity), null, { timeout: 10000 })

async function preparer(p, etat) {
  // Mes possibilités rafraîchit ses fiches au moteur, absent en local (500 sur les ids de l'atelier, mesuré le 17/10) :
  // réponse vide, comme ecran-fixe.verif.mjs. Posée avant l'état, dont les routes propres (fiche) passent devant.
  await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
  if (etat.jour) await p.clock.setFixedTime(new Date(etat.jour))
  if (etat.stockage) {
    const stockage = await etat.stockage(p)
    await p.goto(BASE + "/accessibilite")
    await p.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v)) }, stockage)
  }
  await p.goto(BASE + etat.route)
  await p.waitForSelector('html[data-coquille="prete"]')
  if (etat.geste) await etat.geste(p)
  await settle(p)
}

for (const [lieu, etat] of PAGES) {
  const s = await launchPage({ navigateur: NAVIGATEUR, device: { width: 390, height: 844 }, hasTouch: true })
  const p = s.page
  try {
    await preparer(p, etat)
    const bouton = p.locator('.cq-tel button[aria-label="Menu"], .cq-u-tete-tel button[aria-label="Menu"]').filter({ visible: true }).first()
    await bouton.click()
    await p.getByRole("navigation", { name: "Menu" }).waitFor()
    await immobile(p)
    rapporter(`menu, ${lieu}`, await p.evaluate(sonder, { feuille: 'nav[aria-label="Menu"]', voile: 'button[aria-label="Fermer le menu"]' }))
    check(s.consoleErrors.length === 0, `menu, ${lieu} : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  } catch (e) {
    check(false, `menu, ${lieu} : ${e.message.split("\n")[0]}`)
  }
  await s.close()
}

// Fiche formation : l'autre feuille du téléphone, posée dans .cq-tel par un portail (HoteFiche), même voile.
{
  const s = await launchPage({ navigateur: NAVIGATEUR, device: { width: 390, height: 844 }, hasTouch: true })
  const p = s.page
  try {
    await preparer(p, E2["Conv-5-fiche-tel.dc.html"])
    await immobile(p)
    await p.evaluate(() => document.querySelector(".cq-tel > .fiche")?.previousElementSibling?.setAttribute("data-voile-fiche", ""))
    rapporter("fiche", await p.evaluate(sonder, { feuille: ".cq-tel > .fiche", voile: "[data-voile-fiche]" }))
    check(s.consoleErrors.length === 0, `fiche : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  } catch (e) {
    check(false, `fiche : ${e.message.split("\n")[0]}`)
  }
  await s.close()
}
done()
