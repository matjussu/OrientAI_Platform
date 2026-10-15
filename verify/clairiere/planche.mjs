#!/usr/bin/env node
// Planche côte à côte : référence de l'atelier | rendu du site | carte des écarts.
//
// Deux usages :
//   node verify/clairiere/planche.mjs <dossier-d-echec> <nom> <sortie.png> [largeur]
//       lit <nom>-expected/-actual/-diff.png écrits par toHaveScreenshot en cas d'échec ;
//   node verify/clairiere/planche.mjs --ref <a.png> --site <b.png> --sortie <c.png> [--largeur n] [--zones '<json>']
//       calcule l'écart lui-même, pixel à pixel dans le navigateur (second instrument, indépendant de celui de
//       Playwright) : rouge = pixel différent, gris = identique ; les zones acceptées sont cerclées de bleu.
//       Écrit aussi le compte de pixels différents sur la sortie standard.
//       --origine <o.png> : référence dérivée (references.mjs, deriver) ; l'artboard d'origine est montré en tête,
//       l'écart reste calculé contre --ref (accord Jarvis du 15/10 21h12 : les planches montrent aussi l'origine).
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { readFileSync } from "node:fs"

const args = process.argv.slice(2)
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null)
const img = (buf) => "data:image/png;base64," + buf.toString("base64")
const dims = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) })

let ref, site, diff, sortie, W, zones, origine
if (opt("--ref")) {
  ref = readFileSync(opt("--ref"))
  site = readFileSync(opt("--site"))
  sortie = opt("--sortie")
  W = Number(opt("--largeur") || 640)
  zones = JSON.parse(opt("--zones") || "[]")
  origine = opt("--origine") ? readFileSync(opt("--origine")) : null
} else {
  const [dossier, nom, s, largeur = "640"] = args
  const lire = (x) => readFileSync(`${dossier}/${nom}-${x}.png`)
  ref = lire("expected")
  site = lire("actual")
  diff = lire("diff")
  sortie = s
  W = Number(largeur)
  zones = []
}
const { w, h } = dims(ref)
const H = Math.round((h * W) / w)
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: (origine ? 4 : 3) * W + (origine ? 60 : 48), height: H + 50 } })
await p.setContent(`<body style="margin:0;background:#fff;font:14px system-ui;display:flex;gap:12px;padding:12px">
  ${origine ? `<figure style="margin:0"><figcaption>Atelier d'origine</figcaption><img src="${img(origine)}" style="width:${W}px;height:${H}px;outline:1px solid #ccc"></figure>` : ""}
  <figure style="margin:0"><figcaption>${origine ? "Référence dérivée" : "Atelier"}</figcaption><img id="a" src="${img(ref)}" style="width:${W}px;height:${H}px;outline:1px solid #ccc"></figure>
  <figure style="margin:0"><figcaption>Site</figcaption><img id="b" src="${img(site)}" style="width:${W}px;height:${H}px;outline:1px solid #ccc"></figure>
  <figure style="margin:0"><figcaption id="t">Écarts</figcaption>${diff ? `<img src="${img(diff)}" style="width:${W}px;height:${H}px;outline:1px solid #ccc">` : `<canvas id="c" style="width:${W}px;height:${H}px;outline:1px solid #ccc"></canvas>`}</figure></body>`)
let n = null
if (!diff) {
  n = await p.evaluate(async (zs) => {
    const [a, bb] = [document.getElementById("a"), document.getElementById("b")]
    await a.decode()
    await bb.decode()
    if (a.naturalWidth !== bb.naturalWidth || a.naturalHeight !== bb.naturalHeight) return -1
    const lire = (im) => {
      const c = document.createElement("canvas")
      c.width = im.naturalWidth
      c.height = im.naturalHeight
      const x = c.getContext("2d")
      x.drawImage(im, 0, 0)
      return x.getImageData(0, 0, c.width, c.height)
    }
    const da = lire(a).data
    const db = lire(bb).data
    const c = document.getElementById("c")
    c.width = a.naturalWidth
    c.height = a.naturalHeight
    const x = c.getContext("2d")
    const out = x.createImageData(c.width, c.height)
    let k = 0
    for (let i = 0; i < da.length; i += 4) {
      const ecart = da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2] || da[i + 3] !== db[i + 3]
      if (ecart) k++
      const g = 235
      out.data.set(ecart ? [230, 20, 20, 255] : [g, g, g, 255], i)
    }
    x.putImageData(out, 0, 0)
    x.strokeStyle = "#1F4FE0"
    x.lineWidth = 4
    for (const z of zs) x.strokeRect(z.x * 2, z.y * 2, z.width * 2, z.height * 2)
    return k
  }, zones)
  await p.evaluate((k) => (document.getElementById("t").textContent = `Écarts : ${k} pixel${k > 1 ? "s" : ""} différent${k > 1 ? "s" : ""}`), n)
}
await p.screenshot({ path: sortie, fullPage: true })
await b.close()
console.log(`planche écrite : ${sortie}${n !== null ? ` (${n} pixels différents)` : ""}`)
