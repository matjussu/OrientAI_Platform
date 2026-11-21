/**
 * V3b, front (B536) : les fiches d'école privée s'affichent avec leur section « L'ÉCOLE ET SON DIPLÔME ». Données : sorties
 * RÉELLES du back (src/lib/api/__fixtures__/*_ecole_v3b.json, OrientIA docs/catalogue/v3b/front/fixtures_front_v3b.py,
 * base finale du 19/11), jamais retapées.
 *
 * Ordinateur 1280 x 800 et téléphone 390 x 844, Chromium seulement (WebKit fige WSL sur cette machine, 17/10) :
 * - conversation : la trame porte 3 blocs (Parcoursup, université, école) ; 5 cartes ; celle de l'école neuve dit
 *   « Voir sa fiche Onisep » ; ordinateur : étiquette du type d'école ;
 * - fiche neuve d'école (ESSEC, programme grande école) : bouton « Voir sur l'Onisep » (téléphone : « Onisep ») vers la page
 *   exacte ; section « L'ÉCOLE ET SON DIPLÔME » avec toutes les lignes du back ; aucune rubrique nationale ;
 * - fiche Parcoursup enrichie (bachelor de l'ESSEC) : bouton Parcoursup gardé, la section en plus ;
 * - fiche d'apprentissage gratuite (R2) : la ligne du prix dit « gratuit pour l'apprenti » avant tout montant ;
 * - fiches de Dauphine (site et Parcoursup), sans couche 1 : aucune section d'école, la section d'université comme dans la donnée ;
 * - B592 (recette du 20/11) : sur une fiche qui porte une section d'école (devenir donné ou non), aucune ligne « Pas encore
 *   de chiffres d'insertion » ni bloc « Après » vide ; sur une fiche sans section d'école, la ligne reste. Attendu lu dans la
 *   donnée (`selon_ecole` de la fixture), jamais tapé par fiche ; capture du bas de chaque fiche (CAPTURES), là où est le bloc ;
 * - 0 erreur de la page, 0 message d'erreur à la console ; le bouton du pied tient dans la fiche.
 * Levier VK_SANS_SELON_ECOLE=1 : la donnée perd `selon_ecole` ; le contrôle de la section doit ROUGIR (il lit la donnée).
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   [CAPTURES=dossier] node verify/ecole.verif.mjs
 */
import { mkdirSync, readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./clairiere/etats-lot1.mjs"
import { finAnimations } from "./clairiere/etats.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const CAPTURES = process.env.CAPTURES || null
const { check, done } = makeCheck()
const lire = (n) => JSON.parse(readFileSync(new URL(`../src/lib/api/__fixtures__/${n}`, import.meta.url), "utf8"))
const REPONSE = lire("fiches_ecole_v3b.json")
const TRAME = lire("trame_ecole_v3b.json")
delete REPONSE._origine
delete TRAME._origine
if (process.env.VK_SANS_SELON_ECOLE) for (const f of REPONSE.fiches) delete f.selon_ecole
const ESSEC_PGE = "univ:e503246ef39"
const BBA = "psup:26156"
const R2 = "psup_app:48138"
const DAUPHINE = "univ:df136697919"
const SANS = "psup:25821"
const fiche_ = (id) => lire("fiches_ecole_v3b.json").fiches.find((f) => f.id === id)
const TOKEN = "Voici des écoles et une licence pour comparer.\n\nSources :\n"
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...TRAME },
  { type: "token", content: TOKEN },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2w", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-ecole" },
]
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })

