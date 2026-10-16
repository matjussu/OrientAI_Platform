/**
 * Fiche formation au téléphone (atelier 2.4 Conv-5-fiche-tel, GO Jarvis 16/10 10h44) : feuille du bas modale, voile de
 * l'atelier. La page ne recule plus derrière elle (retour de Matteo du 16/10, ordre 2026-10-16-2115, comme sous le menu).
 *
 * Mesuré : rôle dialog modal, page inerte et cachée aux lecteurs d'écran, page en place (transform none),
 * focus au bouton Fermer à l'ouverture, Échap, voile et bouton Fermer qui ferment, focus rendu au déclencheur (nom de la
 * carte, ligne de Mes possibilités), page de nouveau active, axe sans violation. Aucune transition de page à l'ouverture
 * ni à la fermeture (document.startViewTransition compté), avec son témoin positif dans le même passage : une
 * navigation par le menu, elle, en lance une.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/fiche-tel.verif.mjs
 */
import { createRequire } from "node:module"

import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { ETATS } from "./etats-lot2.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const { check, done } = makeCheck()
// axe comme possibilites.verif.mjs : axe-core de vitest-axe, mêmes règles.
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const axe = async (page) => {
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
}
const etat = ETATS["Conv-5-fiche-tel.dc.html"]

const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true })
const p = s.page
await p.addInitScript(() => {
  window.__vt = 0
  const orig = document.startViewTransition?.bind(document)
  if (orig) document.startViewTransition = (arg) => (window.__vt++, orig(arg))
})
await p.clock.setFixedTime(new Date(etat.jour))
const stockage = await etat.stockage(p)
await p.goto(BASE + "/accessibilite")
await p.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v)) }, stockage)
await p.goto(BASE + etat.route)
await p.waitForSelector('html[data-coquille="prete"]')
await etat.geste(p)
await settle(p)

const tel = p.locator(".cq-tel")
const page = tel.locator("[data-page-tel]")
const fiche = tel.locator(".fiche")
const vt = () => p.evaluate(() => window.__vt)
const focusDans = (sel) => p.evaluate((x) => Boolean(document.activeElement?.closest(x)), sel)
const recul = () => page.evaluate((e) => ({ inert: e.inert, cache: e.getAttribute("aria-hidden"), transform: getComputedStyle(e).transform }))

async function verifierOuverte(lieu) {
  check((await fiche.getAttribute("role")) === "dialog" && (await fiche.getAttribute("aria-modal")) === "true", `${lieu} : la fiche est un dialogue modal`)
  check((await fiche.evaluate((e) => e.parentElement?.classList.contains("cq-tel"))) === true, `${lieu} : la feuille est posée dans .cq-tel, hors de la page`)
  const r = await recul()
  check(r.inert && r.cache === "true", `${lieu} : la page derrière est inerte et cachée aux lecteurs d'écran`)
  // Retour de Matteo du 16/10 (ordre 2026-10-16-2115) : la page ne recule plus, comme sous le menu ; le voile l'assombrit.
  check(r.transform === "none", `${lieu} : la page reste en place sous la fiche (${r.transform})`)
}
async function verifierFermee(lieu, declencheur) {
  await fiche.waitFor({ state: "detached" })
  const r = await recul()
  check(!r.inert && r.cache === null && r.transform === "none", `${lieu} : la page revient, active (${r.transform})`)
  await p.waitForFunction(() => document.activeElement && document.activeElement !== document.body)
  check(await declencheur.evaluate((e) => e === document.activeElement), `${lieu} : le focus revient au déclencheur`)
}

// ---- Depuis une carte de la conversation (état 2.3, fiche du contrat C5-V1) --------------------------------------
await verifierOuverte("conversation")
const avant = await vt()
const nom = tel.locator(".cartes-f .carte-f a").filter({ hasText: await fiche.locator("h3").textContent() }).first()

await p.keyboard.press("Escape")
await verifierFermee("conversation, Échap", nom)

await nom.click()
await fiche.locator(".f-acces").waitFor()
check(await focusDans('.cq-tel .fiche button[aria-label="Fermer la fiche"]'), "conversation : à l'ouverture, le focus est au bouton Fermer de la fiche")
await verifierOuverte("conversation, réouverture")
// Chaque arrêt, sur deux tours de la fiche dans chaque sens : un seul contrôle après N tabulations passait par hasard
// quand N valait la longueur du cycle sortant (16/10, le focus allait au lien d'évitement).
const arrets = await fiche.locator('button:not([disabled]), a[href], [tabindex="0"]').count()
let dehors = 0
for (const touche of ["Tab", "Shift+Tab"]) for (let i = 0; i < 2 * arrets + 1; i++) {
  await p.keyboard.press(touche)
  if (!(await focusDans(".cq-tel .fiche"))) dehors++
}
check(arrets > 1 && dehors === 0, `conversation : Tab et Maj+Tab tournent dans la fiche (${arrets} arrêts, ${dehors} sortie(s) sur ${2 * (2 * arrets + 1)} pressions)`)
const v = await axe(p)
check(v.length === 0, `conversation, fiche ouverte : axe : ${v.length ? v.join(" | ") : "0 violation"}`)
await fiche.getByRole("button", { name: "Fermer la fiche" }).click()
await verifierFermee("conversation, bouton Fermer", nom)

await nom.click()
await fiche.locator(".f-acces").waitFor()
// Voile : un toucher au-dessus de la feuille (la feuille commence à 64 px).
await p.mouse.click(195, 30)
await verifierFermee("conversation, voile", nom)
check((await vt()) === avant, `conversation : ouvrir et fermer la fiche ne lance aucune transition de page (${(await vt()) - avant} lancée(s))`)

// Sauvegarder depuis la fiche, pour la retrouver dans Mes possibilités.
await nom.click()
await fiche.locator(".f-acces").waitFor()
await fiche.getByRole("button", { name: /^Sauvegarder/ }).click()
await fiche.getByRole("button", { name: /Sauvegardée/ }).waitFor()
await p.keyboard.press("Escape")
await fiche.waitFor({ state: "detached" })

// ---- Témoin positif : une navigation par le menu lance, elle, une transition ------------------------------------
const avantNav = await vt()
await tel.getByRole("button", { name: "Menu" }).click()
await p.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: /Mes possibilités/ }).click()
await p.waitForURL("**/mes-possibilites")
await tel.locator(".ligne-p").first().waitFor()
await settle(p)
check((await vt()) > avantNav, `témoin : la navigation par le menu lance une transition (${(await vt()) - avantNav}), le compteur sait compter`)

// ---- Depuis une ligne de Mes possibilités ------------------------------------------------------------------------
const ligne = tel.locator(".ligne-p").first().getByRole("button").first()
const avantPoss = await vt()
await ligne.click()
await fiche.locator(".f-acces").waitFor()
await verifierOuverte("Mes possibilités")
const v2 = await axe(p)
check(v2.length === 0, `Mes possibilités, fiche ouverte : axe : ${v2.length ? v2.join(" | ") : "0 violation"}`)
await p.keyboard.press("Escape")
await verifierFermee("Mes possibilités, Échap", ligne)
check((await vt()) === avantPoss, `Mes possibilités : ouvrir et fermer la fiche ne lance aucune transition de page (${(await vt()) - avantPoss})`)

check(s.consoleErrors.length === 0, `0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
await s.close()
done()
