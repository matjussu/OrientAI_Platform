/**
 * Comparaison stricte, pixel à pixel, sans tolérance d'aucune sorte.
 *
 * Pourquoi toHaveScreenshot ne suffit pas (mesure du 15/10, écran 7.2 ordinateur) : il appelle pixelmatch avec
 * includeAA à false (Playwright du kit, coreBundle.js:6756 et :6799), et tout pixel que pixelmatch juge
 * « d'anticrénelage » sort du compte, quel que soit le seuil. Il a laissé passer à « 0 pixel » une page qui
 * différait de la référence de 175 pixels (lissage du texte d'un toast), comptés par deux autres instruments.
 * Ici, un pixel compte dès qu'un de ses 4 canaux diffère.
 *
 * Limite connue : les deux PNG sont décodés par le canvas du navigateur (gestion des couleurs comprise). Les deux
 * passent par la même conversion, et le témoin à 175 pixels montre qu'elle ne masque pas un écart de lissage ; une
 * différence que cette conversion effacerait des deux côtés resterait invisible ici (remarque Jarvis, 15/10).
 */
import { writeFileSync } from "node:fs"

const OPTIONS = { animations: "disabled", caret: "hide", scale: "device" }

/** Capture prise quand deux captures consécutives sont identiques (comme toHaveScreenshot). */
export async function captureStable(page, clip) {
  let avant = await page.screenshot({ clip, ...OPTIONS })
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    const img = await page.screenshot({ clip, ...OPTIONS })
    if (img.equals(avant)) return img
    avant = img
  }
  throw new Error("capture instable après 10 essais")
}

export async function ecrireCaptureStable(page, chemin, clip) {
  writeFileSync(chemin, await captureStable(page, clip))
}

/** Nombre de pixels différents entre deux PNG (décodés dans une page à part, comme planche.mjs). */
export async function compterEcarts(contexte, pngA, pngB) {
  const p = await contexte.newPage()
  try {
    return await p.evaluate(
      async ([a, b]) => {
        const lire = async (s) => {
          const i = new Image()
          i.src = `data:image/png;base64,${s}`
          await i.decode()
          const c = new OffscreenCanvas(i.width, i.height).getContext("2d")
          c.drawImage(i, 0, 0)
          return c.getImageData(0, 0, i.width, i.height)
        }
        const A = await lire(a)
        const B = await lire(b)
        if (A.width !== B.width || A.height !== B.height) return { tailles: `${A.width}x${A.height} contre ${B.width}x${B.height}` }
        let n = 0
        for (let k = 0; k < A.data.length; k += 4) {
          if (A.data[k] !== B.data[k] || A.data[k + 1] !== B.data[k + 1] || A.data[k + 2] !== B.data[k + 2] || A.data[k + 3] !== B.data[k + 3]) n++
        }
        return { pixels: n, total: A.data.length / 4 }
      },
      [pngA.toString("base64"), pngB.toString("base64")],
    )
  } finally {
    await p.close()
  }
}
