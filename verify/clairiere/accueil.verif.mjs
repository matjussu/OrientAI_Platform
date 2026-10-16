/**
 * Lot 1a de la refonte Clairière : interactions de l'accueil (verify-kit, étape 2). Écrans 1.3, 1.6, 1.7 et le mouvement
 * du menu ; la coquille et le reste de l'accueil sont dans coquille.verif.mjs.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   BASE=http://localhost:3141 node verify/clairiere/accueil.verif.mjs
 */
import { createRequire } from "node:module"
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const { check, done } = makeCheck()

// axe lit les couleurs rendues : pendant une animation d'entrée, il mesure un mélange (15/10 : bulle de question lue
// #6074c5 en fondu, #1F3FB5 au repos). On attend la fin des animations finies avant de le lancer.
const axe = async (page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)))
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
}
const pret = (page) => page.waitForSelector('html[data-coquille="prete"]')
// Titre court des conversations (route /api/v1/titre, Q17) : simulé, jamais d'appel réel au modèle depuis un harnais.
const titreSimule = (page) => page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
const JOUR = "2027-01-15T12:00:00+01:00"
const t = (min) => new Date(new Date(JOUR).getTime() - min * 60_000).toISOString()
const HISTOIRE = JSON.stringify({
  version: 2,
  conversations: [
    { id: "toulouse", title: "Licence ou BUT info à Toulouse ?", createdAt: t(1), updatedAt: t(1), messages: [{ id: "m1", role: "user", content: "Licence info, BUT info ou INSA, qu'est-ce que vous me conseillez ?", createdAt: t(1) }] },
    { id: "insa", title: "Combien coûte une année à l'INSA ?", createdAt: t(2), updatedAt: t(2), messages: [] },
    { id: "kine", title: "Devenir kiné : le parcours", createdAt: t(3000), updatedAt: t(3000), messages: [] },
  ],
})

