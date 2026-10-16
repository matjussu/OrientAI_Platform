/**
 * Lot 3 de la refonte Clairière, sous-lot 3b : comportement de la page Réglages (verify-kit, étape 2).
 * La conformité au pixel est dans conformite.spec.mjs ; ici, ce que la personne fait sur la page.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/reglages.verif.mjs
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

// Toutes les clés de CLES_STOCKAGE (src/lib/clairiere/stockage.ts), lues dans le fichier pour ne pas les retaper.
const { readFileSync } = await import("node:fs")
const source = readFileSync(new URL("../../src/lib/clairiere/stockage.ts", import.meta.url), "utf8") + readFileSync(new URL("../../src/lib/clairiere/rendez-vous.ts", import.meta.url), "utf8")
const CLES = [...new Set([...source.matchAll(/"((?:orientai|clairiere)_[a-z0-9_]+_v\d+(?:_[a-z]+)?)"/g)].map((m) => m[1]))]
if (CLES.length < 7) throw new Error(`clés lues : ${CLES.length}, 7 attendues au moins`)

const t = "2027-02-10T10:00:00.000Z"
const STOCKAGE = {
  orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Matteo", audience: "lyceen" } }),
  orientai_history_v2: JSON.stringify({ version: 2, conversations: ["Licence ou BUT ?", "Coût d'une licence", "Prépa MPSI"].map((title, i) => ({ id: `c${i}`, title, messages: [], createdAt: t, updatedAt: t })) }),
  orientai_possibilites_v1: JSON.stringify({ version: 1, items: [0, 1].map((i) => ({ id: `x:${i}`, ajoute_le: t, maj_le: t, instantane: { nom: `F${i}`, espace: "psup" } })) }),
  orientai_calendar_completions_v1: JSON.stringify({ version: 1, completions: { "dse-2027": { completedAt: t } } }),
  clairiere_rendez_vous_v1: JSON.stringify({ date: "2027-02-18", libelle: "18 févr.", quoi: "Visio avec Ella", heure: "18 h 00", avec: "Ella" }),
  orientai_a11y_prefs_v1: JSON.stringify({ version: 2, dyslexiaMode: false, tailleTexte: "normal" }),
  orientai_possibilites_v1_illisible: "x",
  autre_site_garde: "garde",
}
const pret = (page, vue) => page.locator(`${vue} .regl-defile .donnees-r`).waitFor()
const lire = (page, cle) => page.evaluate((c) => localStorage.getItem(c), cle)

// ---- Ordinateur, 1280 x 860 -------------------------------------------------------------------------------
{
  // initStorage repose les clés à chaque chargement : on les pose une seule fois, à la main.
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  const p = s.page
  await p.goto(BASE + "/accessibilite")
  await p.evaluate((kv) => Object.entries(kv).forEach(([k, v]) => localStorage.setItem(k, v)), STOCKAGE)
  await p.goto(BASE + "/reglages")
  const o = p.locator(".cq-ordi")
  await pret(p, ".cq-ordi")
  await settle(p)
  check((await p.title()) === "Réglages - Clairière", `ordi : titre du document « ${await p.title()} »`)
  check((await o.getByRole("link", { name: "Réglages", exact: true }).getAttribute("aria-current")) === "page", "ordi : la roue de la carte de compte est active")
  const v = await axe(p)
  check(v.length === 0, `ordi : axe : ${v.length ? v.join(" | ") : "0 violation"}`)

  const champ = o.getByRole("textbox", { name: "Prénom" })
  check((await champ.inputValue()) === "Matteo", "ordi : le prénom enregistré est dans le champ")
  await champ.fill("")
  await champ.pressSequentially("Jean Pierre")
  check((await champ.inputValue()) === "Jean Pierre", "ordi : on peut taper un espace dans le prénom")
  check((await o.locator(".carte-compte b").textContent()) === "Jean Pierre", "ordi : la carte de compte suit le prénom")
  await o.getByRole("button", { name: "Retirer" }).click()
  check((await champ.inputValue()) === "" && (await o.locator(".carte-compte b").textContent()) === "Ajouter votre prénom", "ordi : « Retirer » efface le prénom")
  check((await lire(p, "orientai_profile_v1")) === null, "ordi : le prénom retiré quitte l'appareil")

  await o.getByRole("button", { name: "Très grand" }).click()
  check((await o.getByRole("button", { name: "Très grand" }).getAttribute("aria-pressed")) === "true", "ordi : « Très grand » est choisi")
  check((await p.evaluate(() => document.documentElement.dataset.tailleTexte)) === "tres-grand", "ordi : la taille est posée sur la page (lue par la conversation, 9.3)")
  check(JSON.parse(await lire(p, "orientai_a11y_prefs_v1")).tailleTexte === "tres-grand", "ordi : la taille est gardée sur l'appareil")
  // 9.3 de bout en bout (sous-lot 3d) : la conversation lit le réglage choisi ici, et le rend quand on revient à Normal.
  const lectureConv = async () => {
    await p.goto(BASE + "/conversation/c0")
    await p.locator(".cq-ordi section.lecture").waitFor()
    return p.locator(".cq-ordi section.lecture").getAttribute("class")
  }
  check((await lectureConv()) === "lecture tg-o", "ordi : « Très grand » agrandit la conversation (classe tg-o de l'atelier)")
  await p.goto(BASE + "/reglages")
  await pret(p, ".cq-ordi")
  await o.getByRole("button", { name: "Normal" }).click()
  check((await lectureConv()) === "lecture", "ordi : revenu à « Normal », la conversation reprend sa taille")
  await p.goto(BASE + "/reglages")
  await pret(p, ".cq-ordi")
  await settle(p)

  const police = (sel) => o.locator(sel).first().evaluate((el) => getComputedStyle(el).fontFamily)
  check((await police(".regl-ligne b")).startsWith("\"Atkinson"), "ordi : police de l'atelier par défaut")
  await o.getByRole("switch", { name: "Police adaptée à la dyslexie" }).click()
  check((await o.getByRole("switch", { name: "Police adaptée à la dyslexie" }).getAttribute("aria-checked")) === "true", "ordi : l'interrupteur dyslexie est activé")
  check((await police(".regl-ligne b")).startsWith("OpenDyslexic") && (await police(".nav a")).startsWith("OpenDyslexic"), "ordi : la police dyslexie s'applique au contenu ET à la barre latérale (styles en ligne compris)")
  await o.getByRole("switch", { name: "Police adaptée à la dyslexie" }).click()
  check((await police(".nav a")).startsWith("\"Atkinson"), "ordi : désactivée, la police de l'atelier revient")

  // Tout effacer : la confirmation d'abord (texte avec les vrais comptes), Échap, puis l'effacement réel.
  await o.getByRole("button", { name: "Tout effacer sur cet appareil" }).click()
  const boite = p.getByRole("dialog")
  check((await boite.locator(".signal-sous").textContent()).startsWith("Vos 3 questions, vos 2 possibilités sauvegardées"), "ordi : la confirmation compte les vraies questions et possibilités")
  check(await p.evaluate(() => document.activeElement?.textContent === "Annuler"), "ordi : le focus est sur « Annuler » à l'ouverture")
  // axe confirmation OUVERTE : avant le 16/10 il ne tournait que page fermée, et ne voyait pas l'aside au rôle interdit.
  const vc = await axe(p)
  check(vc.length === 0, `ordi : axe, confirmation ouverte : ${vc.length ? vc.join(" | ") : "0 violation"}`)
  await p.keyboard.press("Tab")
  await p.keyboard.press("Tab")
  check(await p.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null), "ordi : Tab reste dans la confirmation")
  await p.keyboard.press("Escape")
  check((await boite.count()) === 0, "ordi : Échap ferme la confirmation sans rien effacer")
  check((await lire(p, "orientai_history_v2")) !== null, "ordi : rien n'est effacé après Annuler ou Échap")

  // « Effacer l'historique » : confirmation de 8 s avec Annuler (Matteo 12752).
  const nbHist = async () => JSON.parse(await lire(p, "orientai_history_v2")).conversations.length
  await o.getByRole("button", { name: "Effacer l'historique des questions" }).click()
  await o.locator(".side-vide").waitFor()
  check((await nbHist()) === 0 && (await lire(p, "orientai_possibilites_v1")) !== null, "ordi : « Effacer l'historique » vide les questions seulement")
  check((await o.locator(".toast").textContent()).startsWith("Historique effacé."), "ordi : confirmation « Historique effacé. » avec Annuler")
  await o.locator(".toast").getByRole("button", { name: "Annuler" }).click()
  await o.locator('nav[aria-label="Navigation principale"] .hist a').first().waitFor()
  check((await nbHist()) === 3 && (await o.locator('nav[aria-label="Navigation principale"] .hist a').count()) === 3, "ordi : Annuler remet les 3 questions (stockage et barre latérale)")
  check((await o.locator(".toast").count()) === 0, "ordi : la confirmation se ferme après Annuler")
  await o.getByRole("button", { name: "Effacer l'historique des questions" }).click()
  await o.locator(".toast").waitFor()
  await p.waitForTimeout(8500)
  check((await o.locator(".toast").count()) === 0 && (await nbHist()) === 0, "ordi : sans Annuler, la confirmation disparaît après 8 s et l'historique reste effacé")

  // Instantané du stockage au moment où la page part (beforeunload), gardé en sessionStorage à travers le
  // rechargement : prouve que rien n'est réécrit depuis la mémoire entre l'effacement et le départ.
  await p.evaluate(() => addEventListener("beforeunload", () => sessionStorage.setItem("verif_depart", JSON.stringify(Object.keys(localStorage)))))
  await o.getByRole("button", { name: "Tout effacer sur cet appareil" }).click()
  await Promise.all([p.waitForURL(BASE + "/reglages"), p.waitForEvent("load"), p.getByRole("dialog").getByRole("button", { name: "Tout effacer" }).click()])
  await pret(p, ".cq-ordi")
  const depart = JSON.parse((await p.evaluate(() => sessionStorage.getItem("verif_depart"))) ?? "null")
  check(Array.isArray(depart) && depart.includes("autre_site_garde") && CLES.every((c) => !depart.includes(c)), `ordi : au départ de la page, les ${CLES.length} clés du site sont retirées (instantané : ${depart})`)
  // Au rechargement, deux contextes réécrivent leur état vide au montage (completions-context, conversations-context) :
  // la clé peut revenir, mais vide.
  const apres = await p.evaluate((cles) => Object.fromEntries(cles.map((c) => [c, localStorage.getItem(c)]).filter(([, v]) => v !== null)), CLES)
  const vide = (c, v) => (c === "orientai_history_v2" ? JSON.parse(v).conversations.length === 0 : c === "orientai_calendar_completions_v1" ? Object.keys(JSON.parse(v).completions).length === 0 : false)
  const pleines = Object.entries(apres).filter(([c, v]) => !vide(c, v)).map(([c]) => c)
  check(pleines.length === 0, `ordi : après rechargement, aucune donnée ne revient (clés réécrites vides au montage : ${Object.keys(apres).join(", ") || "aucune"})${pleines.length ? " ; PLEINES : " + pleines.join(", ") : ""}`)
  check((await lire(p, "autre_site_garde")) === "garde", "ordi : une clé qui n'est pas au site est laissée")
  check((await o.getByRole("textbox", { name: "Prénom" }).inputValue()) === "" && (await o.locator(".carte-compte b").textContent()) === "Ajouter votre prénom", "ordi : après rechargement, plus de prénom")
  check(s.consoleErrors.length === 0, `ordi : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

// ---- Téléphone, 390 x 844 ---------------------------------------------------------------------------------
{
  const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, initStorage: { orientai_profile_v1: STOCKAGE.orientai_profile_v1, orientai_history_v2: STOCKAGE.orientai_history_v2 } })
  const p = s.page
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  const t = p.locator(".cq-tel")
  await t.getByRole("button", { name: "Menu" }).click()
  await t.locator('nav[aria-label="Menu"]').getByRole("link", { name: "Réglages", exact: true }).click()
  await p.waitForURL(BASE + "/reglages")
  await pret(p, ".cq-tel")
  await settle(p)
  check(true, "tél : la roue du menu mène à /reglages")
  const v = await axe(p)
  check(v.length === 0, `tél : axe : ${v.length ? v.join(" | ") : "0 violation"}`)
  const d = t.locator(".regl-defile")
  check(await d.evaluate((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === "auto"), "tél : la page défile nativement")
  await d.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await t.getByRole("button", { name: "Tout effacer sur cet appareil" }).click()
  const feuille = p.getByRole("dialog")
  check((await feuille.boundingBox()).y + (await feuille.boundingBox()).height <= 844 - 8 + 0.5, "tél : la confirmation est une feuille du bas")
  const vf = await axe(p)
  check(vf.length === 0, `tél : axe, feuille ouverte : ${vf.length ? vf.join(" | ") : "0 violation"}`)
  await p.locator(".cq-tel .voile").click({ position: { x: 20, y: 20 } })
  check((await feuille.count()) === 0, "tél : toucher le voile ferme la feuille")
  check((await p.evaluate(() => localStorage.getItem("orientai_history_v2"))) !== null, "tél : rien n'est effacé en fermant la feuille")
  check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
  await s.close()
}

done()
