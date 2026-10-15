/**
 * Lot 3 de la refonte Clairière, sous-lot 3c : comportement de la page Rendez-vous, version équipe (verify-kit, étape 2).
 * La conformité au pixel est dans conformite.spec.mjs ; ici, le parcours de l'élève.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/rendez-vous.verif.mjs
 * Jour fictif : 10/02/2027. Le résumé (/api/v1/summarize) est intercepté : aucun appel à Mistral.
 */
import { createRequire } from "node:module"
import { readFileSync } from "node:fs"
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const JOUR = new Date("2027-02-10T12:00:00+01:00")
const RESUME = JSON.parse(readFileSync(new URL("../../src/lib/clairiere/rendez-vous-atelier.json", import.meta.url), "utf8")).resume
const { check, done } = makeCheck()

const axe = async (page) => {
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
}
const t = "2027-02-10T10:00:00.000Z"
const msg = (c) => [{ id: `${c}0`, role: "user", content: `Question ${c}`, createdAt: t }, { id: `${c}1`, role: "assistant", content: "Réponse.", createdAt: t }]
const HISTOIRE = JSON.stringify({ version: 2, conversations: [
  { id: "c0", title: "Informatique après le bac à Toulouse", messages: msg("a"), createdAt: t, updatedAt: t },
  { id: "c1", title: "Devenir kiné : le parcours", messages: msg("b"), createdAt: t, updatedAt: "2027-02-09T10:00:00.000Z" },
] })

async function demarrer(device, { echec = false } = {}) {
  const s = await launchPage({ device, hasTouch: device.width < 500, initStorage: { orientai_history_v2: HISTOIRE } })
  const p = s.page
  s.appels = []
  await p.clock.setFixedTime(JOUR)
  await p.route("**/api/v1/summarize", async (r) => {
    s.appels.push(JSON.parse(r.request().postData()))
    if (echec) return r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "indisponible", code: "GATEWAY_UNAVAILABLE" }) })
    await new Promise((ok) => setTimeout(ok, 300))
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: s.appels.length === 1 ? RESUME : `Résumé de ${s.appels.at(-1).conversationTitle}, assez long pour le schéma.`, model: "test", latency_ms: 1 }) })
  })
  return s
}