for (const [vue, taille] of [["ordi", { width: 1280, height: 800 }], ["tel", { width: 390, height: 844 }]]) {
  const s = await launchPage({ device: taille, hasTouch: vue === "tel", navigateur: "chromium" })
  const p = s.page
  const erreurs = []
  p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const erreursPage = []
  p.on("pageerror", (e) => erreursPage.push(String(e)))
  await fluxOuvert(p, TRAMES)
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Écoles de commerce" }) }))
  await p.route("**/api/v2/fiches**", (r) => {
    const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
    const fiches = REPONSE.fiches.filter((f) => ids.includes(f.id))
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)) }) })
  })
  const mise = vue === "ordi" ? ".cq-ordi" : ".cq-tel"
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(mise).getByLabel("Votre question").fill("Quelles écoles de commerce après le bac ?")
  await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  const cartes = p.locator(`${mise} a[href^="#fiche-"]`)
  await cartes.first().waitFor()
  await finAnimations(p)
  const ids = await cartes.evaluateAll((as) => as.map((a) => a.getAttribute("href").slice("#fiche-".length)))
  check(ids.length === 5 && ids.includes(ESSEC_PGE), `${vue} : 5 cartes, celle de l'école neuve comprise (${ids.join(", ")})`)
  const texteCarte = (id) => p.locator(`${mise} li.carte-f`, { has: p.locator(`a[href="#fiche-${id}"]`) }).innerText()
  const tPge = await texteCarte(ESSEC_PGE)
  check(/Voir sa fiche Onisep/.test(tPge), `${vue} : la carte de l'école neuve renvoie vers « sa fiche Onisep »`)
  if (vue === "ordi") check(/École de commerce|Grande école|École/.test(tPge), `ordi : étiquette du type d'école sur la carte (« ${tPge.split("\n").slice(0, 3).join(" | ")} »)`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/${vue}-cartes.png` })

  const fiche = p.locator(`${mise} .fiche`)
  const ouvrir = async (id) => {
    await p.locator(`${mise} a[href="#fiche-${id}"]`).click()
    await fiche.locator(".fiche-pied").waitFor()
    await finAnimations(p)
  }
  const section = () => fiche.locator('[data-section="selon-ecole"]')
  // B592 : le bloc « Après » suit la donnée d'origine (fixture relue, pas REPONSE que le levier modifie).
  const apresSuitLaDonnee = async (id, nom) => {
    const ecole = Boolean(fiche_(id).selon_ecole?.lignes?.length)
    const texte = await fiche.innerText()
    const vides = await fiche.locator(".f-vide").count()
    const titres = await fiche.locator(".f-section h4").allInnerTexts()
    if (ecole)
      check(vides === 0 && !texte.includes("Pas encore de chiffres") && !titres.some((t) => /^APRÈS/.test(t)),
        `${vue} : ${id}, fiche d'école : ni ligne d'absence ni bloc « Après » vide (lignes d'absence ${vides}, titres ${titres.join(" | ")})`)
    else
      check(vides === 1 && texte.includes("Pas encore de chiffres d'insertion pour cette formation."),
        `${vue} : ${id}, fiche sans section d'école : la ligne d'absence reste (${vides})`)
    if (CAPTURES) {
      await fiche.locator(".fiche-corps2").evaluate((el) => { el.scrollTop = el.scrollHeight })
      await finAnimations(p)
      await p.screenshot({ path: `${CAPTURES}/${vue}-${nom}-bas.png` })
      await fiche.locator(".fiche-corps2").evaluate((el) => { el.scrollTop = 0 })
    }
  }

  // Fiche neuve d'école.
  await ouvrir(ESSEC_PGE)
  const fPge = fiche_(ESSEC_PGE)
  const bouton = fiche.locator(".fiche-pied a.btn-f")
  const attendu = vue === "ordi" ? "Voir sur l'Onisep" : "Onisep"
  check((await bouton.innerText()).trim() === attendu, `${vue} : bouton « ${attendu} » (lu : « ${(await bouton.innerText()).trim()} »)`)
  check((await bouton.getAttribute("href")) === fPge.lien, `${vue} : le bouton mène à la page Onisep exacte de la fiche`)
  const deborde = await fiche.evaluate((el) => {
    const b = el.querySelector(".fiche-pied a.btn-f")
    return b.getBoundingClientRect().right - el.getBoundingClientRect().right + (b.scrollWidth - b.clientWidth)
  })
  check(deborde <= 0.5, `${vue} : le bouton du pied tient dans la fiche (débordement ${deborde.toFixed(1)} px)`)
  const lignes = await section().locator("li").count()
  check(lignes === fPge.selon_ecole.lignes.length && lignes > 0,
    `${vue} : « L'ÉCOLE ET SON DIPLÔME », ${lignes} lignes affichées pour ${fPge.selon_ecole.lignes.length} dans la donnée`)
  check(!(await fiche.innerText()).includes("ont reçu une proposition"), `${vue} : aucune rubrique nationale sur la fiche neuve`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/${vue}-fiche-ecole.png` })
  await apresSuitLaDonnee(ESSEC_PGE, "fiche-ecole")

  // Fiche Parcoursup enrichie.
  await p.keyboard.press("Escape")
  await ouvrir(BBA)
  check((await fiche.locator(".fiche-pied a.btn-f").innerText()).includes("Parcoursup"), `${vue} : la fiche Parcoursup enrichie garde son bouton Parcoursup`)
  check(await section().count() === 1, `${vue} : la fiche Parcoursup enrichie porte « L'ÉCOLE ET SON DIPLÔME »`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/${vue}-fiche-bachelor.png` })
  await apresSuitLaDonnee(BBA, "fiche-bachelor")

  // Fiche d'apprentissage gratuite (R2).
  await p.keyboard.press("Escape")
  await ouvrir(R2)
  const prix = (await section().locator("li").allInnerTexts()).find((l) => l.startsWith("Prix")) || ""
  check(/^Prix : gratuit pour l'apprenti/.test(prix), `${vue} : R2, « gratuit pour l'apprenti » avant tout montant (« ${prix.slice(0, 70)} »)`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/${vue}-fiche-apprentissage.png` })
  await apresSuitLaDonnee(R2, "fiche-apprentissage")

  // Fiches sans couche 1.
  // La section d'université suit la donnée (psup:25821 est une fiche Parcoursup de Dauphine : elle en porte une).
  for (const id of [DAUPHINE, SANS]) {
    await p.keyboard.press("Escape")
    await ouvrir(id)
    check(await section().count() === 0, `${vue} : ${id}, aucune section d'école`)
    const univ = Boolean(fiche_(id).selon_universite && fiche_(id).selon_universite.length)
    check((await fiche.locator('[data-section="selon-universite"]').count() === 1) === univ,
      `${vue} : ${id}, section d'université ${univ ? "présente" : "absente"} comme dans la donnée`)
    await apresSuitLaDonnee(id, `fiche-${id.replace(/[:]/g, "-")}`)
  }

  check(erreursPage.length === 0, `${vue} : 0 erreur de la page (${erreursPage.slice(0, 2).join(" | ")})`)
  check(erreurs.length === 0, `${vue} : 0 erreur à la console (${erreurs.slice(0, 2).join(" | ")})`)
  await s.close()
}
done()
