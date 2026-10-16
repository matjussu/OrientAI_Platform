#!/usr/bin/env node
// Extrait de l'atelier les données affichées par la coquille et l'accueil, pour ne rien retaper
// (règle : une liste s'extrait de sa source par un script). Produit
// src/lib/clairiere/donnees-atelier.json :
//   jalons      : les 4 dates de « Vos dates » de l'écran 1.1 (Dir-1-matiere.dc.html), avec leur
//                 date complète en 2027 (dates de démo, décision du 14/10, README de l'atelier l.148) ;
//   suggestions : les 3 puces de l'écran 1.1.
// Usage : node scripts/refonte-clairiere/donnees.mjs [--verifier]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const atelier = join(racine, "docs/refonte-clairiere/atelier")
const sortie = join(racine, "src/lib/clairiere/donnees-atelier.json")

const MOIS = { "janv.": 1, "févr.": 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, août: 8, "sept.": 9, "oct.": 10, "nov.": 11, "déc.": 12 }

const doc = (f) => new JSDOM(readFileSync(join(atelier, f), "utf8").match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]).window.document
const d = doc("Dir-1-matiere.dc.html")

const jalons = [...d.querySelectorAll(".jalons .jalon")].map((li) => {
  const libelle = li.querySelector(".date").textContent
  const m = libelle.match(/^(\d+)(?:er)?[  ](\S+)$/)
  if (!m || !(m[2] in MOIS)) throw new Error(`date illisible : « ${libelle} »`)
  // Mois de décembre : année 2026 ; les autres : 2027 (rentrée 2027, dates de démo).
  const annee = MOIS[m[2]] === 12 ? 2026 : 2027
  const date = `${annee}-${String(MOIS[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}`
  return { date, libelle, quoi: li.querySelector(".quoi").textContent, demarche: "parcoursup" }
})
const suggestions = [...d.querySelectorAll(".puces .puce")].map((a) => a.textContent)
if (jalons.length !== 4 || suggestions.length !== 3) throw new Error(`attendu 4 jalons et 3 puces, trouvé ${jalons.length} et ${suggestions.length}`)

const texte = JSON.stringify({ source: "docs/refonte-clairiere/atelier/Dir-1-matiere.dc.html (écran 1.1)", jalons, suggestions }, null, 2) + "\n"
if (process.argv.includes("--verifier")) {
  if (!existsSync(sortie) || readFileSync(sortie, "utf8") !== texte) {
    console.error("donnees.mjs --verifier : donnees-atelier.json est périmé.")
    process.exit(1)
  }
  console.log("donnees.mjs --verifier : à jour.")
} else {
  writeFileSync(sortie, texte)
  console.log(`donnees.mjs : ${jalons.length} jalons, ${suggestions.length} suggestions.`)
}
