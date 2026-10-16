/**
 * Lot 2 de la refonte Clairière : comportement de Mes possibilités (verify-kit, étape 2). La conformité au pixel des
 * écrans 5.1 à 5.3 est dans conformite.spec.mjs ; ici, ce que la personne fait sur la page, et les états que l'atelier
 * ne dessine pas (familles neuves, formation sans durée, plusieurs couloirs).
 *
 * La route des fiches est servie vide (aucun appel au moteur) : la page garde ses instantanés.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/possibilites.verif.mjs
 */
import { createRequire } from "node:module"

import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const { check, done } = makeCheck()

const axe = async (page) => {
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
}

const t = "2027-02-10T10:00:00.000Z"
const f = (id, i) => ({ id, ajoute_le: t, maj_le: t, instantane: { espace: "psup", ...i } })
const LICENCE = f("psup:4188", { nom: "Licence Informatique", etablissement: "Université Toulouse III", commune: "Toulouse", type: "licence", type_libelle: "Licence", domaine: "informatique", places: { valeur: 294, session: "2025" }, taux_acces: { valeur: 45, session: "2025" } })
const BTS = f("psup:33495", { nom: "BTS Services informatiques aux organisations", etablissement: "EPSI", commune: "Lille", type: "bts", type_libelle: "BTS (brevet de technicien supérieur)", domaine: "informatique", places: { valeur: 30, session: "2025" } })
const PASS = f("psup:27163", { nom: "PASS", etablissement: "Université de Lille", commune: "Lille", type: "pass", type_libelle: "PASS (parcours d'accès spécifique santé)", domaine: "sante", places: { valeur: 1200, session: "2025" }, taux_acces: { valeur: 18, session: "2025" } })
const AUTRE = f("psup:42622", { nom: "Certificat de spécialisation Cybersécurité", etablissement: "Lycée Chevalier Saint-Georges", commune: null, type: "autre", type_libelle: "Cybersécurité", domaine: null })
const RICHE = [LICENCE, BTS, PASS, AUTRE]

const stockage = (items) => ({
  orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Matteo", audience: "lyceen" } }),
  orientai_history_v2: JSON.stringify({ version: 2, conversations: [{ id: "c0", title: "Informatique après le bac", messages: [], createdAt: t, updatedAt: t }] }),
  orientai_possibilites_v1: JSON.stringify({ version: 1, items }),
})

async function ouvrirPage(s, items, vue) {
  const p = s.page
  await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
  await p.goto(BASE + "/accessibilite")
  await p.evaluate((kv) => { localStorage.clear(); Object.entries(kv).forEach(([k, v]) => localStorage.setItem(k, v)) }, stockage(items))
  await p.goto(BASE + "/mes-possibilites")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(`${vue} .poss-defile > *:nth-child(2)`).waitFor()
  await settle(p)
  return p
}
const items = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("orientai_possibilites_v1")).items.map((i) => i.id))

