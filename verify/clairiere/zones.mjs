/**
 * Zones acceptées (ecarts-acceptes.json) : mesure des rectangles sur l'artboard et pose des masques.
 * Un masque est un bloc magenta opaque posé au même endroit sur la référence ET sur le site, puis
 * comparé à 0 pixel comme le reste de l'écran.
 */
import { lireEcartsAcceptes } from "./lots.mjs"

// ecarts-acceptes.json (lot 0) et ecarts-acceptes-lot<N>.json, fusionnés (lots.mjs).
export const ECARTS_ACCEPTES = lireEcartsAcceptes()

/**
 * Rectangles (px CSS) : bande de 0 au haut de l'élément (`au_dessus_de`), les deux coins arrondis de son haut
 * (`coins_de`), ou la boîte d'un élément (`boite_de`, lot 1 : un texte changé sur décision, sa boîte seule), ou de
 * plusieurs (`boites_de`, liste de sélecteurs), ou un rectangle mesuré, donné tel quel (`rectangles`).
 */
export async function mesurerZones(page, zones) {
  return page.evaluate((z) => {
    // Arrondi vers l'extérieur au pixel de l'écran : un bord de masque à mi-pixel laisserait une rangée mêlée
    // (magenta et fond), différente des deux côtés.
    const dpr = window.devicePixelRatio || 1
    const haut = (v) => Math.ceil(v * dpr) / dpr
    const bas = (v) => Math.floor(v * dpr) / dpr
    const out = []
    // Rectangle donné en px CSS (lot 1b, 2.3 téléphone : bande mesurée sous le champ, accord Jarvis 16/10 00h08).
    for (const r of z.rectangles ?? []) out.push({ x: bas(r.x), y: bas(r.y), width: haut(r.x + r.width) - bas(r.x), height: haut(r.y + r.height) - bas(r.y) })
    if (z.au_dessus_de) {
      const r = document.querySelector(z.au_dessus_de).getBoundingClientRect()
      out.push({ x: 0, y: 0, width: document.documentElement.clientWidth, height: haut(r.top) })
    }
    // `boites_de` : plusieurs boîtes sur un même écran (lot 1b, 2.1 : titre, entrée de la barre, symbole).
    for (const sel of [z.boite_de, ...(z.boites_de ?? [])].filter(Boolean)) {
      const el = document.querySelector(sel)
      if (!el) throw new Error(`zone introuvable sur l'artboard : ${sel}`)
      const r = el.getBoundingClientRect()
      out.push({ x: bas(r.left), y: bas(r.top), width: haut(r.right) - bas(r.left), height: haut(r.bottom) - bas(r.top) })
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
    // Côtés et bas d'une feuille, et ses coins du bas (ordre 2026-10-16-2115) : la page derrière la feuille ne recule plus,
    // elle transparaît dans les bandes autour de la feuille et ses coins arrondis du bas, comme au-dessus d'elle.
    if (z.cotes_et_coins_bas_de) {
      const el = document.querySelector(z.cotes_et_coins_bas_de)
      const r = el.getBoundingClientRect()
      const W = document.documentElement.clientWidth
      const H = document.documentElement.clientHeight
      const y = bas(r.top)
      out.push({ x: 0, y, width: haut(r.left), height: H - y })
      out.push({ x: bas(r.right), y, width: W - bas(r.right), height: H - y })
      out.push({ x: 0, y: bas(r.bottom), width: W, height: H - bas(r.bottom) })
      const g = parseFloat(getComputedStyle(el).borderBottomLeftRadius)
      const d = parseFloat(getComputedStyle(el).borderBottomRightRadius)
      out.push({ x: bas(r.left), y: bas(r.bottom - g), width: haut(r.left + g) - bas(r.left), height: haut(r.bottom) - bas(r.bottom - g) })
      out.push({ x: bas(r.right - d), y: bas(r.bottom - d), width: haut(r.right) - bas(r.right - d), height: haut(r.bottom) - bas(r.bottom - d) })
    }
    // Un seul coin : le haut gauche, carré du rayon (accord Jarvis du 15/10 19h40 pour 7.3 ordinateur : on ne masque
    // pas par symétrie un coin qui n'a aucun écart).
    if (z.coin_haut_gauche_de) {
      const el = document.querySelector(z.coin_haut_gauche_de)
      const r = el.getBoundingClientRect()
      const g = parseFloat(getComputedStyle(el).borderTopLeftRadius)
      const x = bas(r.left)
      const y = bas(r.top)
      out.push({ x, y, width: haut(r.left + g) - x, height: haut(r.top + g) - y })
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