// ---- Ordinateur : recherche (1.7), raccourcis (1.3), /questions ------------------------------------------
{
  const s = await launchPage({ device: { width: 1280, height: 860 }, initStorage: { orientai_history_v2: HISTOIRE } })
  const p = s.page
  await titreSimule(p)
  await p.clock.setFixedTime(new Date(JOUR))
  await p.goto(BASE + "/")
  await pret(p)
  await settle(p)
  const barre = p.locator('.cq-ordi nav[aria-label="Navigation principale"]')
  await barre.getByRole("button", { name: "Rechercher dans vos questions" }).click()
  const champ = barre.getByRole("searchbox", { name: "Rechercher dans vos questions" })
  check(await champ.evaluate((c) => c === document.activeElement), "ordi : la loupe ouvre le champ et y met le focus")
  await champ.fill("insa")
  const res = barre.locator(".resultats-hist a")
  check((await barre.locator(".res-lib").textContent()) === "2 QUESTIONS", "ordi : « 2 QUESTIONS » pour « insa » (titre et texte, sans casse)")
  check((await res.nth(0).locator("small").textContent()) === "Dans le titre", "ordi : la trouvaille par le titre passe devant")
  check((await res.nth(1).locator("mark").textContent()) === "INSA", "ordi : le terme est surligné dans le message cité")
  check((await res.nth(0).getAttribute("class")) === "actif", "ordi : le premier résultat est sélectionné")
  await champ.press("ArrowDown")
  check((await res.nth(1).getAttribute("class")) === "actif" && !(await res.nth(0).getAttribute("class")), "ordi : flèche bas déplace la sélection")
  const v1 = await axe(p)
  check(v1.length === 0, `ordi : axe, recherche ouverte : ${v1.length ? v1.join(" | ") : "0 violation"}`)
  await champ.fill("médecine")
  check((await barre.locator(".res-lib").textContent()) === "AUCUNE QUESTION" && (await res.count()) === 0, "ordi : terme absent, aucun résultat")
  await champ.press("Escape")
  check((await barre.locator(".hist a").count()) === 3 && (await barre.locator(".cherche-hist").count()) === 0, "ordi : Échap ferme la recherche et rend l'historique")
  await barre.getByRole("button", { name: "Rechercher dans vos questions" }).click()
  await champ.fill("Toulouse")
  await champ.press("Enter")
  await p.waitForURL(BASE + "/conversation/toulouse", { timeout: 10000 }).catch(() => {})
  check(p.url() === BASE + "/conversation/toulouse", `ordi : Entrée ouvre la conversation trouvée (${p.url()})`)

  await p.goto(BASE + "/questions")
  await p.waitForURL(BASE + "/", { timeout: 5000 }).catch(() => {})
  check(p.url() === BASE + "/", `ordi : /questions renvoie à l'accueil (${p.url()})`)
  check(s.consoleErrors.length === 0, `ordi : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}
{
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  const p = s.page
  await titreSimule(p)
  await p.clock.setFixedTime(new Date("2027-06-15T12:00:00+02:00"))
  await p.goto(BASE + "/")
  await pret(p)
  await settle(p)
  const r = p.locator(".cq-ordi nav.raccourcis a")
  const liens = await r.evaluateAll((as) => as.map((a) => a.getAttribute("href")))
  check(JSON.stringify(liens) === JSON.stringify(["/mes-possibilites", "/echeances", "/rendez-vous"]), `ordi : sans date à venir, 3 raccourcis (${liens.join(", ")})`)
  check((await p.locator(".cq-ordi .frise").count()) === 0, "ordi : la frise est remplacée par les raccourcis")
  const v = await axe(p)
  check(v.length === 0, `ordi : axe, calendrier vide : ${v.length ? v.join(" | ") : "0 violation"}`)
  await s.close()
}

// ---- Téléphone : « Tout voir », page « Vos questions », rendez-vous, mouvement réduit ---------------------------
{
  const rdv = JSON.stringify({ date: "2027-02-18", libelle: "18 févr.", quoi: "Visio avec Ella", heure: "18:00", avec: "Ella" })
  const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, initStorage: { orientai_history_v2: HISTOIRE, clairiere_rendez_vous_v1: rdv } })
  const p = s.page
  await titreSimule(p)
  await p.clock.setFixedTime(new Date("2027-02-10T12:00:00+01:00"))
  await p.goto(BASE + "/")
  await pret(p)
  await settle(p)
  const tel = p.locator(".cq-tel")
  const carte = tel.locator('a[href="/rendez-vous"]').first()
  const texte = (await carte.textContent()).replace(/ /g, "␣")
  check(texte.includes("VOTRE RENDEZ-VOUS") && texte.includes("18 février, 18␣h␣00 : visio avec␣Ella"), `tél : carte du rendez-vous (« ${texte} »), heure 18:00 lue au format de l'atelier`)

  await tel.getByRole("button", { name: "Menu" }).click()
  await tel.locator('nav[aria-label="Menu"]').getByRole("link", { name: "Tout voir" }).click()
  await p.waitForURL(BASE + "/questions")
  await pret(p)
  await settle(p)
  check((await tel.locator(".res-carte").count()) === 3, "tél : « Tout voir » ouvre « Vos questions » avec les 3 questions")
  const v1 = await axe(p)
  check(v1.length === 0, `tél : axe sur « Vos questions » : ${v1.length ? v1.join(" | ") : "0 violation"}`)
  await tel.getByRole("searchbox").fill("INSA")
  check((await tel.locator(".res-carte").count()) === 2 && (await tel.getByRole("status").textContent()) === "2 QUESTIONS", "tél : la recherche filtre (2 QUESTIONS)")
  await tel.getByRole("button", { name: "Effacer la recherche" }).click()
  check((await tel.locator(".res-carte").count()) === 3 && (await tel.getByRole("searchbox").inputValue()) === "", "tél : « Effacer la recherche » rend toutes les questions")
  check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}
// Page sous le menu (retour de Matteo du 16/10, ordre 2026-10-16-2115) : elle ne recule plus, ni en mouvement normal ni
// en mouvement réduit ; elle reste en place, inerte, et le voile l'assombrit. Mesure au milieu de l'entrée ET à la fin :
// un recul animé passerait à la fin (animations sans fill) et se verrait au milieu.
for (const reduit of [false, true]) {
  const nom = reduit ? "mouvement réduit" : "mouvement normal"
  const s = await launchPage({ device: { width: 390, height: 844 }, reducedMotion: reduit ? "reduce" : "no-preference" })
  const p = s.page
  await titreSimule(p)
  await p.goto(BASE + "/")
  await pret(p)
  const page = p.locator(".cq-tel [data-page-tel]")
  const avant = await page.boundingBox()
  await p.locator(".cq-tel").getByRole("button", { name: "Menu" }).click()
  await p.waitForTimeout(120)
  const milieu = await page.evaluate((d) => ({ t: getComputedStyle(d).transform, anims: d.getAnimations().length }))
  await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  const fin = await page.evaluate((d) => ({ t: getComputedStyle(d).transform, inert: d.inert }))
  const apres = await page.boundingBox()
  check(milieu.t === "none" && milieu.anims === 0, `tél, ${nom} : la page ne bouge pas pendant l'entrée du menu (transform ${milieu.t}, ${milieu.anims} animation)`)
  check(fin.t === "none" && JSON.stringify(avant) === JSON.stringify(apres), `tél, ${nom} : la page reste en place, menu ouvert (${JSON.stringify(apres)})`)
  check(fin.inert, `tél, ${nom} : la page est inerte sous le menu`)
  const voile = await p.getByRole("button", { name: "Fermer le menu" }).evaluate((v) => getComputedStyle(v).backgroundColor)
  check(voile === "rgba(15, 31, 22, 0.42)", `tél, ${nom} : le voile assombrit la page (${voile})`)
  check(await p.locator('.cq-tel nav[aria-label="Menu"]').isVisible(), `tél, ${nom} : le menu s'ouvre`)
  await s.close()
}

done()
