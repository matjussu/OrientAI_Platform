#!/usr/bin/env node
// Icônes de l'onglet et de l'écran d'accueil (src/app/icon.svg, icon.png, apple-icon.png) tirées du
// symbole officiel (public/clairiere/symbole-clair.svg), copié ou rendu tel quel : ni recoloré, ni étiré
// (carré 196 x 196 rendu en 256 x 256, fond transparent).
// Usage : node scripts/refonte-clairiere/icones-onglet.mjs
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { copyFileSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const svg = join(racine, "public/clairiere/symbole-clair.svg")
copyFileSync(svg, join(racine, "src/app/icon.svg"))
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 256, height: 256 } })
await p.setContent(`<body style="margin:0"><img src="data:image/svg+xml;base64,${readFileSync(svg).toString("base64")}" style="width:256px;height:256px;display:block"></body>`)
for (const nom of ["icon.png", "apple-icon.png"]) await p.screenshot({ path: join(racine, "src/app", nom), omitBackground: true })
await b.close()
console.log("icon.svg, icon.png, apple-icon.png écrits dans src/app/")
