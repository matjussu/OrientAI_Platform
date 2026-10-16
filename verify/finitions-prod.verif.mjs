/**
 * Vérif de la PROD des finitions de la réponse (OrientIA ordre 2026-10-02-1541, go Matteo 11221). UN tour réel par
 * appareil (payant, plafond du palier) :
 *   1. à l'envoi, la question en haut de la vue (±8 px) ; à l'arrivée, la vue immobile (≤ 2 px), début de la réponse
 *      visible ; « Aller à la fin » quand la fin est hors écran ;
 *   2. pas de liste « Sources » ; « Vérifié » seulement si la réponse dit une absence ; la ligne « Textes officiels »
 *      relevée (présente ou non selon la réponse du modèle, dite telle quelle) ;
 *   3. le lot du panneau toujours en état : signet, panneau avec fiche complète, frise à 1, retrait ;
 *   4. axe dans Chromium, 0 erreur console.
 * Vrai navigateur seulement (l'anti-bot de Vercel défie curl, relevé le 02/10).
 *
 * Usage : APPAREIL=desktop|mobile node verify/finitions-prod.verif.mjs
 */
import { createRequire } from "node:module"

import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const PROD = process.env.PROD_URL ?? "https://orientai-platform.fr"
const APPAREIL = process.env.APPAREIL === "mobile" ? "mobile" : "desktop"
const CAPTURES = process.env.CAPTURES ?? "verify/captures"
const QUESTION = "Je suis en terminale à Nantes et je cherche un BUT informatique, quels sont les taux d'accès ?"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const { check, done } = makeCheck()
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

