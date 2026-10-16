/**
 * Avis de Clairière à la place de sonner (Matteo 12838, 16/10) : depuis une carte de la conversation (état 2.3 du lot 1,
 * lu dans l'atelier), sauvegarder puis retirer, Annuler et Voir, disparition à 8 s ; aucun toast sonner.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/avis.verif.mjs [--captures <dossier>]
 */
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { etatConversation } from "./etats-lot1.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const i = process.argv.indexOf("--captures")
const CAPTURES = i > 0 ? process.argv[i + 1] : null
const { check, done } = makeCheck()
const lireIds = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("orientai_possibilites_v1") ?? '{"items":[]}').items.map((x) => x.id))

for (const [vue, taille] of [["ordi", { width: 1280, height: 860 }], ["tel", { width: 390, height: 844 }]]) {
  const mise = `.cq-${vue}`
  const s = await launchPage({ device: taille, hasTouch: vue === "tel" })
  const p = s.page
  const etat = etatConversation("Conv-3-formations-ordi.dc.html", "Conv-3-formations-ordi.dc.html", mise)
  await p.clock.setFixedTime(new Date(etat.jour))
  const stockage = await etat.stockage(p)
  await p.goto(BASE + "/accessibilite")
  await p.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v)) }, stockage)
  await p.goto(BASE + etat.route)
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(`${mise} .cartes-f .carte-f`).first().waitFor()
  await settle(p)
  const carte = p.locator(`${mise} .cartes-f .carte-f`).first()
  const signet = carte.locator("button.garder")
  const avant = await lireIds(p)

  await signet.click()
  const toast = p.locator(".toast").last()
  await toast.waitFor()
  check((await toast.textContent()).startsWith("Ajoutée à Mes possibilités.") && (await toast.getByRole("button", { name: "Voir" }).count()) === 1, `${vue} : sauvegarder depuis une carte, « Ajoutée à Mes possibilités. » avec Voir`)
  check((await toast.evaluate((e) => getComputedStyle(e).backgroundColor)) === "rgb(31, 61, 43)", `${vue} : le toast de Clairière (fond #1F3D2B), celui d'Échéances`)
  check((await p.locator("[data-sonner-toast]").count()) === 0, `${vue} : aucun toast sonner`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/avis-ajoutee-${vue}.png` })
  const ajoutee = (await lireIds(p)).filter((x) => !avant.includes(x))
  check(ajoutee.length === 1, `${vue} : la formation est sauvegardée`)

  await signet.click()
  await p.locator(".toast", { hasText: "Retirée de Mes possibilités." }).waitFor()
  check(!(await lireIds(p)).includes(ajoutee[0]), `${vue} : retirer depuis la carte`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/avis-retiree-${vue}.png` })
  await p.locator(".toast").getByRole("button", { name: "Annuler" }).click()
  await p.waitForFunction((id) => JSON.parse(localStorage.getItem("orientai_possibilites_v1")).items.some((x) => x.id === id), ajoutee[0])
  check(true, `${vue} : Annuler remet la formation`)
  check((await p.locator(".toast").count()) === 0, `${vue} : l'avis se ferme après Annuler`)

  await signet.click()
  await p.locator(".toast").waitFor()
  await p.waitForTimeout(7000)
  check((await p.locator(".toast").count()) === 1, `${vue} : l'avis est encore là à 7 s (l'ancien sonner partait à 3,8 s)`)
  await p.locator(".toast").waitFor({ state: "detached", timeout: 2500 })
  check(true, `${vue} : sans action, l'avis part entre 7 et 9,5 s`)
  check(s.consoleErrors.length === 0, `${vue} : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

done()
