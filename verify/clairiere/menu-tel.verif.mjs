/**
 * Menu du téléphone (écrans 1.4 et 1.5) : le focus reste dans la feuille modale (GO Jarvis 16/10). Mesure qui l'a
 * imposé (16/10, avant le piège) : 4 sorties sur 28 pressions, vers body puis le lien d'évitement « Aller au contenu
 * principal », hors de la page inerte.
 *
 * Arrêt par arrêt, Tab puis Maj+Tab, deux tours de plus que les arrêts de la nav : chaque pression doit laisser le focus
 * dans la nav ou sur le voile. Un seul contrôle après N pressions passerait si N valait la longueur du cycle sortant
 * (faux vert de la fiche, #87). Échap ferme toujours le menu.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/menu-tel.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const { check, done } = makeCheck()

const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true })
const p = s.page
await p.goto(BASE + "/")
await p.waitForSelector('html[data-coquille="prete"]')
await p.locator('.cq-tel button[aria-label="Menu"]').first().click()
const nav = p.getByRole("navigation", { name: "Menu" })
await nav.waitFor()
await p.waitForTimeout(600)

const dansMenu = () => p.evaluate(() => {
  const a = document.activeElement
  return Boolean(a?.closest('nav[aria-label="Menu"]') || a?.getAttribute("aria-label") === "Fermer le menu")
})
check(await dansMenu(), "à l'ouverture, le focus est dans le menu")
const arrets = await nav.locator('a[href], button:not([disabled])').count()
let pressions = 0
const sorties = []
for (const touche of ["Tab", "Shift+Tab"]) for (let i = 0; i < 2 * arrets + 2; i++) {
  await p.keyboard.press(touche)
  pressions++
  if (!(await dansMenu())) sorties.push(`${touche} ${i + 1}`)
}
check(arrets > 1 && sorties.length === 0, `Tab et Maj+Tab tournent dans le menu (${arrets} arrêts, ${sorties.length} sortie(s) sur ${pressions} pressions${sorties.length ? " : " + sorties.join(", ") : ""})`)

await p.keyboard.press("Escape")
await nav.waitFor({ state: "detached" })
check(true, "Échap ferme le menu")
check(s.consoleErrors.length === 0, `0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
await s.close()
done()
