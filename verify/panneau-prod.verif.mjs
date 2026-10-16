/**
 * Vérif de la PROD du lot du panneau (OrientIA ordre 2026-10-02-0925, palier 5 ; docs/panneau/CONTRAT-panneau.md,
 * section 9). UN tour réel par appareil (payant, compté dans le plafond du palier) :
 *   1. une vraie réponse, puis « Enregistrer » par le signet d'un bloc ;
 *   2. le panneau ouvert depuis le nom, avec la fiche complète tirée de la route (relais /api/v2/fiches mesuré dans le
 *      réseau de la page : latence de bout en bout, navigateur -> Vercel -> Railway) ;
 *   3. « Mes possibilités » à 1 formation (suites générales en pointillés), puis le retrait et l'état vide d'origine ;
 *   4. 0 erreur console (au sens de la section 17.6 : la route répond, donc aucune exception).
 * L'anti-bot de Vercel défie les clients sans JavaScript (429 x-vercel-mitigated: challenge, relevé le 02/10) : vrai
 * navigateur seulement.
 *
 * Usage : APPAREIL=desktop|mobile node verify/panneau-prod.verif.mjs
 */
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const PROD = process.env.PROD_URL ?? "https://orientai-platform.fr"
const APPAREIL = process.env.APPAREIL === "mobile" ? "mobile" : "desktop"
const CAPTURES = process.env.CAPTURES ?? "verify/captures"
const QUESTION = "Je suis en terminale à Nantes et je cherche un BUT informatique, quels sont les taux d'accès ?"
const { check, done } = makeCheck()

const s = await launchPage({
  device: APPAREIL,
  hasTouch: APPAREIL === "mobile",
  initStorage: { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Verif", audience: "lyceen" } }) },
})
const fiches = []
const debuts = new Map()
s.page.on("request", (r) => r.url().includes("/api/v2/fiches") && debuts.set(r, Date.now()))
s.page.on("requestfinished", (r) => {
  if (debuts.has(r)) fiches.push({ ms: Date.now() - debuts.get(r), url: r.url() })
})
s.page.on("response", (r) => {
  if (r.url().includes("/api/v2/fiches")) fiches.push({ statut: r.status() })
})

try {
  await s.page.goto(`${PROD}/`, { waitUntil: "networkidle" })
  if (!(await s.page.locator("textarea").count())) await s.page.reload({ waitUntil: "networkidle" })
  await s.page.locator("textarea").waitFor({ timeout: 45000 })
  await settle(s.page)

  // 1. Une vraie réponse.
  const zone = s.page.getByRole("textbox", { name: /question d'orientation/i })
  await zone.fill(QUESTION)
  await zone.press("Enter")
  const article = s.page.getByRole("article", { name: "Réponse de Claire" }).last()
  await article.waitFor({ timeout: 150000 })
  await s.page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some((e) => /Je (cherche|lis|retrouve|compare|regarde|note|utilise)/.test(e.textContent ?? "")), null, { timeout: 150000 })
  await settle(s.page, { extraMs: 1200 })
  const signet = article.getByRole("button", { name: /^Enregistrer / }).first()
  await signet.waitFor({ timeout: 20000 })
  const nomSignet = (await signet.getAttribute("aria-label")).replace(/^Enregistrer /, "")
  await signet.click()
  // Après le clic, le signet s'appelle « Retirer … » : le relire par son nouveau nom complet. Le localisateur
  // « premier Enregistrer » glisserait sur la formation suivante (raté du premier run, 02/10).
  const retirer = article.getByRole("button", { name: `Retirer ${nomSignet}`, exact: true })
  check((await retirer.getAttribute("aria-pressed")) === "true", `${APPAREIL} : signet enregistré (${nomSignet})`)

  // 2. Le panneau, depuis le nom de la formation, avec la fiche complète.
  const nom = nomSignet.split(", ")[0]
  await article.getByRole("button", { name: nom, exact: true }).first().click()
  const dialogue = s.page.getByRole("dialog")
  await dialogue.waitFor()
  await dialogue.getByRole("heading", { name: "Qui a été admis" }).waitFor({ timeout: 20000 })
  await settle(s.page, { extraMs: 600 })
  check(!(await dialogue.getByText(/Fiche complète indisponible/).count()), `${APPAREIL} : fiche complète (la route a répondu)`)
  check(await dialogue.getByText(/Taux d'accès/).first().isVisible(), `${APPAREIL} : chiffres de la fiche affichés`)
  await s.page.screenshot({ path: `${CAPTURES}/panneau-prod-${APPAREIL}-fiche.png` })
  await s.page.keyboard.press("Escape")
  await dialogue.waitFor({ state: "detached" })

  // 3. « Mes possibilités » à 1 formation, puis retrait et état vide.
  await s.page.goto(`${PROD}/mes-possibilites`, { waitUntil: "networkidle" })
  await s.page.getByText("1 formation enregistrée, rangée par année d'études.").waitFor({ timeout: 30000 })
  await settle(s.page, { extraMs: 800 })
  const ouvrables = await s.page.getByRole("button", { name: /Ouvrir la fiche$/ }).count()
  check(ouvrables === 1, `${APPAREIL} : frise à 1 formation (${ouvrables})`)
  const fantomes = APPAREIL === "desktop" ? await s.page.getByText("suite générale").count() : await s.page.getByText(/^Ensuite : /).count()
  check(fantomes > 0, `${APPAREIL} : suites générales en pointillés (${fantomes})`)
  await s.page.screenshot({ path: `${CAPTURES}/panneau-prod-${APPAREIL}-frise-1.png` })
  if (APPAREIL === "desktop") {
    await s.page.getByRole("button", { name: /^Retirer / }).first().click()
  } else {
    await s.page.getByRole("button", { name: /Ouvrir la fiche$/ }).first().click()
    const d = s.page.getByRole("dialog")
    await d.getByRole("button", { name: "Enregistrée" }).click()
    await s.page.keyboard.press("Escape")
    await d.waitFor({ state: "detached" })
  }
  await s.page.getByRole("heading", { name: "Aucune formation enregistrée" }).waitFor({ timeout: 15000 })
  check(await s.page.getByRole("button", { name: "Revenir à la conversation" }).isVisible(), `${APPAREIL} : retrait, puis état vide d'origine`)
  await settle(s.page)
  await s.page.screenshot({ path: `${CAPTURES}/panneau-prod-${APPAREIL}-vide.png` })

  const statuts = fiches.filter((x) => "statut" in x).map((x) => x.statut)
  const durees = fiches.filter((x) => "ms" in x).map((x) => x.ms)
  check(statuts.length > 0 && statuts.every((x) => x === 200), `${APPAREIL} : relais /api/v2/fiches, ${statuts.length} appels, statuts ${[...new Set(statuts)].join(",")}`)
  check(durees.length > 0 && Math.max(...durees) < 8000, `${APPAREIL} : latence de bout en bout du relais ${durees.join(", ")} ms (échéance 8 000 ms)`)
} catch (e) {
  check(false, `${APPAREIL} : scénario interrompu : ${String(e).split("\n")[0]}`)
  await s.page.screenshot({ path: `${CAPTURES}/panneau-prod-${APPAREIL}-echec.png` }).catch(() => {})
}
check(s.consoleErrors.length === 0, `${APPAREIL} : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
await s.close()
done()