// ---- Ordinateur, 1280 x 860 -------------------------------------------------------------------------------
{
  const s = await demarrer({ width: 1280, height: 860 })
  const p = s.page
  const o = p.locator(".cq-ordi")
  await p.goto(BASE + "/rendez-vous")
  await p.waitForSelector('html[data-coquille="prete"]')
  await o.locator(".resume-r", { hasText: "L'élève cherche" }).waitFor()
  await settle(p)
  check((await p.title()) === "Rendez-vous - Clairière", `ordi : titre du document « ${await p.title()} »`)
  check(s.appels.length === 1, `ordi : UN seul résumé demandé pour les deux mises en page (${s.appels.length})`)
  check(s.appels[0]?.conversationTitle === "Informatique après le bac à Toulouse" && s.appels[0].messages.length === 2, "ordi : le résumé porte sur la conversation la plus récente, ses messages seulement")
  check((await o.getByRole("button", { name: /Ella/ }).getAttribute("aria-pressed")) === "true", "ordi : Ella présélectionnée")
  check((await o.locator(".jour[aria-pressed=true]").getAttribute("aria-label")) === "jeu. 11 février" && (await o.locator(".heure[aria-pressed=true]").textContent()) === "17 h 30", "ordi : premier créneau libre présélectionné")
  check(await o.locator('.jour[aria-label="ven. 12 février, complet"]').isDisabled(), "ordi : le jour complet n'est pas choisissable")
  const v = await axe(p)
  check(v.length === 0, `ordi : axe (réservation) : ${v.length ? v.join(" | ") : "0 violation"}`)

  await o.getByRole("button", { name: /Matteo/ }).click()
  await o.locator('.jour[aria-label="jeu. 18 février"]').click()
  await o.locator(".heure", { hasText: "18 h 00" }).click()
  check((await o.locator(".recap-date").textContent()) === "18 févrierJeudi, 18 h 00", "ordi : le récapitulatif suit le choix")
  check((await o.locator(".note-r").textContent()) === "Matteo lit ce résumé avant l'échange. Rien d'autre de vos conversations.", "ordi : la note nomme la personne choisie")

  await o.getByRole("button", { name: "Voir le mois" }).click()
  check((await o.locator(".mois-nav-r b").textContent()) === "Février 2027" && (await o.locator(".jm.complet").count()) === 1, "ordi : « Voir le mois » montre la grille du mois (8.1 bis), le jour complet en pointillés")
  check(await o.getByRole("button", { name: "25 février, indisponible" }).isDisabled(), "ordi : le 25 février, au-delà des deux semaines de la grille (Matteo 12755), n'est pas proposé")
  await o.getByRole("button", { name: "24 février" }).click()
  check((await o.locator(".recap-date b").textContent()) === "24 février", "ordi : un jour choisi dans le mois")
  await o.getByRole("button", { name: "Voir la semaine" }).click()
  await o.locator('.jour[aria-label="jeu. 18 février"]').click()
  await o.locator(".heure", { hasText: "18 h 00" }).click()

  await o.getByLabel("Conversation à résumer").selectOption({ label: "Devenir kiné : le parcours" })
  await o.locator(".resume-r", { hasText: "Résumé de Devenir kiné" }).waitFor()
  check(s.appels.length === 2, "ordi : changer de conversation demande un nouveau résumé")
  await o.getByRole("button", { name: "Modifier" }).click()
  const zone = o.getByRole("textbox", { name: "Résumé transmis" })
  await zone.fill("Mon résumé à moi, écrit à la main pour Matteo.")
  await o.getByLabel("E-mail pour la confirmation").click()
  check((await o.locator(".resume-r").textContent()) === "Mon résumé à moi, écrit à la main pour Matteo.", "ordi : le résumé modifié est gardé")
  await o.getByRole("button", { name: "Ne rien transmettre" }).click()
  check((await o.locator(".recap-liste").textContent()).includes("Aucun résumé transmis") && (await o.locator(".resume-r").count()) === 0, "ordi : « Ne rien transmettre » retire le résumé")
  await o.getByRole("button", { name: "Transmettre un résumé" }).click()

  await o.getByRole("button", { name: "Réserver" }).click()
  check(await o.getByText("Indiquez une adresse e-mail valide.").isVisible(), "ordi : sans e-mail valide, pas de réservation")
  await o.getByLabel("E-mail pour la confirmation").fill("eleve@exemple.fr")
  await o.getByRole("button", { name: "Réserver" }).click()
  await o.locator(".prochaine .pe-lib").waitFor()
  check((await o.locator(".prochaine h2").textContent()) === "Jeudi à 18 h 00, en visio avec Matteo", "ordi : confirmation (8.5) avec la personne et l'heure choisies")
  const rdv = JSON.parse(await p.evaluate(() => localStorage.getItem("clairiere_rendez_vous_v1")))
  check(rdv.date === "2027-02-18" && rdv.libelle === "18 févr." && rdv.quoi === "Visio avec Matteo" && rdv.avec === "Matteo" && rdv.resume === "Mon résumé à moi, écrit à la main pour Matteo.", "ordi : rendez-vous enregistré au format lu par l'accueil (1.6), résumé transmis compris")
  const v2 = await axe(p)
  check(v2.length === 0, `ordi : axe (confirmation) : ${v2.length ? v2.join(" | ") : "0 violation"}`)

  const [telechargement] = await Promise.all([p.waitForEvent("download"), o.getByRole("link", { name: "Ajouter à mon agenda" }).click()])
  const ics = readFileSync(await telechargement.path(), "utf8")
  check(telechargement.suggestedFilename() === "clairiere-2027-02-18.ics" && ics.includes("DTSTART:20270218T170000Z") && ics.includes("DTEND:20270218T172000Z") && !/gouv\.fr/.test(ics), "ordi : « Ajouter à mon agenda » télécharge un .ics de 20 minutes à la bonne heure")

  await o.getByRole("button", { name: "Retirer le résumé" }).click()
  check((await o.locator(".resume-r").count()) === 0 && JSON.parse(await p.evaluate(() => localStorage.getItem("clairiere_rendez_vous_v1"))).resume === null, "ordi : « Retirer le résumé » le retire aussi du rendez-vous enregistré")

  await o.getByRole("button", { name: "Déplacer ou annuler" }).click()
  check((await o.getByRole("button", { name: /Matteo/ }).getAttribute("aria-pressed")) === "true" && (await o.locator(".jour[aria-pressed=true]").getAttribute("aria-label")) === "jeu. 18 février", "ordi : « Déplacer ou annuler » ramène à la réservation pré-remplie")
  check((await p.evaluate(() => localStorage.getItem("clairiere_rendez_vous_v1"))) !== null, "ordi : le rendez-vous actuel n'est pas perdu en allant voir")
  await o.getByRole("button", { name: "Annuler le rendez-vous" }).click()
  check((await p.evaluate(() => localStorage.getItem("clairiere_rendez_vous_v1"))) === null && (await o.locator(".recap-r").isVisible()), "ordi : « Annuler le rendez-vous » l'annule explicitement")

  await o.getByLabel("E-mail pour la confirmation").fill("eleve@exemple.fr")
  await o.getByRole("button", { name: "Réserver" }).click()
  await o.locator(".prochaine").waitFor()
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.waitForTimeout(500)
  // Seconde réservation : la personne présélectionnée par « Déplacer » (Matteo) est restée choisie.
  check((await o.textContent()).includes("Visio avec Matteo"), "ordi : l'accueil (1.6) montre le rendez-vous pris")
  await p.goto(BASE + "/rendez-vous")
  await o.locator(".prochaine").waitFor()
  check(true, "ordi : en revenant, la page montre le rendez-vous à venir (8.5)")
  check(s.consoleErrors.length === 0, `ordi : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

// ---- Résumé indisponible ------------------------------------------------------------------------------------
{
  const s = await demarrer({ width: 1280, height: 860 }, { echec: true })
  const p = s.page
  await p.goto(BASE + "/rendez-vous")
  const o = p.locator(".cq-ordi")
  await o.locator(".resume-r", { hasText: "Le résumé n'a pas pu être préparé." }).waitFor()
  check(await o.getByRole("button", { name: "Modifier" }).isEnabled(), "ordi : résumé en échec, on peut l'écrire soi-même")
  await s.close()
}

// ---- Téléphone, 390 x 844 ---------------------------------------------------------------------------------
{
  const s = await demarrer({ width: 390, height: 844 })
  const p = s.page
  const t = p.locator(".cq-tel")
  await p.goto(BASE + "/rendez-vous")
  await t.locator(".resume-r", { hasText: "L'élève cherche" }).waitFor()
  await settle(p)
  const v = await axe(p)
  check(v.length === 0, `tél : axe : ${v.length ? v.join(" | ") : "0 violation"}`)
  check((await t.locator(".barre-r b").textContent()) === "Jeudi 11 février, 17 h 30", "tél : la barre du bas résume le créneau")
  await t.locator('.jour[aria-label="jeu. 18 février"]').click()
  await t.locator(".heure", { hasText: "18 h 00" }).click()
  await t.getByLabel("E-mail pour la confirmation").fill("eleve@exemple.fr")
  await t.locator(".barre-r").getByRole("button", { name: "Réserver" }).click()
  await t.locator(".prochaine").waitFor()
  check((await t.locator(".prochaine h2").textContent()) === "Jeudi à 18 h 00, en visio avec Ella", "tél : réserver depuis la barre du bas mène à la confirmation")
  check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

done()
