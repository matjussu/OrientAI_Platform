#!/usr/bin/env node
// Extrait les titres de conversation de l'atelier (barres latérales et en-têtes de conversation des écrans ordinateur),
// exemples de la consigne du titre court (route /api/v1/titre, Q17 ; remarque de Jarvis du 15/10 : le style de
// l'atelier fait foi). Écrit src/lib/clairiere/titres-atelier.json. Usage : node … [--verifier]
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const atelier = join(racine, "docs/refonte-clairiere/atelier")
const sortie = join(racine, "src/lib/clairiere/titres-atelier.json")
const titres = new Set()
for (const f of readdirSync(atelier).filter((n) => n.endsWith("-ordi.dc.html")).sort()) {
  const html = readFileSync(join(atelier, f), "utf8").match(/<\/helmet>([\s\S]*?)<\/x-dc>/)?.[1]
  if (!html) continue
  const d = new JSDOM(html).window.document
  for (const a of d.querySelectorAll("ul.hist > li > a, .lecture-tete h2")) {
    const t = a.textContent.trim()
    if (t && t !== "Conversation") titres.add(t)
  }
}
const liste = [...titres].sort((a, b) => a.localeCompare(b, "fr"))
if (liste.length < 8) throw new Error(`trop peu de titres lus (${liste.length})`)
const contenu = JSON.stringify(liste, null, 2) + "\n"
if (process.argv.includes("--verifier")) {
  if (!existsSync(sortie) || readFileSync(sortie, "utf8") !== contenu) { console.error("titres-atelier.json périmé"); process.exit(1) }
  console.log("titres-atelier.json à jour")
} else {
  writeFileSync(sortie, contenu)
  console.log(`${liste.length} titres`)
}
