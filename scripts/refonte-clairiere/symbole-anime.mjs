#!/usr/bin/env node
// Recopie le symbole animé de l'atelier (docs/refonte-clairiere/atelier/logos/symbole-anime.svg.txt) dans un module du
// site, à l'octet : src/components/clairiere/symbole-anime.ts. Le test symbole-anime.test.ts compare les deux.
// Usage : node scripts/refonte-clairiere/symbole-anime.mjs [--verifier]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const source = readFileSync(join(racine, "docs/refonte-clairiere/atelier/logos/symbole-anime.svg.txt"), "utf8").trim()
const sortie = join(racine, "src/components/clairiere/symbole-anime.ts")
const contenu = `// Fichier PRODUIT par scripts/refonte-clairiere/symbole-anime.mjs depuis l'atelier (logos/symbole-anime.svg.txt) : ne
// pas éditer. 81 cercles : 52 « ext », 28 « int », 1 « soleil » ; --d et --a règlent le décalage de l'éclosion.
export const SYMBOLE_ANIME = ${JSON.stringify(source)}
`
if (process.argv.includes("--verifier")) {
  if (!existsSync(sortie) || readFileSync(sortie, "utf8") !== contenu) {
    console.error("symbole-anime.ts périmé")
    process.exit(1)
  }
  console.log("symbole-anime.ts à jour")
} else writeFileSync(sortie, contenu)
