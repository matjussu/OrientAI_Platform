/**
 * Mesure image par image (121 images sur le cycle de 2 s, dpr 2) des pixels du symbole animé hors de sa boîte de 26 px,
 * avec overflow forcé (argument visible | hidden). Question de Jarvis (15/10) : overflow hidden rogne-t-il l'éclosion ?
 * Témoin : CLAIRIERE_TEMOIN=soleil pousse le soleil à l'échelle 7 ; il doit sortir de la boîte en visible.
 *   node verify/clairiere/eclosion.mesure.mjs visible
 */
import { readFileSync } from "node:fs"
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
const wt = new URL("../..", import.meta.url).pathname
const svg = JSON.parse(readFileSync(`${wt}/src/components/clairiere/symbole-anime.ts`, "utf8").match(/= (".*")\s*$/m)[1])
const css = readFileSync(`${wt}/src/styles/clairiere/lot1.css`, "utf8")
const mode = process.argv[2] ?? "visible"
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 80, height: 80 }, deviceScaleFactor: 2 })
await p.setContent(`<style>${css} html,body{margin:0;background:#fff} #s{position:absolute;left:27px;top:27px;width:26px;height:26px} .symbole{overflow:${mode} !important} ${process.env.CLAIRIERE_TEMOIN === "soleil" ? "@keyframes soleil-pulse{0%{transform:scale(7)}100%{transform:scale(1)}}" : ""}</style><span id="s" class="anim-eclosion">${svg}</span>`)
const anims = await p.evaluate(() => document.getAnimations().length)
let pire = { hors: -1 }, total = 0
for (let i = 0; i <= 120; i++) {
  const t = (i * 2000) / 120
  await p.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t }), t)
  const png = await p.screenshot({ type: "png" })
  const r = await p.evaluate(async (b64) => {
    const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode()
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height
    const x = c.getContext("2d"); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data
    let hors = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1
    for (let y = 0; y < c.height; y++) for (let X = 0; X < c.width; X++) {
      const k = (y * c.width + X) * 4
      if (d[k] === 255 && d[k + 1] === 255 && d[k + 2] === 255) continue
      x0 = Math.min(x0, X); y0 = Math.min(y0, y); x1 = Math.max(x1, X); y1 = Math.max(y1, y)
      if (X < 54 || X >= 106 || y < 54 || y >= 106) hors++
    }
    return { hors, boite: [x0, y0, x1, y1] }
  }, png.toString("base64"))
  total += r.hors
  if (r.hors > pire.hors) pire = { ...r, t }
}
console.log(JSON.stringify({ mode, animations: anims, images: 121, boite_svg_px: [54, 54, 105, 105], pire, pixels_hors_cumules: total }))
await b.close()
