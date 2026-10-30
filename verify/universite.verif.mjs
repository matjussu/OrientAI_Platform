/**
 * F1 du lot Dauphine (OrientIA docs/universites/dauphine/lot/CONCEPTION-F1.md) : les formations lues sur le site d'une
 * université s'affichent comme les autres. Données : sorties RÉELLES du back v2t (src/lib/api/__fixtures__/
 * *_universite_v2t.json, OrientIA scripts/universites/fixtures_front_f1.py), jamais retapées.
 *
 * Ordinateur 1280 x 800 et téléphone 390 x 844, Chromium seulement (WebKit fige WSL sur cette machine, 17/10) :
 * - conversation : la trame porte 3 blocs (Parcoursup, MonMaster, université) ; 4 cartes, celles du site disent
 *   « Voir sa page sur le site de Dauphine », les autres gardent leur renvoi ; ordinateur : étiquette « Site de
 *   l'université » ;
 * - fiche du site (L2 Mathématiques-Informatique) : bouton « Voir sur le site de Dauphine » vers la page exacte ;
 *   section « SELON L'UNIVERSITÉ », chaque valeur avec son lien vers dauphine.psl.eu ; aucune rubrique nationale ;
 * - fiche MonMaster présente sur le site (M1 MIAGE) : bouton MonMaster, et la section « SELON L'UNIVERSITÉ » en plus ;
 * - 0 erreur de la page, 0 message d'erreur à la console.
 * Levier VK_SANS_SITE_NOM=1 : la donnée perd `site_nom` ; le contrôle du bouton doit ROUGIR (il lit la donnée).
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   [CAPTURES=dossier] node verify/universite.verif.mjs
 */
import { mkdirSync, readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./clairiere/etats-lot1.mjs"
import { finAnimations } from "./clairiere/etats.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const CAPTURES = process.env.CAPTURES || null
const { check, done } = makeCheck()
const lire = (n) => JSON.parse(readFileSync(new URL(`../src/lib/api/__fixtures__/${n}`, import.meta.url), "utf8"))
const REPONSE = lire("fiches_universite_v2t.json")
const TRAME = lire("trame_universite_v2t.json")
delete REPONSE._origine
delete TRAME._origine
if (process.env.VK_SANS_SITE_NOM) {
  for (const f of REPONSE.fiches) delete f.site_nom
  for (const b of TRAME.blocs) for (const f of b.formations) delete f.site_nom
}
const L2 = "univ:df136697919"
const MIAGE = "mm:2500012P38ZU"
const nomDe = (id) => TRAME.blocs.flatMap((b) => b.formations).find((f) => f.id === id).nom
const TOKEN = `Après la L1, la ${nomDe(L2)} te spécialise.\n\nSources :\n`
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...TRAME },
  { type: "token", content: TOKEN },
  { type: "done", latency_ms: 1200, conversation_id: "0b6f4c1e-5d2a-4e7b-9f3c-2a1d8e6b7c99", version: "v2t", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-universite" },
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
  // Titre de la conversation : route du back, simulée comme dans les autres vérifications (survol-icones, pannes) ;
  // sans back local, elle rend 500 (mesuré le 30/10), ce qui n'est pas un défaut de F1.
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Après la L1 MIDO" }) }))
  await p.route("**/api/v2/fiches**", (r) => {
    const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
    const fiches = REPONSE.fiches.filter((f) => ids.includes(f.id))
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)) }) })
  })
  const mise = vue === "ordi" ? ".cq-ordi" : ".cq-tel"
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(mise).getByLabel("Votre question").fill("Que faire après la L1 MIDO de Dauphine ?")
  await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  const cartes = p.locator(`${mise} a[href^="#fiche-"]`)
  await cartes.first().waitFor()
  await finAnimations(p)
  const ids = await cartes.evaluateAll((as) => as.map((a) => a.getAttribute("href").slice("#fiche-".length)))
  check(ids.length === 4 && ids.includes(L2) && ids.includes(MIAGE), `${vue} : 4 cartes, celles du site comprises (${ids.join(", ")})`)
  const texteCarte = (id) => p.locator(`${mise} li.carte-f`, { has: p.locator(`a[href="#fiche-${id}"]`) }).innerText()
  const tL2 = await texteCarte(L2)
  check(/Voir sa page sur le site de Dauphine/.test(tL2), `${vue} : la carte du site renvoie vers « le site de Dauphine »`)
  if (vue === "ordi") check(/Site de l'université/.test(tL2), "ordi : étiquette « Site de l'université » sur la carte du site")
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/${vue}-cartes.png` })

  // Fiche du site.
  await p.locator(`${mise} a[href="#fiche-${L2}"]`).click()
  const fiche = p.locator(`${mise} .fiche`)
  await fiche.locator(".fiche-pied").waitFor()
  await finAnimations(p)
  const bouton = fiche.locator(".fiche-pied a.btn-f")
  const fL2 = REPONSE.fiches.find((f) => f.id === L2)
  const attendu = vue === "ordi" ? "Voir sur le site de Dauphine" : "Site de Dauphine"
  check((await bouton.innerText()).trim() === attendu, `${vue} : bouton « ${attendu} » (lu : « ${(await bouton.innerText()).trim()} »)`)
  // Oracle vision du 30/10 : la forme longue débordait de la feuille au téléphone. Le bouton tient dans la fiche.
  const deborde = await fiche.evaluate((el) => {
    const b = el.querySelector(".fiche-pied a.btn-f")
    return b.getBoundingClientRect().right - el.getBoundingClientRect().right + (b.scrollWidth - b.clientWidth)
  })
  check(deborde <= 0.5, `${vue} : le bouton du pied tient dans la fiche (débordement ${deborde.toFixed(1)} px)`)
  check((await bouton.getAttribute("href")) === fL2.lien, `${vue} : le bouton mène à la page exacte de la fiche`)
  const selon = fiche.locator('[data-section="selon-universite"]')
  const liens = await selon.locator("a").evaluateAll((as) => as.map((a) => a.href))
  check(liens.length === fL2.selon_universite.filter((x) => x.source?.url).length && liens.every((u) => u.startsWith("https://dauphine.psl.eu/")),
    `${vue} : « SELON L'UNIVERSITÉ », ${liens.length} valeurs, chacune avec sa page sur dauphine.psl.eu`)
  check(!(await fiche.innerText()).includes("ont reçu une proposition"), `${vue} : aucune rubrique nationale sur la fiche du site`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/${vue}-fiche-site.png` })

  // Fiche MonMaster présente sur le site.
  await p.keyboard.press("Escape")
  await p.locator(`${mise} a[href="#fiche-${MIAGE}"]`).click()
  await fiche.locator(".fiche-pied").waitFor()
  await finAnimations(p)
  check((await fiche.locator(".fiche-pied a.btn-f").innerText()).includes("MonMaster"), `${vue} : la fiche MonMaster garde son bouton MonMaster`)
  check(await fiche.locator('[data-section="selon-universite"]').count() === 1, `${vue} : la fiche MonMaster porte aussi « SELON L'UNIVERSITÉ »`)
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/${vue}-fiche-monmaster.png` })

  check(erreursPage.length === 0, `${vue} : 0 erreur de la page (${erreursPage.slice(0, 2).join(" | ")})`)
  check(erreurs.length === 0, `${vue} : 0 erreur à la console (${erreurs.slice(0, 2).join(" | ")})`)
  await s.close()
}
done()
