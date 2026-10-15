#!/usr/bin/env node
// Produit les feuilles de la refonte Clairière dans src/styles/clairiere/, sans retaper une valeur :
//   clairiere.css      copie à l'octet de docs/refonte-clairiere/atelier/clairiere.css
//   atelier-tete.css   la règle <style> du <helmet> commune à tous les écrans retenus
//   police.css         la feuille Google Fonts que reçoit l'atelier, adresses remplacées par
//                      les fichiers servis depuis public/fonts/atkinson-hyperlegible-next/
//   preflight-ancien.css  preflight de Tailwind (node_modules/tailwindcss/preflight.css) limité
//                      à l'ancien contenu (.ancien) : l'atelier tourne sans preflight, et preflight
//                      seul déplace de 35 530 à 673 160 pixels sur les 5 écrans de la coquille
//                      (mesure du 15/10, PROPOSITION.md §3).
//
// Échoue si les têtes des écrans diffèrent, si une adresse de police n'a pas son fichier, ou
// (--verifier) si un fichier produit diffère de ce que le script écrirait.
// Usage : node scripts/refonte-clairiere/styles.mjs [--verifier]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs"
import { dirname, join, basename } from "node:path"
import { fileURLToPath } from "node:url"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const atelier = join(racine, "docs/refonte-clairiere/atelier")
const sortie = join(racine, "src/styles/clairiere")
const verifier = process.argv.includes("--verifier")
const erreurs = []

const produits = {}

// 1. Copie à l'octet.
produits["clairiere.css"] = readFileSync(join(atelier, "clairiere.css"), "utf8")

// 2. Tête commune des écrans retenus.
const canvas = JSON.parse(readFileSync(join(atelier, "canvas.json"), "utf8"))
const retenus = canvas.order.filter((f) => canvas.boards[f].page !== "explorations")
const tetes = new Map()
for (const f of retenus) {
  const helmet = readFileSync(join(atelier, f), "utf8").match(/<helmet>([\s\S]*?)<\/helmet>/)[1]
  const styles = [...helmet.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n")
  if (!tetes.has(styles)) tetes.set(styles, [])
  tetes.get(styles).push(f)
}
if (tetes.size !== 1) erreurs.push(`têtes différentes selon les écrans : ${[...tetes.values()].map((v) => v.length).join(", ")} écrans`)
produits["atelier-tete.css"] =
  `/* Produit par scripts/refonte-clairiere/styles.mjs : <style> du <helmet> des ${retenus.length} écrans retenus. */\n` +
  [...tetes.keys()][0] + "\n"

// 3. Police servie en local.
let google = readFileSync(join(racine, "verify/clairiere/police/google-fonts.css"), "utf8")
for (const url of new Set(google.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g) || [])) {
  const fichier = join(racine, "public/fonts/atkinson-hyperlegible-next", basename(url))
  if (!existsSync(fichier)) erreurs.push(`fichier de police absent : ${basename(url)}`)
  google = google.replaceAll(url, `/fonts/atkinson-hyperlegible-next/${basename(url)}`)
}
if (!/font-family: 'Atkinson Hyperlegible Next'/.test(google)) erreurs.push("police.css : famille attendue absente")
produits["police.css"] =
  "/* Produit par scripts/refonte-clairiere/styles.mjs depuis verify/clairiere/police/google-fonts.css (feuille reçue\n" +
  "   par l'atelier, 15/10/2026) ; seules les adresses changent. Licence : public/fonts/atkinson-hyperlegible-next/OFL.txt. */\n" +
  google

// 4. Preflight limité à .ancien.
const RACINE = ":where(.ancien)"
function portee(sel) {
  const s = sel.trim()
  if (/^(html|:host|body)$/.test(s)) return [RACINE]
  if (/^(html|:host|body)\b/.test(s)) return [RACINE + s.replace(/^(html|:host|body)/, "")]
  const out = [`${RACINE} ${s}`]
  if (s.startsWith("*")) out.unshift(RACINE + s.slice(1))
  else if (s.startsWith("::")) out.unshift(RACINE + s)
  return out
}
function decouperSelecteurs(t) {
  const out = []
  let prof = 0
  let cur = ""
  for (const ch of t) {
    if (ch === "(") prof++
    if (ch === ")") prof--
    if (ch === "," && prof === 0) {
      out.push(cur)
      cur = ""
    } else cur += ch
  }
  out.push(cur)
  return out.map((s) => s.trim()).filter(Boolean)
}
function limiter(css) {
  let i = 0
  let res = ""
  while (i < css.length) {
    const ouv = css.indexOf("{", i)
    if (ouv < 0) {
      if (css.slice(i).trim()) erreurs.push(`preflight : reste illisible « ${css.slice(i).trim().slice(0, 40)} »`)
      break
    }
    const tete = css.slice(i, ouv).trim()
    let prof = 1
    let j = ouv + 1
    while (prof && j < css.length) {
      if (css[j] === "{") prof++
      if (css[j] === "}") prof--
      j++
    }
    const corps = css.slice(ouv + 1, j - 1)
    if (tete.startsWith("@")) res += `${tete} {\n${limiter(corps)}}\n`
    else res += `${decouperSelecteurs(tete).flatMap(portee).join(",\n")} {${corps}}\n`
    i = j
  }
  return res
}
const preflight = readFileSync(join(racine, "node_modules/tailwindcss/preflight.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
const version = JSON.parse(readFileSync(join(racine, "node_modules/tailwindcss/package.json"), "utf8")).version
produits["preflight-ancien.css"] =
  `/* Produit par scripts/refonte-clairiere/styles.mjs depuis tailwindcss ${version}/preflight.css, limité à .ancien. */\n` +
  limiter(preflight)

if (erreurs.length) {
  console.error(`styles.mjs : ${erreurs.length} erreur(s), rien n'est écrit.`)
  for (const e of erreurs) console.error("  - " + e)
  process.exit(1)
}
if (verifier) {
  const perimes = Object.entries(produits).filter(([n, t]) => !existsSync(join(sortie, n)) || readFileSync(join(sortie, n), "utf8") !== t)
  if (perimes.length) {
    console.error(`styles.mjs --verifier : périmé(s) : ${perimes.map(([n]) => n).join(", ")}`)
    process.exit(1)
  }
  console.log(`styles.mjs --verifier : ${Object.keys(produits).length} fichiers à jour.`)
} else {
  mkdirSync(sortie, { recursive: true })
  for (const [n, t] of Object.entries(produits)) writeFileSync(join(sortie, n), t)
  console.log(`styles.mjs : ${Object.keys(produits).join(", ")} écrits dans src/styles/clairiere/.`)
}
