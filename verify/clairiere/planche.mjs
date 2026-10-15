#!/usr/bin/env node
// Planche côte à côte : référence de l'atelier | rendu du site | carte des écarts, lue dans
// le dossier de sortie d'un échec de toHaveScreenshot (<nom>-expected/-actual/-diff.png).
// Usage : node verify/clairiere/planche.mjs <dossier-de-l-echec> <nom> <sortie.png> [largeur-par-image]
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { readFileSync } from "node:fs"

const [dossier, nom, sortie, largeur = "640"] = process.argv.slice(2)
const lire = (s) => readFileSync(`${dossier}/${nom}-${s}.png`)
const dims = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) })
const ref = lire("expected")
const { w, h } = dims(ref)
const W = Number(largeur)
const H = Math.round((h * W) / w)
const img = (buf) => "data:image/png;base64," + buf.toString("base64")
const cases = [["expected", "Atelier"], ["actual", "Site"], ["diff", "Écarts"]]
const html = `<body style="margin:0;background:#fff;font:14px system-ui;display:flex;gap:12px;padding:12px">${cases
  .map(([s, t]) => `<figure style="margin:0"><figcaption>${t}</figcaption><img src="${img(lire(s))}" style="width:${W}px;height:${H}px;outline:1px solid #ccc"></figure>`)
  .join("")}</body>`
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 3 * W + 48, height: H + 50 } })
await p.setContent(html)
await p.screenshot({ path: sortie, fullPage: true })
await b.close()
console.log(`planche écrite : ${sortie}`)