// ---- Ordinateur, 1280 x 860 -------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  let p = await ouvrirPage(s, [], ".cq-ordi")
  const o = p.locator(".cq-ordi")
  check((await p.title()) === "Mes possibilités - Clairière", `ordi : titre du document « ${await p.title()} »`)
  check((await o.locator('nav[aria-label="Navigation principale"] a', { hasText: "Mes possibilités" }).getAttribute("aria-current")) === "page", "ordi : « Mes possibilités » est actif dans la barre latérale")
  // Page vide (5.2) : carrousel décoratif animé sans mouvement réduit, caché aux lecteurs d'écran ; bouton vers l'accueil.
  check((await o.locator(".carrousel").getAttribute("aria-hidden")) === "true", "ordi, vide : le carrousel est caché aux lecteurs d'écran")
  check((await o.locator(".carrousel .mini-carte").first().evaluate((e) => getComputedStyle(e).animationName)) === "carte-defile", "ordi, vide : sans mouvement réduit, le carrousel défile")
  check((await o.getByRole("link", { name: "Poser une question à Claire" }).getAttribute("href")) === "/", "ordi, vide : « Poser une question à Claire » mène à l'accueil")
  // axe en mouvement réduit : cartes à pleine opacité. En mouvement libre, axe lit le contraste d'une carte en plein
  // fondu (l'atelier lui-même : color-contrast 2, mesuré le 16/10), sur un élément aria-hidden.
  await p.emulateMedia({ reducedMotion: "reduce" })
  check((await o.locator(".carrousel .mini-carte").first().evaluate((e) => getComputedStyle(e).opacity)) === "1", "ordi, vide : en mouvement réduit, la première carte est posée à pleine opacité")
  let v = await axe(p)
  check(v.length === 0, `ordi, vide (mouvement réduit) : axe : ${v.length ? v.join(" | ") : "0 violation"}`)
  await p.emulateMedia({ reducedMotion: "no-preference" })

  // Une formation (5.3) : l'invitation porte la question construite.
  p = await ouvrirPage(s, [LICENCE], ".cq-ordi")
  const q = "Quelles autres formations en informatique près de Toulouse ?"
  // Typographie française (Jarvis 16/10) : insécables avant « : » et « ? », et à l'intérieur des guillemets ; écrites ici en
  // clair, pas par la fonction du site, pour que le contrôle ne se vérifie pas lui-même.
  const N = "\u00a0"
  const attendu = `Pour voir d'autres voies, demandez à Claire, par exemple${N}: «${N}Quelles autres formations en informatique près de Toulouse${N}?${N}»`
  check((await o.locator(".astuce p").textContent()) === attendu, "ordi, une : texte de l'invitation, insécables comprises")
  check((await o.getByRole("link", { name: "Demander à Claire" }).getAttribute("href")) === `/?question=${encodeURIComponent(q)}`, "ordi, une : « Demander à Claire » pose la question à l'accueil")

  // Plusieurs familles et couloirs (états que l'atelier ne dessine pas).
  p = await ouvrirPage(s, RICHE, ".cq-ordi")
  check(JSON.stringify(await o.locator(".frise-dom").allTextContents()) === JSON.stringify(["INFORMATIQUE", "SANTÉ", "DOMAINE NON PRÉCISÉ"]), `ordi : couloirs ${JSON.stringify(await o.locator(".frise-dom").allTextContents())}`)
  const classes = await o.locator(".frise-p button.barre").evaluateAll((l) => l.map((e) => e.className))
  check(JSON.stringify(classes) === JSON.stringify(["barre licence", "barre but", "barre sante", "barre autre"]), `ordi : familles des barres ${JSON.stringify(classes)}`)
  const fonds = await o.locator(".frise-p button.barre").evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundColor))
  check(fonds[2] === "rgb(204, 227, 242)" && fonds[3] === "rgb(255, 255, 255)", `ordi : teintes santé et autre appliquées (${fonds[2]}, ${fonds[3]})`)
  const leg = await o.locator(".legende-p > span").allTextContents()
  check(JSON.stringify(leg.slice(0, 5)) === JSON.stringify(["Licence", "BUT, BTS", "École d'ingénieurs", "PASS", "Autre"]), `ordi : légende ${JSON.stringify(leg)}`)
  check((await o.locator(".frise-p button.barre.autre").textContent()).includes("Durée non précisée dans nos données"), "ordi : la formation sans durée le dit, sans barre d'années")
  check((await o.locator(".frise-p button.barre.autre").evaluate((e) => getComputedStyle(e).gridColumn)) === "2 / 8", "ordi : la formation sans durée occupe toute la largeur (aucune année laissée entendre)")
  check((await o.getByRole("list", { name: "Formations sauvegardées, rangées par année d'études" }).getByRole("listitem").count()) === 4, "ordi : une entrée de liste par formation")
  // Barre d'un an (PASS) : le nom seul dans la barre, le lieu et les chiffres sur une ligne sous elle (Matteo 12823).
  const pass = o.locator(".frise-p button.barre.sante")
  check((await pass.locator("span").count()) === 0 && (await pass.textContent()) === "PASS", "ordi, un an : la barre ne porte que le nom")
  const sous = o.locator(".frise-p span", { hasText: "Université de Lille, Lille · 1\u202F200 places · 18 % ont reçu une proposition" })
  check((await sous.count()) === 1 && (await sous.evaluate((e) => getComputedStyle(e).gridColumn)) === "2 / 8", "ordi, un an : lieu et chiffres sur une ligne, sur toute la largeur du couloir")
  check((await sous.evaluate((e) => e.getBoundingClientRect().height)) < 20, "ordi, un an : la ligne tient sur une ligne")

  // Ouvrir la fiche (2.4, colonne à droite de la frise, état sans maquette) : la barre latérale se cache, le focus va à la
  // fiche, Échap la ferme, le focus revient à la barre de la frise et la barre latérale revient.
  const barre = o.locator(".frise-p button.barre.sante")
  const nav = o.locator('nav[aria-label="Navigation principale"]')
  await barre.click()
  const fiche = o.locator("aside.fiche")
  await fiche.waitFor()
  check((await fiche.textContent()).includes("PASS"), "ordi : toucher la barre ouvre la fiche de la formation")
  check((await nav.count()) === 0, "ordi : la barre latérale se cache pendant que la fiche est ouverte")
  check(await fiche.evaluate((e) => e.contains(document.activeElement)), "ordi : le focus va à la fiche")
  check((await fiche.evaluate((e) => e.getBoundingClientRect().width)) === 440, "ordi : la fiche est une colonne de 440 px")
  await p.keyboard.press("Escape")
  await fiche.waitFor({ state: "detached" })
  await p.waitForFunction(() => document.activeElement?.matches(".frise-p button.barre.sante"))
  check(await barre.evaluate((e) => e === document.activeElement), "ordi : Échap ferme la fiche, le focus revient à la barre")
  check((await nav.count()) === 1, "ordi : la barre latérale revient à la fermeture")

  v = await axe(p)
  check(v.length === 0, `ordi, quatre familles : axe : ${v.length ? v.join(" | ") : "0 violation"}`)
  // Témoin : le balisage de l'atelier rejoué dans la page (role=listitem sur la barre, plus sur l'enveloppe) doit faire
  // rougir axe, sinon le vert ci-dessus ne prouve rien sur la liste.
  await p.evaluate(() => document.querySelectorAll('.cq-ordi .frise-p > [role="listitem"]').forEach((d) => { d.removeAttribute("role"); d.querySelector("button.barre").setAttribute("role", "listitem") }))
  const vt = await axe(p)
  check(vt.some((x) => x.startsWith("aria-allowed-role")), `ordi, témoin balisage de l'atelier : axe rougit (${vt.join(" | ") || "rien"})`)
  p = await ouvrirPage(s, RICHE, ".cq-ordi")

  // Retirer.
  await o.getByRole("button", { name: "Retirer BTS Services informatiques aux organisations, EPSI, Lille" }).click()
  await o.locator(".frise-p button.barre.but").waitFor({ state: "detached" })
  check(JSON.stringify(await items(p)) === JSON.stringify(["psup:4188", "psup:27163", "psup:42622"]), "ordi : la croix retire la formation du stockage")
  check((await o.locator(".nav .compte").textContent()) === "3", "ordi : le compteur de la barre latérale suit")
  check(!(await o.locator(".legende-p").textContent()).includes("BTS"), "ordi : la légende ne nomme plus un type retiré")
  // Confirmation du retrait : celle d'Échéances, aux couleurs de Clairière (Matteo 12823), plus l'ancien sonner.
  const toast = o.locator(".toast")
  check((await toast.textContent()).startsWith("Retirée de Mes possibilités.") && (await toast.evaluate((e) => getComputedStyle(e).backgroundColor)) === "rgb(31, 61, 43)", "ordi : « Retirée de Mes possibilités. » dans le toast de Clairière")
  check((await p.locator("[data-sonner-toast]").count()) === 0, "ordi : plus de toast sonner au retrait")
  await toast.getByRole("button", { name: "Annuler" }).click()
  await o.locator(".frise-p button.barre.but").waitFor()
  check(JSON.stringify(await items(p)) === JSON.stringify(["psup:4188", "psup:33495", "psup:27163", "psup:42622"]), "ordi : Annuler remet la formation à sa place")
  check((await o.locator(".toast").count()) === 0, "ordi : la confirmation se ferme après Annuler")
  await o.getByRole("button", { name: "Retirer BTS Services informatiques aux organisations, EPSI, Lille" }).click()
  await o.locator(".toast").waitFor()
  await p.waitForTimeout(8500)
  check((await o.locator(".toast").count()) === 0 && !(await items(p)).includes("psup:33495"), "ordi : sans Annuler, la confirmation part après 8 s et la formation reste retirée")
  check(s.consoleErrors.length === 0, `ordi : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

// ---- Téléphone, 390 x 844 ---------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true })
  const p = await ouvrirPage(s, RICHE, ".cq-tel")
  const tl = p.locator(".cq-tel")
  check((await tl.locator(".ligne-p").count()) === 4, "tél : une ligne par formation")
  const pistes = await tl.locator(".piste").evaluateAll((l) => l.map((e) => e.getAttribute("aria-label")))
  check(JSON.stringify(pistes) === JSON.stringify(["3 ans, puis Master", "2 ans, puis BUT en 3e année, licence professionnelle ou prépa ATS", "1 an, puis 2e année d'études de santé, ou L2 en LAS"]), `tél : pistes ${JSON.stringify(pistes)}`)
  check((await tl.locator(".piste .plein.sante").count()) === 1 && (await tl.locator(".piste .plein.but").count()) === 2, "tél : cases pleines dans la teinte de la famille")
  const d = tl.locator(".poss-defile")
  check(await d.evaluate((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === "auto"), "tél : la page défile nativement")
  const v = await axe(p)
  check(v.length === 0, `tél : axe : ${v.length ? v.join(" | ") : "0 violation"}`)
  await tl.getByRole("button", { name: "Retirer PASS, Université de Lille, Lille" }).click()
  await tl.locator(".piste .plein.sante").waitFor({ state: "detached" })
  check(JSON.stringify(await items(p)) === JSON.stringify(["psup:4188", "psup:33495", "psup:42622"]), "tél : la croix retire la formation du stockage")
  check((await p.locator(".cq-tel ~ * .toast, .toast").first().textContent()).startsWith("Retirée de Mes possibilités.") && (await p.locator("[data-sonner-toast]").count()) === 0, "tél : confirmation de Clairière, pas de sonner")
  await tl.locator(".ligne-p").first().getByRole("button").first().click()
  await p.getByRole("dialog").waitFor()
  check(true, "tél : toucher une ligne ouvre la fiche")
  check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

done()
