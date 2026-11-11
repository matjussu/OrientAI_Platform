/**
 * Lot 3 de la refonte Clairière, sous-lot 3a : comportement de la page Échéances (verify-kit, étape 2).
 * La conformité au pixel est dans conformite.spec.mjs ; ici, ce que l'élève fait sur la page.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/echeances.verif.mjs
 * Jour fictif : 10/02/2027 (src/lib/clairiere/dates.ts, JOUR_FICTIF_ECHEANCES).
 */
import { createRequire } from "node:module"
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const JOUR = new Date("2027-02-10T12:00:00+01:00")
const { check, done } = makeCheck()

const axe = async (page) => {
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
}
const pret = async (page, vue) => {
  await page.waitForSelector('html[data-coquille="prete"]')
  await page.locator(`${vue} .ech-defile .note-e`).waitFor()
}
// Depuis l'ordre 2026-11-11-1300, une ligne qui quitte une liste y reste le temps de sa sortie (400 ms, use-sortie.ts) :
// on lit les listes une fois les sorties finies. Sans cette attente, mesuré le 11/11 : « Annuler » laissait la ligne
// sortante dans « Déjà fait » à la lecture, et la coche suivante trouvait deux titres (mode strict de Playwright).
const sorties = (page) => page.waitForFunction(() => !document.querySelector(".ech-item[data-sortant], .mois-e[data-sortant]"))
const faites = (page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("orientai_calendar_completions_v1") || '{"completions":{}}').completions))

