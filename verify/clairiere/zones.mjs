/**
 * Zones acceptées (ecarts-acceptes.json) : mesure des rectangles sur l'artboard et pose des masques.
 * Un masque est un bloc magenta opaque posé au même endroit sur la référence ET sur le site, puis
 * comparé à 0 pixel comme le reste de l'écran.
 */
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ici = dirname(fileURLToPath(import.meta.url))
export const ECARTS_ACCEPTES = JSON.parse(readFileSync(join(ici, "ecarts-acceptes.json"), "utf8"))

/** Rectangles (px CSS) : bande de 0 au haut de l'élément, et les deux coins arrondis de son haut. */
export async function mesurerZones(page, zones) {
  return page.evaluate((z) => {
    // Arrondi vers l'extérieur au pixel de l'écran : un bord de masque à mi-pixel laisserait une rangée mêlée
    // (magenta et fond), différente des deux côtés.
    const dpr = window.devicePixelRatio || 1
    const haut = (v) => Math.ceil(v * dpr) / dpr
    const bas = (v) => Math.floor(v * dpr) / dpr
    const out = []
    if (z.au_dessus_de) {
      const r = document.querySelector(z.au_dessus_de).getBoundingClientRect()
      out.push({ x: 0, y: 0, width: document.documentElement.clientWidth, height: haut(r.top) })
    }
    if (z.coins_de) {
      const el = document.querySelector(z.coins_de)
      const r = el.getBoundingClientRect()
      const g = parseFloat(getComputedStyle(el).borderTopLeftRadius)
      const d = parseFloat(getComputedStyle(el).borderTopRightRadius)
      const y = bas(r.top)
      out.push({ x: bas(r.left), y, width: haut(r.left + g) - bas(r.left), height: haut(r.top + g) - y })
      out.push({ x: bas(r.right - d), y, width: haut(r.right) - bas(r.right - d), height: haut(r.top + d) - y })
    }
    return out
  }, zones)
}

export async function poserMasques(page, rects) {
  await page.evaluate((rs) => {
    for (const r of rs) {
      const m = document.createElement("div")
      m.setAttribute("data-masque-conformite", "")
      Object.assign(m.style, { position: "fixed", left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px`, background: "#FF00FF", zIndex: "2147483647", pointerEvents: "none" })
      document.body.appendChild(m)
    }
  }, rects)
}

export async function lireProprietes(page, assertions, cote) {
  return page.evaluate(
    ({ as, c }) => as.map((a) => {
      const el = document.querySelector(a[c])
      return el ? getComputedStyle(el).getPropertyValue(a.propriete) : `(absent : ${a[c]})`
    }),
    { as: assertions, c: cote },
  )
}
