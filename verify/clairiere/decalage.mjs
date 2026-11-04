/**
 * Décalage sous-pixel du bas de page (accord Jarvis du 15/10 19h14, écran 7.3 ordinateur SEULEMENT). Étendu à 7.3 téléphone
 * le 04/11/2026 : mesure dans ecarts-acceptes-lot3.json, ordre 2026-11-04-1605.
 *
 * Mesure qui l'impose (15/10) : l'atelier dessine 7.3 comme une page à part, son contenu aligné en bas (flex-end)
 * sur une hauteur qui finit en ,5 (1426,5 px) ; tout y est donc sur des demi-pixels. Le site est UNE page qui défile :
 * en haut (7.1) ses positions sont entières et identiques à l'atelier, en bas Chromium arrondit la position de
 * défilement à l'entier (617,5 demandé, 617 relu). Aucun défilement réel n'atteint l'état dessiné. Relevé : 80
 * appariements à dy = 0,500, dx = 0, pour 141 408 pixels d'écart.
 *
 * Garde : avant la translation, chaque élément visible de la zone est apparié de façon déterministe entre l'atelier et
 * le site (même balise, mêmes classes, même texte, puis rang dans l'ordre du document) ; un groupe qui n'a pas le même
 * nombre d'éléments des deux côtés est un appariement ambigu et fait échouer. Chaque paire du contenu qui sera translaté
 * doit avoir exactement le décalage déclaré, chaque autre paire (cadre, fondus) un décalage nul, et toutes la même
 * taille ; il faut au moins `minimum` paires dans le contenu translaté. Ensuite seulement, le contenu figé du site
 * est translaté du décalage déclaré, et l'écran entier est comparé à 0 pixel.
 */

/** Éléments visibles de la zone : clé (balise, classes, texte), boîte, et s'il fait partie du contenu translaté. */
export function relever(page, portee, translation = null) {
  return page.evaluate(([sel, tr]) => {
    const zone = document.querySelector(sel)
    if (!zone) return null
    const z = zone.getBoundingClientRect()
    const out = []
    for (const e of zone.querySelectorAll("*")) {
      const r = e.getBoundingClientRect()
      if (!r.width || !r.height || getComputedStyle(e).visibility === "hidden") continue
      if (r.bottom <= z.top || r.top >= z.bottom || r.right <= z.left || r.left >= z.right) continue
      const classes = typeof e.className === "string" ? e.className.trim().split(/\s+/).sort().join(".") : ""
      const texte = e.textContent.replace(/\s+/g, " ").trim().slice(0, 80)
      out.push({ cle: `${e.localName}|${classes}|${texte}`, x: r.x, y: r.y, w: r.width, h: r.height, translate: Boolean(tr && e.closest(tr)) })
    }
    return out
  }, [portee, translation])
}

/**
 * Apparie atelier et site et vérifie le décalage. Les éléments d'une seule des deux pages (conteneurs propres au site,
 * comme le conteneur défilant, ou au gabarit de l'atelier) restent sans paire et sont comptés, pas ignorés en silence.
 * @returns {{ paires: number, translatees: number, ambigus: string[], fautifs: string[], seulsAtelier: string[], seulsSite: string[] }}
 */
export function apparier(atelier, site, { dx, dy }) {
  const groupe = (l) => l.reduce((m, e) => m.set(e.cle, [...(m.get(e.cle) ?? []), e]), new Map())
  const A = groupe(atelier)
  const S = groupe(site)
  const r = { paires: 0, translatees: 0, ambigus: [], fautifs: [], seulsAtelier: [], seulsSite: [] }
  const egal = (a, b) => Math.abs(a - b) < 1e-6
  for (const [cle, as] of A) {
    const ss = S.get(cle)
    if (!ss) {
      r.seulsAtelier.push(...as.map((a) => a.cle))
      continue
    }
    if (ss.length !== as.length) {
      r.ambigus.push(`${cle} : ${as.length} dans l'atelier, ${ss.length} sur le site`)
      continue
    }
    as.forEach((a, i) => {
      const s = ss[i]
      r.paires++
      if (s.translate) r.translatees++
      const [ex, ey] = s.translate ? [dx, dy] : [0, 0]
      if (!egal(a.x - s.x, ex) || !egal(a.y - s.y, ey) || !egal(a.w, s.w) || !egal(a.h, s.h)) {
        r.fautifs.push(`${cle} #${i}${s.translate ? "" : " (hors du contenu translaté)"} : décalage (${(a.x - s.x).toFixed(3)} ; ${(a.y - s.y).toFixed(3)}), taille ${a.w}x${a.h} contre ${s.w}x${s.h}`)
      }
    })
  }
  for (const [cle, ss] of S) if (!A.has(cle)) r.seulsSite.push(...ss.map((s) => s.cle))
  r.seulsAtelier.sort()
  r.seulsSite.sort()
  return r
}