const s = await launchPage({
  device: APPAREIL,
  hasTouch: APPAREIL === "mobile",
  initStorage: { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Verif", audience: "lyceen" } }) },
})
const p = s.page
const etat = () =>
  p.evaluate(() => {
    const main = document.querySelector("main")
    const haut = main.getBoundingClientRect().top
    const q = [...document.querySelectorAll('article[aria-label="Votre question"]')].at(-1)
    const r = [...document.querySelectorAll('article[aria-label="Réponse de Claire"]')].at(-1)
    return { scrollTop: main.scrollTop, question: q ? q.getBoundingClientRect().top - haut : null, reponse: r ? r.getBoundingClientRect().top - haut : null, vue: main.clientHeight }
  })

try {
  await p.goto(`${PROD}/`, { waitUntil: "networkidle" })
  if (!(await p.locator("textarea").count())) await p.reload({ waitUntil: "networkidle" })
  await p.locator("textarea").waitFor({ timeout: 45000 })
  await settle(p)

  // 1. Défilement.
  const zone = p.getByRole("textbox", { name: /question d'orientation/i })
  await zone.fill(QUESTION)
  await zone.press("Enter")
  await p.getByTestId("etape-en-cours").waitFor({ timeout: 30000 })
  await attendre(900)
  const pendant = await etat()
  check(pendant.question !== null && Math.abs(pendant.question) <= 8, `${APPAREIL} 1. question en haut à l'envoi (${pendant.question?.toFixed(0)} px)`)
  const article = p.getByRole("article", { name: "Réponse de Claire" }).last()
  await article.waitFor({ timeout: 150000 })
  await p.waitForFunction(() => !document.querySelector('[data-testid="etape-en-cours"]'), null, { timeout: 150000 })
  await attendre(1200)
  const apres = await etat()
  check(Math.abs(apres.scrollTop - pendant.scrollTop) <= 2, `${APPAREIL} 1b. vue immobile à l'arrivée (scrollTop ${pendant.scrollTop.toFixed(0)} -> ${apres.scrollTop.toFixed(0)})`)
  check(apres.reponse !== null && apres.reponse >= 0 && apres.reponse < apres.vue / 2, `${APPAREIL} 1c. début de la réponse visible (${apres.reponse?.toFixed(0)} px)`)
  const finHors = await p.evaluate(() => {
    const f = document.getElementById("fin-conversation")
    const m = document.querySelector("main")
    return f.getBoundingClientRect().top > m.getBoundingClientRect().bottom - 140
  })
  const bouton = await p.getByRole("button", { name: "Aller à la fin de la conversation" }).isVisible()
  check(bouton === finHors, `${APPAREIL} 1d. « Aller à la fin » ${bouton ? "présent" : "absent"}, fin ${finHors ? "hors" : "dans la"} vue`)
  await p.screenshot({ path: `${CAPTURES}/finitions-prod-${APPAREIL}-reponse.png` })

  // 2. Pied de réponse.
  check((await article.getByText("Sources", { exact: true }).count()) === 0, `${APPAREIL} 2. plus de liste « Sources »`)
  const texteReponse = (await article.innerText()) ?? ""
  const absence = /(n'ai|ne trouve|aucune formation|pas trouvé)/i.test(texteReponse)
  const verifie = await article.getByRole("button", { name: /^Vérifié sur/ }).count()
  check(absence || verifie === 0, `${APPAREIL} 2b. « Vérifié » ${verifie ? "présent" : "absent"}${absence ? " (la réponse dit une absence)" : ", pas d'absence dite"}`)
  const pied = await article.getByText("Textes officiels :").count()
  console.log(`     relevé : ligne « Textes officiels » ${pied ? "présente" : "absente"} sur cette réponse`)

  // 3. Lot du panneau.
  const signet = article.getByRole("button", { name: /^Enregistrer / }).first()
  await signet.waitFor({ timeout: 20000 })
  const nomSignet = (await signet.getAttribute("aria-label")).replace(/^Enregistrer /, "")
  await signet.click()
  check((await article.getByRole("button", { name: `Retirer ${nomSignet}`, exact: true }).getAttribute("aria-pressed")) === "true", `${APPAREIL} 3. signet enregistré`)
  await article.getByRole("button", { name: nomSignet.split(", ")[0], exact: true }).first().click()
  const dialogue = p.getByRole("dialog")
  await dialogue.getByRole("heading", { name: "Qui a été admis" }).waitFor({ timeout: 20000 })
  check(!(await dialogue.getByText(/Fiche complète indisponible/).count()), `${APPAREIL} 3b. panneau avec fiche complète`)
  await p.addScriptTag({ path: AXE })
  const vPanneau = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] } })).violations.map((v) => `${v.id} (${v.nodes.length})`))
  check(vPanneau.length === 0, `${APPAREIL} 4. axe, panneau ouvert : ${vPanneau.length ? vPanneau.join(" | ") : "0 violation"}`)
  await p.keyboard.press("Escape")
  await dialogue.waitFor({ state: "detached" })
  await p.addScriptTag({ path: AXE })
  const vPage = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] } })).violations.map((v) => `${v.id} (${v.nodes.length})`))
  check(vPage.length === 0, `${APPAREIL} 4b. axe, conversation : ${vPage.length ? vPage.join(" | ") : "0 violation"}`)
  await p.goto(`${PROD}/mes-possibilites`, { waitUntil: "networkidle" })
  await p.getByText("1 formation enregistrée, rangée par année d'études.").waitFor({ timeout: 30000 })
  check((await p.getByRole("button", { name: /Ouvrir la fiche$/ }).count()) === 1, `${APPAREIL} 3c. frise à 1 formation`)
  if (APPAREIL === "desktop") await p.getByRole("button", { name: /^Retirer / }).first().click()
  else {
    await p.getByRole("button", { name: /Ouvrir la fiche$/ }).first().click()
    await p.getByRole("dialog").getByRole("button", { name: "Enregistrée" }).click()
    await p.keyboard.press("Escape")
  }
  await p.getByRole("heading", { name: "Aucune formation enregistrée" }).waitFor({ timeout: 15000 })
  check(true, `${APPAREIL} 3d. retrait, puis état vide`)
} catch (e) {
  check(false, `${APPAREIL} : scénario interrompu : ${String(e).split("\n")[0]}`)
  await p.screenshot({ path: `${CAPTURES}/finitions-prod-${APPAREIL}-echec.png` }).catch(() => {})
}
check(s.consoleErrors.length === 0, `${APPAREIL} : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
await s.close()
done()