// ---- Ordinateur, 1280 x 860 -------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  const p = s.page
  await p.clock.setFixedTime(JOUR)
  const r = await p.goto(BASE + "/calendrier")
  const o = p.locator(".cq-ordi")
  await pret(p, ".cq-ordi")
  await settle(p)
  check(p.url() === BASE + "/echeances" && r.status() === 200, `ordi : /calendrier mène à /echeances (${p.url()})`)
  check((await p.title()) === "Échéances - Clairière", `ordi : titre du document « ${await p.title()} »`)
  check((await o.locator('.nav a[aria-current="page"]').textContent()) === "Échéances", "ordi : « Échéances » est l'entrée active de la barre latérale")
  const v = await axe(p)
  check(v.length === 0, `ordi : axe : ${v.length ? v.join(" | ") : "0 violation"}`)

  const tete = () => o.locator(".prochaine .pe-date").textContent()
  check((await tete()) === "11 mars", "ordi : prochaine étape au 11 mars (les vœux)")
  const lien = o.locator(".prochaine .btn-pe.plein")
  check((await lien.getAttribute("href")) === "https://www.parcoursup.gouv.fr/" && (await lien.getAttribute("target")) === "_blank", "ordi : « Ouvrir Parcoursup » ouvre parcoursup.gouv.fr dans un nouvel onglet")

  await o.locator(".prochaine .btn-pe.creux").click()
  await o.locator(".toast").waitFor()
  check((await o.locator(".toast").textContent()).startsWith("Rangé dans « Déjà fait"), "ordi : « C'est fait » confirme en un geste, avec Annuler")
  check((await tete()) === "1er mars", "ordi : la suivante passe en tête (la bourse, 1er mars)")
  check((await o.locator('section[aria-label="Déjà fait"] .ech-quand b').textContent()) === "10 févr.", "ordi : l'étape va dans « Déjà fait », datée du jour")
  check((await o.locator(".fe-barre svg").count()) === 1, "ordi : la barre des vœux est cochée dans la frise")
  check((await faites(p)).includes("parcoursup-voeux-2027"), "ordi : l'étape faite est gardée sur l'appareil")
  await o.getByRole("button", { name: "Annuler" }).click()
  await sorties(p)
  check((await tete()) === "11 mars" && (await o.locator('section[aria-label="Déjà fait"]').count()) === 0, "ordi : Annuler remet l'étape en tête et vide « Déjà fait »")
  check((await o.locator(".toast").count()) === 0, "ordi : la confirmation disparaît après Annuler")

  await o.getByRole("button", { name: "C'est fait : Compléter votre dossier et confirmer vos vœux" }).click()
  await sorties(p)
  check((await o.locator('section[aria-label="Déjà fait"] .ech-titre').textContent()) === "Compléter votre dossier et confirmer vos vœux", "ordi : la coche d'une ligne la range dans « Déjà fait »")
  await o.getByRole("button", { name: "Remettre à faire", exact: true }).click()
  await sorties(p)
  check((await o.locator('section[aria-label="Déjà fait"]').count()) === 0 && (await o.locator("#o-mois-avril .ech-titre").count()) === 1, "ordi : « Remettre à faire » la remet sous son mois")
  await p.waitForTimeout(8500)
  check((await o.locator(".toast").count()) === 0, "ordi : la confirmation se retire seule (8 s)")

  await o.getByRole("button", { name: "Parcoursup", exact: true }).click()
  await sorties(p)
  check((await o.getByRole("button", { name: "Parcoursup", exact: true }).getAttribute("aria-pressed")) === "false", "ordi : le filtre Parcoursup se désactive")
  check((await o.locator(".ech-defile .tag-e.ps").count()) === 0 && (await o.locator(".fe-lib", { hasText: "PARCOURSUP" }).count()) === 0, "ordi : sans Parcoursup, ni ses étapes ni sa piste")
  check((await tete()) === "1er mars", "ordi : la prochaine étape suit les filtres")
  await o.getByRole("button", { name: "Parcoursup", exact: true }).click()

  const d = o.locator(".ech-defile")
  check(await d.evaluate((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === "auto"), "ordi : la page défile nativement")
  // Les clics plus haut (« Remettre à faire ») ont pu faire défiler la page : on remonte d'abord, à la molette.
  await d.hover()
  await p.mouse.wheel(0, -5000)
  await p.waitForFunction(() => document.querySelector(".cq-ordi .ech-defile").scrollTop === 0)
  await o.locator('[data-fondu="haut"]').waitFor({ state: "detached" })
  check((await o.locator('[data-fondu="bas"]').count()) === 1 && (await o.locator('[data-fondu="haut"]').count()) === 0, "ordi : en haut, fondu du bas seulement")
  await d.hover()
  await p.mouse.wheel(0, 5000)
  await o.locator('[data-fondu="haut"]').waitFor()
  check((await o.locator('[data-fondu="bas"]').count()) === 0, "ordi : à la molette jusqu'en bas, fondu du haut seulement")
  check(s.consoleErrors.length === 0, `ordi : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

// ---- Téléphone, 390 x 844 ---------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true })
  const p = s.page
  await p.clock.setFixedTime(JOUR)
  await p.goto(BASE + "/echeances")
  const t = p.locator(".cq-tel")
  await pret(p, ".cq-tel")
  await settle(p)
  check(await t.isVisible() && !(await p.locator(".cq-ordi").isVisible()), "tél : la mise en page téléphone est visible à 390 px")
  const v = await axe(p)
  check(v.length === 0, `tél : axe : ${v.length ? v.join(" | ") : "0 violation"}`)
  check((await t.locator(".prochaine .pe-date").textContent()) === "11 mars", "tél : prochaine étape au 11 mars")

  const f = t.locator(".filtres")
  const b = await f.boundingBox()
  await p.mouse.move(b.x + 300, b.y + b.height / 2)
  await p.mouse.down()
  await p.mouse.move(b.x + 120, b.y + b.height / 2, { steps: 8 })
  await p.mouse.up()
  check((await f.evaluate((el) => el.scrollLeft)) > 0, "tél : les filtres glissent sur une ligne")
  check((await t.getByRole("button", { name: "Rentrée", exact: true }).getAttribute("aria-pressed")) === "true", "tél : glisser n'a pas basculé de filtre")

  await t.locator(".prochaine .btn-pe.creux").click()
  await t.locator(".toast").waitFor()
  check((await t.locator(".prochaine .pe-date").textContent()) === "1er mars", "tél : « C'est fait », la suivante passe en tête")
  check((await t.locator('section[aria-label="Déjà fait"] .ech-date').textContent()) === "Fait le 10 février", "tél : « Fait le 10 février » dans « Déjà fait »")
  await t.getByRole("button", { name: "Annuler" }).click()

  await t.getByRole("button", { name: "Menu" }).click()
  const tuile = t.locator('nav[aria-label="Menu"] a', { hasText: "Échéances" })
  check((await tuile.getAttribute("href")) === "/echeances", "tél : la tuile Échéances du menu mène à /echeances")
  check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

done()
