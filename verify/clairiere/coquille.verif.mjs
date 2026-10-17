/**
 * Lot 0 de la refonte Clairière : interactions de la coquille et de l'accueil (verify-kit, étape 2).
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/coquille.verif.mjs
 *
 * Le moteur n'est jamais appelé : /api/v1/ask/stream est intercepté (trames au format v2, M v2.py:466-556).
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
const flux = (texte) =>
  [
    { type: "sources", sources: [] },
    { type: "token", content: texte },
    { type: "done", latency_ms: 1, conversation_id: "x", version: "v2l", secours: "aucun", court_circuit: false, aide: null },
  ]
    .map((e) => `data: ${JSON.stringify(e)}\n\n`)
    .join("")
const pret = (page) => page.waitForSelector('html[data-coquille="prete"]')
// Titre court des conversations (route /api/v1/titre, Q17) : simulé, jamais d'appel réel au modèle depuis un harnais.
const titreSimule = (page) => page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))

// ---- Ordinateur, 1280 x 860 -------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  const p = s.page
  await titreSimule(p)
  await p.route("**/api/v1/ask/stream", (r) => r.fulfill({ status: 200, contentType: "text/event-stream", body: flux("Réponse de test.") }))
  await p.goto(BASE + "/")
  await pret(p)
  await settle(p)
  const ordi = p.locator(".cq-ordi")
  check(await ordi.isVisible(), "ordi : la mise en page ordinateur est visible à 1280 px")
  check(!(await p.locator(".cq-tel").isVisible()), "ordi : la mise en page téléphone est masquée")
  check((await p.title()) === "Clairière", `ordi : titre du document « ${await p.title()} »`)
  check(await ordi.locator('nav[aria-label="Navigation principale"]').isVisible(), "ordi : barre latérale présente")
  const v1 = await axe(p)
  check(v1.length === 0, `ordi : axe sur l'accueil : ${v1.length ? v1.join(" | ") : "0 violation"}`)

  await ordi.getByRole("button", { name: "Replier le menu" }).click()
  // Repli par une transition de vue depuis l'étape 2b : l'état se lit à la fin de la scène « barre ».
  await p.waitForSelector("html:not([data-scene-barre])", { state: "attached" })
  check(!(await ordi.locator('nav[aria-label="Navigation principale"]').isVisible()), "ordi : « Replier le menu » masque la barre (écran 1.2)")
  check(Number((await ordi.locator("h1.salut").evaluate((h) => getComputedStyle(h).fontSize)).replace("px", "")) === 62, "ordi : salutation à 62 px barre repliée")
  await ordi.getByRole("button", { name: "Afficher le menu" }).click()
  await p.waitForSelector("html:not([data-scene-barre])", { state: "attached" })
  check(await ordi.locator('nav[aria-label="Navigation principale"]').isVisible(), "ordi : « Afficher le menu » la rétablit")

  await ordi.getByRole("link", { name: "Devenir kiné : le parcours" }).click()
  check((await ordi.getByLabel("Votre question").inputValue()) === "Devenir kiné : le parcours", "ordi : une suggestion remplit le champ")
  check(p.url() === BASE + "/", "ordi : la suggestion ne recharge pas la page")

  await ordi.getByLabel("Votre question").fill("Quelles licences d'informatique près de Lyon ?")
  await ordi.getByRole("button", { name: "Envoyer" }).click()
  // Lot 1b : la conversation s'ouvre sur sa page ; titre neutre pendant le tour, titre de la question ensuite.
  await p.waitForURL(/\/conversation\/[0-9a-f-]{36}$/, { timeout: 15000 })
  await p.locator(".cq-ordi .essentiel").getByText("Réponse de test.").waitFor({ timeout: 15000 })
  check(/\/conversation\//.test(p.url()), "ordi : la question ouvre la page de sa conversation")
  await p.locator(".cq-ordi .lecture-tete h2").getByText("Titre simulé").waitFor({ timeout: 10000 }).catch(() => {})
  check((await p.locator(".cq-ordi .lecture-tete h2").textContent()) === "Titre simulé", "ordi : après la réponse, le titre court rendu par le relais (simulé)")
  check(await p.locator(".cq-ordi .claire .essentiel").count() === 1, "ordi : la réponse est rendue une seule fois")
  check(await p.locator('nav[aria-label="Navigation principale"] .hist a').count() === 1, "ordi : la question apparaît dans « Vos questions »")
  const v2 = await axe(p)
  check(v2.length === 0, `ordi : axe sur la conversation : ${v2.length ? v2.join(" | ") : "0 violation"}`)

  await p.getByRole("link", { name: "Nouvelle question" }).click()
  await p.locator(".cq-ordi h1.salut").waitFor()
  check(await p.locator(".cq-ordi h1.salut").isVisible(), "ordi : « Nouvelle question » ramène l'accueil")

  // Mes possibilités est une page Clairière depuis le lot 2 (16/10) : titre de la page, plus l'ancienne coquille.
  {
    const r = await p.goto(BASE + "/mes-possibilites")
    await pret(p)
    await settle(p)
    const h1 = await p.locator(".cq-ordi h1#poss-titre").textContent()
    check(r.status() === 200 && h1 === "Mes possibilités", `ordi : /mes-possibilites (${r.status()}) dans la coquille, titre « ${h1} »`)
  }
  for (const [route, titre] of [["/accessibilite", "Déclaration d'accessibilité"]]) {
    const r = await p.goto(BASE + route)
    await pret(p)
    await settle(p)
    const h2 = await p.locator(".cq-u .lecture-tete h2").first().textContent()
    check(r.status() === 200 && (h2 || "").startsWith(titre.slice(0, 12)), `ordi : ${route} (${r.status()}) dans la coquille, titre « ${h2} »`)
  }
  const actif = await (await p.goto(BASE + "/mes-possibilites"), p.locator('.nav a[aria-current="page"]').textContent())
  check((actif || "").startsWith("Mes possibilités"), "ordi : le lien de la page courante est marqué actif")
  check(s.consoleErrors.length === 0, `ordi : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

// ---- Téléphone, 390 x 844 ---------------------------------------------------------------------------------
{
  const histoire = { version: 2, conversations: ["Licence ou BUT info à Toulouse ?", "Combien coûte une année à l'INSA ?", "Devenir kiné : le parcours"].map((t, i) => ({ id: `c${i}`, title: t, messages: [], createdAt: "2027-01-15T10:00:00.000Z", updatedAt: "2027-01-15T10:00:00.000Z" })) }
  const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, initStorage: { orientai_history_v2: JSON.stringify(histoire) } })
  const p = s.page
  await titreSimule(p)
  await p.goto(BASE + "/")
  await pret(p)
  await settle(p)
  const tel = p.locator(".cq-tel")
  check(await tel.isVisible() && !(await p.locator(".cq-ordi").isVisible()), "tél : seule la mise en page téléphone est visible à 390 px")
  const v1 = await axe(p)
  check(v1.length === 0, `tél : axe sur l'accueil : ${v1.length ? v1.join(" | ") : "0 violation"}`)

  await tel.getByRole("button", { name: "Menu" }).click()
  const menu = tel.locator('nav[aria-label="Menu"]')
  await menu.waitFor()
  check(await menu.evaluate((n) => n.contains(document.activeElement)), "tél : à l'ouverture, le focus entre dans le menu")
  check(await tel.locator(":scope > div").first().evaluate((d) => d.inert === true && d.getAttribute("aria-hidden") === "true"), "tél : la page derrière est inerte et masquée aux lecteurs d'écran")
  const v2 = await axe(p)
  check(v2.length === 0, `tél : axe menu ouvert : ${v2.length ? v2.join(" | ") : "0 violation"}`)

  const rangee = menu.locator('[role="list"]')
  const avant = await rangee.evaluate((r) => r.scrollLeft)
  const b = await rangee.boundingBox()
  await p.mouse.move(b.x + b.width - 40, b.y + 40)
  await p.mouse.down()
  await p.mouse.move(b.x + 40, b.y + 40, { steps: 8 })
  await p.mouse.up()
  const apres = await rangee.evaluate((r) => r.scrollLeft)
  check(apres > avant, `tél : la rangée « Vos questions » glisse (scrollLeft ${avant} -> ${apres})`)
  check(p.url() === BASE + "/", "tél : un glissement n'ouvre pas la carte sous le doigt")

  // Sortie animée en 240 ms (charte du mouvement) : on attend le démontage, borné à 2 s.
  await p.keyboard.press("Escape")
  check(await menu.waitFor({ state: "detached", timeout: 2000 }).then(() => true, () => false), "tél : Échap ferme le menu")
  await tel.getByRole("button", { name: "Menu" }).click()
  await p.getByRole("button", { name: "Fermer le menu" }).click({ position: { x: 20, y: 20 } })
  check(await tel.locator('nav[aria-label="Menu"]').waitFor({ state: "detached", timeout: 2000 }).then(() => true, () => false), "tél : toucher la page derrière ferme le menu")

  await tel.getByRole("button", { name: "Menu" }).click()
  await tel.locator('nav[aria-label="Menu"]').getByRole("link", { name: /Mes possibilités/ }).click()
  await p.waitForURL(BASE + "/mes-possibilites")
  await pret(p)
  check(await p.locator(".cq-tel h1#poss-titre-tel").isVisible(), "tél : le menu mène à Mes possibilités, page Clairière depuis le lot 2")
  await p.goto(BASE + "/accessibilite")
  await pret(p)
  check(await p.locator(".cq-u-tete-tel h2").isVisible(), "tél : une page ancienne a son en-tête téléphone (menu + titre)")
  check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

done()
